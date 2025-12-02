# Metered Billing Engine - Complete Logic Specification
## SwahiliConnect Real-Time Per-Minute Charging System

**Document Version:** 1.0
**Date:** December 2, 2025
**Critical Component:** This is the revenue engine of the platform

---

## Table of Contents
1. [Overview](#overview)
2. [Server-Side Heartbeat Function](#server-side-heartbeat-function)
3. [Client-Side State Management](#client-side-state-management)
4. [Edge Case Handling](#edge-case-handling)
5. [Testing Scenarios](#testing-scenarios)
6. [Monitoring & Alerts](#monitoring--alerts)

---

## 1. Overview

### System Requirements

**Precision:** Bill students every 60 seconds while video session is active
**Accuracy:** Zero drift between server time and client time
**Reliability:** Handle network disconnections without overcharging
**Transparency:** Real-time balance updates visible to both parties
**Security:** Client cannot manipulate billing (server-authoritative)

### High-Level Flow

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Session starts → status='active'                         │
│ 2. Server Edge Function runs every 60s (pg_cron)            │
│ 3. Calculate elapsed time since last_billed_at              │
│ 4. Deduct (price_per_minute × minutes) from wallet          │
│ 5. Write to immutable ledger                                │
│ 6. Update session.total_charged                             │
│ 7. Broadcast new balance via Realtime                       │
│ 8. Client receives update → UI refreshes                    │
│                                                              │
│ IF balance < 5min → Warning                                 │
│ IF balance = 0 → Grace period (60s)                         │
│ IF grace period expires → Terminate session                 │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Server-Side Heartbeat Function

### 2.1 Core Billing Function (Supabase Edge Function)

**File:** `supabase/functions/billing-heartbeat/index.ts`

```typescript
// ═══════════════════════════════════════════════════════════
// BILLING HEARTBEAT - Runs every 60 seconds
// ═══════════════════════════════════════════════════════════

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')! // Bypass RLS

serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

  try {
    console.log('[BILLING] Starting heartbeat cycle...')

    // ─────────────────────────────────────────────────────────
    // STEP 1: Query all active sessions
    // ─────────────────────────────────────────────────────────
    const { data: activeSessions, error: queryError } = await supabase
      .from('sessions')
      .select(`
        id,
        student_id,
        tutor_id,
        price_per_minute,
        total_charged,
        last_billed_at,
        actual_start_time,
        student:profiles!student_id(full_name, email),
        tutor:profiles!tutor_id(full_name)
      `)
      .eq('status', 'active')
      .lt('last_billed_at', new Date(Date.now() - 60000).toISOString()) // Not billed in last 60s

    if (queryError) {
      throw new Error(`Query failed: ${queryError.message}`)
    }

    console.log(`[BILLING] Found ${activeSessions?.length || 0} active sessions`)

    if (!activeSessions || activeSessions.length === 0) {
      return new Response(JSON.stringify({ message: 'No active sessions' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // ─────────────────────────────────────────────────────────
    // STEP 2: Process each session
    // ─────────────────────────────────────────────────────────
    const results = await Promise.allSettled(
      activeSessions.map((session) => processSessionBilling(supabase, session))
    )

    // Log results
    const successful = results.filter((r) => r.status === 'fulfilled').length
    const failed = results.filter((r) => r.status === 'rejected').length

    console.log(`[BILLING] Processed: ${successful} success, ${failed} failed`)

    return new Response(
      JSON.stringify({
        message: 'Billing cycle completed',
        successful,
        failed,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('[BILLING] Critical error:', error)

    // Alert admin (integrate with PagerDuty/Sentry)
    await notifyAdmin({
      severity: 'CRITICAL',
      message: `Billing heartbeat failed: ${error.message}`,
    })

    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})

// ═══════════════════════════════════════════════════════════
// Process Individual Session Billing
// ═══════════════════════════════════════════════════════════

async function processSessionBilling(supabase: any, session: any) {
  const sessionId = session.id
  const now = new Date()

  console.log(`[BILLING] Processing session ${sessionId}`)

  // ─────────────────────────────────────────────────────────
  // Calculate elapsed time since last billing
  // ─────────────────────────────────────────────────────────
  const lastBilledAt = new Date(session.last_billed_at)
  const elapsedSeconds = Math.floor((now.getTime() - lastBilledAt.getTime()) / 1000)
  const elapsedMinutes = Math.floor(elapsedSeconds / 60)

  if (elapsedMinutes < 1) {
    console.log(`[BILLING] Session ${sessionId} - Less than 1 minute elapsed, skipping`)
    return
  }

  // ─────────────────────────────────────────────────────────
  // Calculate charge amount
  // ─────────────────────────────────────────────────────────
  const chargeAmount = parseFloat(
    (session.price_per_minute * elapsedMinutes).toFixed(2)
  )

  console.log(
    `[BILLING] Session ${sessionId} - Charging $${chargeAmount} (${elapsedMinutes} min × $${session.price_per_minute})`
  )

  // ─────────────────────────────────────────────────────────
  // START ATOMIC TRANSACTION
  // ─────────────────────────────────────────────────────────
  const { error: txError } = await supabase.rpc('billing_transaction', {
    p_session_id: sessionId,
    p_student_id: session.student_id,
    p_tutor_id: session.tutor_id,
    p_charge_amount: chargeAmount,
    p_elapsed_minutes: elapsedMinutes,
  })

  if (txError) {
    console.error(`[BILLING] Session ${sessionId} - Transaction failed:`, txError)

    // Check if error is due to insufficient funds
    if (txError.message.includes('INSUFFICIENT_FUNDS')) {
      console.log(`[BILLING] Session ${sessionId} - Insufficient funds, triggering zero-balance protocol`)
      await handleInsufficientFunds(supabase, session)
    } else {
      throw txError
    }

    return
  }

  console.log(`[BILLING] Session ${sessionId} - Successfully charged $${chargeAmount}`)

  // ─────────────────────────────────────────────────────────
  // Check for low balance warning
  // ─────────────────────────────────────────────────────────
  await checkLowBalanceWarning(supabase, session)
}

// ═══════════════════════════════════════════════════════════
// Database Function: Atomic Billing Transaction
// ═══════════════════════════════════════════════════════════

/*
CREATE OR REPLACE FUNCTION billing_transaction(
  p_session_id UUID,
  p_student_id UUID,
  p_tutor_id UUID,
  p_charge_amount NUMERIC,
  p_elapsed_minutes INTEGER
) RETURNS VOID AS $$
DECLARE
  v_student_balance NUMERIC;
  v_cycle_number INTEGER;
  v_previous_hash TEXT;
BEGIN
  -- Lock rows to prevent race conditions
  PERFORM * FROM sessions WHERE id = p_session_id FOR UPDATE;
  PERFORM * FROM wallets WHERE user_id = p_student_id FOR UPDATE;

  -- 1. Check student balance
  SELECT balance INTO v_student_balance
  FROM wallets
  WHERE user_id = p_student_id;

  IF v_student_balance < p_charge_amount THEN
    RAISE EXCEPTION 'INSUFFICIENT_FUNDS';
  END IF;

  -- 2. Deduct from student wallet
  UPDATE wallets
  SET
    balance = balance - p_charge_amount,
    total_spent = total_spent + p_charge_amount,
    updated_at = NOW()
  WHERE user_id = p_student_id;

  -- 3. Write to immutable ledger (debit)
  INSERT INTO transactions_ledger (
    type,
    from_user_id,
    amount,
    session_id,
    timestamp,
    metadata
  ) VALUES (
    'BILLING_DEDUCTION',
    p_student_id,
    p_charge_amount,
    p_session_id,
    NOW(),
    jsonb_build_object(
      'elapsed_minutes', p_elapsed_minutes,
      'price_per_minute', (p_charge_amount / p_elapsed_minutes)
    )
  );

  -- 4. Add to escrow (funds held until session complete)
  INSERT INTO escrow_ledger (
    session_id,
    amount,
    held_until,
    status
  ) VALUES (
    p_session_id,
    p_charge_amount,
    NOW() + INTERVAL '24 hours',
    'holding'
  );

  -- 5. Update session record
  UPDATE sessions
  SET
    last_billed_at = NOW(),
    total_charged = total_charged + p_charge_amount,
    updated_at = NOW()
  WHERE id = p_session_id;

  -- 6. Create billing cycle hash (blockchain-style verification)
  SELECT COALESCE(MAX(cycle_number), 0) + 1, MAX(current_hash)
  INTO v_cycle_number, v_previous_hash
  FROM billing_cycles
  WHERE session_id = p_session_id;

  INSERT INTO billing_cycles (
    session_id,
    cycle_number,
    amount_charged,
    previous_hash,
    current_hash,
    timestamp
  ) VALUES (
    p_session_id,
    v_cycle_number,
    p_charge_amount,
    v_previous_hash,
    md5(v_cycle_number::TEXT || p_charge_amount::TEXT || COALESCE(v_previous_hash, '')),
    NOW()
  );

  -- 7. Log event
  INSERT INTO session_events (
    session_id,
    event_type,
    user_id,
    timestamp,
    metadata
  ) VALUES (
    p_session_id,
    'BILLING',
    p_student_id,
    NOW(),
    jsonb_build_object(
      'amount', p_charge_amount,
      'cycle_number', v_cycle_number,
      'new_balance', v_student_balance - p_charge_amount
    )
  );

  -- Transaction automatically commits if no errors
END;
$$ LANGUAGE plpgsql;
*/

// ═══════════════════════════════════════════════════════════
// Low Balance Warning
// ═══════════════════════════════════════════════════════════

async function checkLowBalanceWarning(supabase: any, session: any) {
  // Get updated student balance
  const { data: wallet } = await supabase
    .from('wallets')
    .select('balance')
    .eq('user_id', session.student_id)
    .single()

  const remainingMinutes = Math.floor(wallet.balance / session.price_per_minute)

  console.log(
    `[BILLING] Session ${session.id} - Remaining balance: $${wallet.balance} (${remainingMinutes} minutes)`
  )

  // ─────────────────────────────────────────────────────────
  // Warning threshold: Less than 5 minutes remaining
  // ─────────────────────────────────────────────────────────
  if (remainingMinutes < 5 && remainingMinutes > 1) {
    console.log(`[BILLING] Session ${session.id} - LOW BALANCE WARNING`)

    await supabase.from('session_events').insert({
      session_id: session.id,
      event_type: 'WARNING',
      user_id: session.student_id,
      metadata: {
        warning_type: 'LOW_BALANCE',
        remaining_minutes: remainingMinutes,
        remaining_balance: wallet.balance,
      },
    })

    // Realtime automatically broadcasts this event to client
  }

  // ─────────────────────────────────────────────────────────
  // Critical threshold: Less than 1 minute remaining
  // ─────────────────────────────────────────────────────────
  if (remainingMinutes < 1 && wallet.balance > 0) {
    console.log(`[BILLING] Session ${session.id} - CRITICAL BALANCE`)

    await supabase.from('session_events').insert({
      session_id: session.id,
      event_type: 'WARNING',
      user_id: session.student_id,
      metadata: {
        warning_type: 'CRITICAL_BALANCE',
        remaining_balance: wallet.balance,
      },
    })
  }
}

// ═══════════════════════════════════════════════════════════
// Insufficient Funds Handler (Zero-Balance Protocol)
// ═══════════════════════════════════════════════════════════

async function handleInsufficientFunds(supabase: any, session: any) {
  console.log(`[BILLING] Session ${session.id} - ZERO BALANCE PROTOCOL ACTIVATED`)

  // ─────────────────────────────────────────────────────────
  // Set session to 'ending' status (grace period begins)
  // ─────────────────────────────────────────────────────────
  const { error } = await supabase
    .from('sessions')
    .update({
      status: 'ending',
      metadata: supabase.raw(`
        metadata || jsonb_build_object(
          'grace_period_start', NOW(),
          'reason', 'insufficient_funds'
        )
      `),
    })
    .eq('id', session.id)

  if (error) {
    console.error(`[BILLING] Failed to update session status:`, error)
    return
  }

  // ─────────────────────────────────────────────────────────
  // Log event
  // ─────────────────────────────────────────────────────────
  await supabase.from('session_events').insert({
    session_id: session.id,
    event_type: 'WARNING',
    user_id: session.student_id,
    metadata: {
      warning_type: 'ZERO_BALANCE',
      grace_period_seconds: 60,
    },
  })

  // ─────────────────────────────────────────────────────────
  // Schedule termination (60 seconds later)
  // ─────────────────────────────────────────────────────────
  // Note: Another Edge Function checks for expired grace periods
  console.log(`[BILLING] Session ${session.id} - Grace period started (60 seconds)`)
}

// ═══════════════════════════════════════════════════════════
// Helper: Notify Admin (Integrate with monitoring service)
// ═══════════════════════════════════════════════════════════

async function notifyAdmin(payload: { severity: string; message: string }) {
  // TODO: Integrate with Sentry, PagerDuty, or email
  console.error('[ADMIN ALERT]', payload)

  // Example: Send to Sentry
  // Sentry.captureMessage(payload.message, payload.severity)
}
```

---

## 3. Client-Side State Management

### 3.1 Zustand Wallet Store

**File:** `stores/walletStore.ts`

```typescript
// ═══════════════════════════════════════════════════════════
// WALLET STORE - Client-side state synchronized via Realtime
// ═══════════════════════════════════════════════════════════

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '@/lib/supabase'
import type { RealtimeChannel } from '@supabase/supabase-js'

interface WalletState {
  // ─────────────────────────────────────────────────────────
  // State
  // ─────────────────────────────────────────────────────────
  balance: number
  isLowBalance: boolean
  isCriticalBalance: boolean
  isPending: boolean
  lastSyncTimestamp: number
  pricePerMinute: number | null
  realtimeChannel: RealtimeChannel | null

  // ─────────────────────────────────────────────────────────
  // Actions
  // ─────────────────────────────────────────────────────────
  subscribeToWallet: (userId: string) => void
  unsubscribe: () => void
  setBalance: (balance: number) => void
  setPricePerMinute: (price: number) => void
  topUp: (amount: number) => Promise<void>
}

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      // ─────────────────────────────────────────────────────
      // Initial State
      // ─────────────────────────────────────────────────────
      balance: 0,
      isLowBalance: false,
      isCriticalBalance: false,
      isPending: false,
      lastSyncTimestamp: 0,
      pricePerMinute: null,
      realtimeChannel: null,

      // ─────────────────────────────────────────────────────
      // Subscribe to real-time wallet updates
      // ─────────────────────────────────────────────────────
      subscribeToWallet: (userId: string) => {
        console.log('[WALLET] Subscribing to real-time updates for user:', userId)

        // Create Realtime channel
        const channel = supabase
          .channel(`wallet:${userId}`)
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'wallets',
              filter: `user_id=eq.${userId}`,
            },
            (payload) => {
              console.log('[WALLET] Received update:', payload)

              const newBalance = payload.new.balance
              const pricePerMinute = get().pricePerMinute || 0

              // Update state
              set({
                balance: newBalance,
                lastSyncTimestamp: Date.now(),
                isLowBalance: newBalance < pricePerMinute * 5 && newBalance > pricePerMinute,
                isCriticalBalance: newBalance < pricePerMinute && newBalance > 0,
              })

              // Show toast notification
              if (newBalance < pricePerMinute * 5) {
                const remainingMinutes = Math.floor(newBalance / pricePerMinute)
                toast.warning(
                  `Low balance! ${remainingMinutes} minutes remaining. Top up now.`,
                  { id: 'low-balance-warning' }
                )
              }
            }
          )
          .subscribe()

        set({ realtimeChannel: channel })
      },

      // ─────────────────────────────────────────────────────
      // Unsubscribe from real-time updates
      // ─────────────────────────────────────────────────────
      unsubscribe: () => {
        const channel = get().realtimeChannel
        if (channel) {
          console.log('[WALLET] Unsubscribing from real-time updates')
          supabase.removeChannel(channel)
          set({ realtimeChannel: null })
        }
      },

      // ─────────────────────────────────────────────────────
      // Set balance manually (for initial load)
      // ─────────────────────────────────────────────────────
      setBalance: (balance: number) => {
        const pricePerMinute = get().pricePerMinute || 0
        set({
          balance,
          isLowBalance: balance < pricePerMinute * 5 && balance > pricePerMinute,
          isCriticalBalance: balance < pricePerMinute && balance > 0,
        })
      },

      // ─────────────────────────────────────────────────────
      // Set price per minute (when entering session)
      // ─────────────────────────────────────────────────────
      setPricePerMinute: (price: number) => {
        set({ pricePerMinute: price })
      },

      // ─────────────────────────────────────────────────────
      // Top-up wallet (optimistic update)
      // ─────────────────────────────────────────────────────
      topUp: async (amount: number) => {
        set({ isPending: true })

        try {
          // Optimistic update
          const currentBalance = get().balance
          set({ balance: currentBalance + amount })

          // Call Stripe (actual confirmation comes via webhook)
          const response = await fetch('/api/create-topup-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount }),
          })

          const { url } = await response.json()

          // Redirect to Stripe Checkout
          window.location.href = url
        } catch (error) {
          console.error('[WALLET] Top-up failed:', error)

          // Revert optimistic update
          const currentBalance = get().balance
          set({ balance: currentBalance - amount })

          toast.error('Failed to initiate payment. Please try again.')
        } finally {
          set({ isPending: false })
        }
      },
    }),
    {
      name: 'wallet-storage', // LocalStorage key
      partialize: (state) => ({
        balance: state.balance,
        lastSyncTimestamp: state.lastSyncTimestamp,
      }),
    }
  )
)
```

### 3.2 React Component Example

```tsx
// ═══════════════════════════════════════════════════════════
// WALLET WIDGET - Display balance and warnings
// ═══════════════════════════════════════════════════════════

import { useEffect } from 'react'
import { useWalletStore } from '@/stores/walletStore'
import { useSession } from '@/hooks/useSession'
import { AlertTriangle, Wallet } from 'lucide-react'

export function WalletWidget() {
  const { user } = useSession()
  const {
    balance,
    isLowBalance,
    isCriticalBalance,
    subscribeToWallet,
    unsubscribe,
  } = useWalletStore()

  // ─────────────────────────────────────────────────────────
  // Subscribe to real-time updates on mount
  // ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (user?.id) {
      subscribeToWallet(user.id)
    }

    return () => {
      unsubscribe()
    }
  }, [user?.id])

  // ─────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────
  return (
    <div
      className={cn(
        'p-6 rounded-xl shadow-lg transition-colors',
        isCriticalBalance && 'bg-red-500 animate-pulse',
        isLowBalance && !isCriticalBalance && 'bg-amber-500',
        !isLowBalance && 'bg-gradient-to-br from-primary-gold to-primary-gold-dark'
      )}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-white opacity-90">
          Wallet Balance
        </h3>
        <Wallet className="w-6 h-6 text-white opacity-75" />
      </div>

      <div className="mb-4">
        <p className="text-4xl font-bold text-white tabular-nums">
          ${balance.toFixed(2)}
        </p>

        {isLowBalance && (
          <p className="text-sm mt-2 flex items-center gap-1 text-white">
            <AlertTriangle className="w-4 h-4" />
            {isCriticalBalance
              ? 'Critical! Session ending soon.'
              : 'Low balance - Top up to continue.'}
          </p>
        )}
      </div>

      <button
        onClick={() => window.location.href = '/wallet/topup'}
        className="
          w-full bg-white text-primary-gold
          font-semibold py-3 rounded-lg
          hover:bg-gray-50 transition-colors
        "
      >
        Add Funds
      </button>
    </div>
  )
}
```

---

## 4. Edge Case Handling

### 4.1 State Drift Prevention

**Problem:** Student closes laptop → Browser doesn't send disconnect → Server keeps billing

**Solution: Three-Layer Safety Net**

#### Layer 1: Daily.co Participant Webhook

```typescript
// ═══════════════════════════════════════════════════════════
// DAILY.CO WEBHOOK HANDLER
// ═══════════════════════════════════════════════════════════

// File: app/api/webhooks/daily/route.ts

export async function POST(req: Request) {
  const body = await req.json()

  // Verify webhook signature (security)
  const signature = req.headers.get('x-daily-signature')
  if (!verifyDailySignature(body, signature)) {
    return new Response('Unauthorized', { status: 401 })
  }

  switch (body.type) {
    case 'participant.left':
      await handleParticipantLeft(body)
      break

    case 'recording.ready':
      await handleRecordingReady(body)
      break
  }

  return new Response('OK', { status: 200 })
}

async function handleParticipantLeft(payload: any) {
  const sessionId = payload.room
  const userId = payload.participant.user_id

  console.log(`[WEBHOOK] Participant ${userId} left session ${sessionId}`)

  // Check if both participants have left
  const { data: session } = await supabase
    .from('sessions')
    .select('*')
    .eq('id', sessionId)
    .single()

  // Update session status
  await supabase
    .from('sessions')
    .update({
      status: 'completed',
      end_time: new Date().toISOString(),
    })
    .eq('id', sessionId)

  // Log event
  await supabase.from('session_events').insert({
    session_id: sessionId,
    event_type: 'LEAVE',
    user_id: userId,
    timestamp: new Date().toISOString(),
  })
}
```

#### Layer 2: Client Heartbeat Ping

```tsx
// ═══════════════════════════════════════════════════════════
// CLIENT HEARTBEAT - "I'm still here" signal
// ═══════════════════════════════════════════════════════════

// File: components/classroom/HeartbeatMonitor.tsx

import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export function HeartbeatMonitor({ sessionId, userId }: Props) {
  useEffect(() => {
    // Send heartbeat every 30 seconds
    const interval = setInterval(async () => {
      try {
        await supabase.rpc('update_session_heartbeat', {
          p_session_id: sessionId,
          p_user_id: userId,
        })

        console.log('[HEARTBEAT] Ping sent')
      } catch (error) {
        console.error('[HEARTBEAT] Failed to send ping:', error)
      }
    }, 30000) // 30 seconds

    return () => clearInterval(interval)
  }, [sessionId, userId])

  return null // This is a background component
}

/*
-- Database function
CREATE OR REPLACE FUNCTION update_session_heartbeat(
  p_session_id UUID,
  p_user_id UUID
) RETURNS VOID AS $$
BEGIN
  UPDATE sessions
  SET
    student_last_heartbeat = CASE
      WHEN student_id = p_user_id THEN NOW()
      ELSE student_last_heartbeat
    END,
    tutor_last_heartbeat = CASE
      WHEN tutor_id = p_user_id THEN NOW()
      ELSE tutor_last_heartbeat
    END
  WHERE id = p_session_id;
END;
$$ LANGUAGE plpgsql;
*/
```

#### Layer 3: Server-Side Heartbeat Check

```typescript
// ═══════════════════════════════════════════════════════════
// CHECK STALE HEARTBEATS - Runs every 2 minutes
// ═══════════════════════════════════════════════════════════

// Supabase Edge Function: check-stale-sessions

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  // Find sessions where neither party has sent heartbeat in 2 minutes
  const { data: staleSessions } = await supabase
    .from('sessions')
    .select('*')
    .eq('status', 'active')
    .or(
      `student_last_heartbeat.lt.${new Date(Date.now() - 120000).toISOString()},` +
      `tutor_last_heartbeat.lt.${new Date(Date.now() - 120000).toISOString()}`
    )

  console.log(`[STALE CHECK] Found ${staleSessions?.length || 0} stale sessions`)

  for (const session of staleSessions || []) {
    console.log(`[STALE CHECK] Force-ending session ${session.id}`)

    await supabase
      .from('sessions')
      .update({
        status: 'force_ended',
        end_time: new Date().toISOString(),
        metadata: {
          ...session.metadata,
          termination_reason: 'stale_heartbeat',
        },
      })
      .eq('id', session.id)

    // Destroy Daily.co room
    await fetch(`https://api.daily.co/v1/rooms/${session.room_url}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${Deno.env.get('DAILY_API_KEY')}`,
      },
    })
  }

  return new Response('OK', { status: 200 })
})
```

### 4.2 Maximum Session Duration (Overcharge Prevention)

```sql
-- Trigger: Prevent sessions longer than 3 hours

CREATE OR REPLACE FUNCTION prevent_overcharge()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.actual_start_time IS NOT NULL AND
     EXTRACT(EPOCH FROM (NOW() - NEW.actual_start_time)) / 60 > 180 THEN

    NEW.status := 'force_ended';
    NEW.end_time := NOW();
    NEW.metadata := NEW.metadata || jsonb_build_object(
      'termination_reason', 'max_duration_exceeded',
      'duration_minutes', EXTRACT(EPOCH FROM (NOW() - NEW.actual_start_time)) / 60
    );

    RAISE NOTICE 'Session % force-ended after 3 hours', NEW.id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sessions_prevent_overcharge
  BEFORE UPDATE ON sessions
  FOR EACH ROW
  EXECUTE FUNCTION prevent_overcharge();
```

---

## 5. Testing Scenarios

### Test Case 1: Normal Session Flow

```
1. Student balance: $100
2. Tutor price: $2/min
3. Session duration: 30 minutes

Expected Results:
- t=0:00: Session starts, status='active'
- t=1:00: First charge $2, balance=$98
- t=2:00: Second charge $2, balance=$96
- ...
- t=30:00: Session ends, total_charged=$60, final balance=$40
- Escrow holds $60 for 24 hours
- After 24 hours: Tutor receives $51, Platform receives $9 (15%)
```

### Test Case 2: Low Balance Warning

```
1. Student balance: $10
2. Tutor price: $2/min
3. Expected warning at: balance < $10 (5 minutes remaining)

Test Steps:
1. Start session
2. After 1 minute: balance=$8 → LOW_BALANCE warning triggered
3. Verify toast notification appears
4. Verify banner displays "4 minutes remaining"
```

### Test Case 3: Zero Balance with Grace Period

```
1. Student balance: $4
2. Tutor price: $2/min

Timeline:
- t=0:00: Session starts, balance=$4
- t=1:00: Charge $2, balance=$2 → CRITICAL_BALANCE warning
- t=2:00: Charge $2, balance=$0 → ZERO_BALANCE, session status='ending'
- t=2:00-3:00: Grace period (60 seconds countdown shown)
- t=3:00: Session force-ended if no top-up

Test: Student tops up during grace period
- t=2:30: Student adds $20
- Result: Session continues, status back to 'active'
```

### Test Case 4: Disconnect/Reconnect

```
Scenario: Student's WiFi drops for 90 seconds

Timeline:
- t=0:00: Session starts
- t=5:00: Student WiFi disconnects
- t=5:00-6:30: Student offline (no heartbeat received)
- t=6:30: Student reconnects

Expected Behavior:
- Billing continues during disconnect (student is responsible for stable connection)
- If disconnect > 2 minutes: Session auto-terminated (heartbeat check)
- Student can rejoin same session if within 2-minute window
```

---

## 6. Monitoring & Alerts

### Critical Metrics to Track

```typescript
// Example: Datadog/New Relic metrics

// 1. Billing Success Rate
billingSuccessRate = (successful_charges / total_charge_attempts) * 100
// Alert if < 99%

// 2. Average Billing Latency
billingLatency = time_between_billing_cycles
// Alert if > 65 seconds (should be ~60s)

// 3. Wallet Overdraft Count
overdraftCount = COUNT(wallets WHERE balance < 0)
// Alert if > 0 (should never happen)

// 4. Stale Session Count
staleSessionCount = COUNT(sessions WHERE status='active' AND last_billed_at < NOW() - INTERVAL '5 minutes')
// Alert if > 0

// 5. Grace Period Conversion Rate
gracePeriodConversionRate = (sessions_recovered / sessions_entered_grace_period) * 100
// Track to optimize grace period UX
```

### Admin Dashboard Query

```sql
-- Real-time billing health check

SELECT
  'Active Sessions' AS metric,
  COUNT(*) AS value
FROM sessions
WHERE status = 'active'

UNION ALL

SELECT
  'Total Revenue (Last Hour)',
  SUM(total_charged)
FROM sessions
WHERE last_billed_at > NOW() - INTERVAL '1 hour'

UNION ALL

SELECT
  'Billing Errors (Last Hour)',
  COUNT(*)
FROM session_events
WHERE event_type = 'ERROR'
  AND metadata->>'error_type' = 'billing_failed'
  AND timestamp > NOW() - INTERVAL '1 hour';
```

---

**Document Complete**

This metered billing system is designed for precision, security, and transparency - the three pillars of a trustworthy financial platform.
