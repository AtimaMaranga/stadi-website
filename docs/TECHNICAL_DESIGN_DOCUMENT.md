# Technical Design Document (TDD)
## SwahiliConnect - Premium Metered Tutoring Platform

**Document Version:** 1.0
**Date:** December 2, 2025
**Status:** Architecture Specification
**Author:** Senior Solutions Architect

---

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Technical Stack & Rationale](#technical-stack--rationale)
3. [System Architecture Overview](#system-architecture-overview)
4. [Core Feature Specifications](#core-feature-specifications)
5. [Database Design](#database-design)
6. [Security & Risk Mitigation](#security--risk-mitigation)
7. [Performance & Scalability](#performance--scalability)
8. [Development Milestones](#development-milestones)

---

## 1. Executive Summary

SwahiliConnect is a real-time, metered video tutoring platform connecting native East African Swahili tutors with global learners. Unlike traditional booking platforms that sell hour blocks, SwahiliConnect implements a **Pay-As-You-Go** model charging students per minute of active instruction.

### Core Differentiators
- **Metered Billing Engine:** Real-time per-minute wallet deduction during video sessions
- **Low-Bandwidth Optimization:** Built specifically for East African internet infrastructure
- **Specialized Language Tools:** Swahili-specific classroom features (Noun Class references, grammar tools)
- **Dual-Currency System:** International card payments (USD/GBP/EUR) → Local payouts (M-Pesa/Mobile Money)

---

## 2. Technical Stack & Rationale

### 2.1 Frontend Architecture

**Technology:** Next.js 14 (App Router) + TypeScript + Tailwind CSS

**Rationale:**
- **Next.js 14 App Router** provides:
  - Server Components for reduced client-side JavaScript (crucial for mobile users in emerging markets)
  - Streaming SSR for faster perceived load times
  - Built-in API routes for secure server-side operations
  - Automatic code splitting reducing initial bundle size

- **TypeScript** ensures:
  - Type safety for complex financial calculations (wallet balances, per-minute rates)
  - Reduced runtime errors in production
  - Better developer experience with autocomplete for Supabase schemas

- **Tailwind CSS** enables:
  - Rapid prototyping of custom "Modern Savanna" design system
  - Smaller CSS bundle (tree-shaking unused styles)
  - Mobile-first responsive design by default

**Configuration Strategy:**
```typescript
// next.config.js
module.exports = {
  experimental: {
    serverActions: true, // For secure wallet operations
  },
  images: {
    domains: ['supabase.co'], // Tutor profile images
    formats: ['image/webp'], // Bandwidth optimization
  },
}
```

### 2.2 State Management

**Technology:** Zustand + Supabase Realtime

**Rationale:**
- **Zustand** chosen over Redux for:
  - Minimal boilerplate (critical for fast development)
  - Direct subscription model perfect for wallet balance updates
  - No context provider overhead (better performance)
  - Persistent middleware for offline balance caching

**Wallet Store Architecture:**
```typescript
// stores/walletStore.ts
interface WalletState {
  balance: number;           // Current balance in credits
  isLowBalance: boolean;     // Triggers UI warning
  lastSyncTimestamp: number; // Prevents state drift
  transactionLog: Transaction[]; // Client-side audit trail
}
```

### 2.3 Backend & Database

**Technology:** Supabase (PostgreSQL + Realtime + Edge Functions)

**Rationale:**

1. **Supabase Realtime** provides:
   - Sub-second wallet balance updates via WebSocket
   - Automatic reconnection handling (critical for unstable connections)
   - Presence tracking (know who's in the video room)
   - Database triggers → Client updates without polling

2. **PostgreSQL** offers:
   - ACID compliance for financial transactions
   - Row-Level Security (RLS) for multi-tenant isolation
   - Sophisticated querying for "Find Available Tutors"
   - JSON columns for flexible metadata (session recordings, chat logs)

3. **Supabase Edge Functions** (Deno runtime) for:
   - **Billing Heartbeat:** Serverless function runs every 60s to deduct wallet
   - **Rate Limiting:** Prevent API abuse on wallet top-ups
   - **Webhook Handlers:** Process Stripe/Paystack callbacks
   - **Geographic Distribution:** Deploy to East Africa (Nairobi) region

**Why NOT traditional Express.js backend?**
- Supabase eliminates need for custom WebSocket infrastructure
- Automatic HTTPS, connection pooling, backups
- Built-in authentication (email, OAuth) with JWTs
- Cost: $25/month vs $200+ for managed PostgreSQL + Redis + WebSocket server

### 2.4 Video Infrastructure

**Technology:** Daily.co (Primary) with Agora.io fallback

**Daily.co Selection Rationale:**
- **Bandwidth Adaptation:** Automatically scales quality 1080p → 360p based on network
- **Network Test API:** Pre-flight check before session start
- **TURN Server Redundancy:** Ensures connectivity even behind strict firewalls
- **Recording Integration:** Server-side recording stored to S3
- **Custom UI:** Headless mode allows building custom Swahili-specific interface

**Configuration for East African Networks:**
```javascript
const dailyConfig = {
  audioSource: 'music', // Optimized for speech
  videoSource: {
    width: 640,
    height: 480,
    frameRate: 15, // Lower FPS conserves bandwidth
  },
  maxMessagingBurst: 5, // Rate limit chat messages
  simulcast: true, // Multiple quality layers
  preferredCodec: 'VP9', // Better compression than H.264
}
```

**Agora.io Fallback Trigger:**
- If Daily.co network test shows <500 kbps upload: Switch to Agora
- Agora's "Clear Vision" mode optimized for sub-300 kbps scenarios

### 2.5 Payment Processing

**Inbound (Student → Platform):**
- **Stripe Checkout:** Handles USD/GBP/EUR card processing
- **Why Stripe:**
  - 135+ currencies, automatic tax calculation
  - SCA (Strong Customer Authentication) compliance
  - Webhook retry mechanism (critical for wallet top-ups)
  - Test mode for safe development

**Outbound (Platform → Tutor):**
- **Paystack API:** M-Pesa (Kenya), Bank transfers (Tanzania)
- **Flutterwave (Backup):** Mobile Money (Uganda)
- **Implementation:** Supabase Edge Function polls `pending_payouts` table every 6 hours

**Escrow Logic:**
- Funds deducted from student wallet → Held in `escrow_ledger` table
- Released to tutor balance 24 hours after session (dispute window)
- Platform commission (15%) deducted at release time

---

## 3. System Architecture Overview

### 3.1 High-Level Data Flow

```
┌─────────────┐          ┌──────────────┐          ┌─────────────┐
│   Student   │          │   Supabase   │          │    Tutor    │
│  (Browser)  │◄────────►│   Realtime   │◄────────►│  (Browser)  │
└─────────────┘          └──────────────┘          └─────────────┘
       │                        │                          │
       │ Video/Audio            │                          │
       └────────────────────────┼──────────────────────────┘
                                │
                         ┌──────▼──────┐
                         │   Daily.co  │
                         │ WebRTC Grid │
                         └─────────────┘
```

### 3.2 Metered Billing Flow

```
1. Student clicks "Start Session" → Creates session record (status: 'pending')
2. Daily.co room created → session.room_url stored
3. Both parties join → Daily.co webhook → session.status = 'active'
4. Supabase Edge Function "billing-heartbeat" triggered:

   EVERY 60 SECONDS:
   ┌──────────────────────────────────────────────┐
   │ 1. Query active sessions (status='active')   │
   │ 2. Calculate elapsed time (now - start_time) │
   │ 3. Deduct credits from student wallet        │
   │ 4. Write to transactions_ledger              │
   │ 5. Broadcast new balance via Realtime        │
   │ 6. Check if balance < price_per_minute       │
   │    └─► Send "LOW_BALANCE" event to client   │
   └──────────────────────────────────────────────┘

5. Client receives LOW_BALANCE → Shows banner → Student tops up in-call
6. Balance reaches 0 → Edge Function sets session.status = 'ending'
7. Client receives 'ending' → 60-second countdown → Video terminates
```

### 3.3 Component Architecture

**Next.js App Structure:**
```
app/
├── (auth)/
│   ├── login/
│   ├── signup/
│   └── onboarding/        # Tutor verification flow
├── (student)/
│   ├── dashboard/
│   ├── search-tutors/
│   ├── wallet/
│   └── classroom/[sessionId]/
├── (tutor)/
│   ├── dashboard/
│   ├── availability/
│   └── earnings/
├── (admin)/
│   └── god-mode/
└── api/
    ├── webhooks/
    │   ├── stripe/
    │   └── daily/
    └── actions/           # Server Actions for mutations
```

---

## 4. Core Feature Specifications

### 4.1 The "Heartbeat" Billing Engine

**Problem Statement:**
Traditional billing systems charge upfront for fixed durations. SwahiliConnect requires sub-minute precision with real-time wallet updates visible to both parties.

**Solution Architecture:**

#### Server-Side Heartbeat (Supabase Edge Function)

```typescript
// supabase/functions/billing-heartbeat/index.ts

export default async function handler(req: Request) {
  const supabase = createClient(...)

  // Query all active sessions
  const { data: activeSessions } = await supabase
    .from('sessions')
    .select('*, student:profiles!student_id(*), tutor:profiles!tutor_id(*)')
    .eq('status', 'active')
    .lt('last_billed_at', new Date(Date.now() - 60000)) // Not billed in last 60s

  for (const session of activeSessions) {
    const elapsedMinutes = Math.floor(
      (Date.now() - new Date(session.last_billed_at).getTime()) / 60000
    )

    const chargeAmount = session.price_per_minute * elapsedMinutes

    // START TRANSACTION
    const { data: wallet } = await supabase
      .from('wallets')
      .select('balance')
      .eq('user_id', session.student_id)
      .single()

    if (wallet.balance < chargeAmount) {
      // ZERO-BALANCE PROTOCOL TRIGGERED
      await handleInsufficientFunds(session)
      continue
    }

    // Deduct from student wallet
    await supabase.rpc('deduct_wallet_balance', {
      p_user_id: session.student_id,
      p_amount: chargeAmount
    })

    // Write to immutable ledger
    await supabase.from('transactions_ledger').insert({
      type: 'BILLING_DEDUCTION',
      from_user_id: session.student_id,
      amount: chargeAmount,
      session_id: session.id,
      timestamp: new Date(),
      metadata: { elapsed_minutes: elapsedMinutes }
    })

    // Update escrow (funds held until session complete)
    await supabase.rpc('add_to_escrow', {
      p_session_id: session.id,
      p_amount: chargeAmount
    })

    // Update session record
    await supabase
      .from('sessions')
      .update({
        last_billed_at: new Date(),
        total_charged: session.total_charged + chargeAmount
      })
      .eq('id', session.id)

    // Broadcast balance update (triggers Realtime)
    // Client Zustand store automatically updates
  }

  return new Response('OK', { status: 200 })
}
```

#### Client-Side State Synchronization

```typescript
// stores/walletStore.ts
import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'

const walletStore = create<WalletState>((set, get) => ({
  balance: 0,
  isLowBalance: false,

  // Subscribe to Realtime updates
  subscribeToWallet: (userId: string) => {
    const channel = supabase
      .channel(`wallet:${userId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'wallets',
        filter: `user_id=eq.${userId}`
      }, (payload) => {
        const newBalance = payload.new.balance
        set({
          balance: newBalance,
          isLowBalance: newBalance < (get().pricePerMinute * 5),
          lastSyncTimestamp: Date.now()
        })

        // Trigger low-balance warning UI
        if (newBalance < (get().pricePerMinute * 5)) {
          toast.warning('Low balance! Top up to continue session.')
        }
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }
}))
```

#### Edge Case Handling: State Drift Prevention

**Problem:** Student closes laptop → Browser doesn't send disconnect event → Server continues billing

**Solution: Three-Layer Safety Net**

1. **Daily.co Participant Webhook:**
   ```javascript
   // Daily.co sends "participant.left" webhook
   POST /api/webhooks/daily
   {
     "event": "participant.left",
     "participant_id": "student-123",
     "session_name": "sess-abc"
   }

   // Handler immediately marks session as 'disconnected'
   ```

2. **Client Heartbeat Ping:**
   ```typescript
   // Every 30 seconds, client sends "I'm still here" ping
   useEffect(() => {
     const interval = setInterval(async () => {
       await supabase.rpc('update_session_heartbeat', {
         p_session_id: sessionId
       })
     }, 30000)
   }, [])

   // Server checks: If no heartbeat for 2 minutes → Force disconnect
   ```

3. **Maximum Session Duration:**
   ```sql
   -- Database constraint
   CREATE OR REPLACE FUNCTION prevent_overcharge()
   RETURNS TRIGGER AS $$
   BEGIN
     IF (EXTRACT(EPOCH FROM (NOW() - NEW.start_time)) / 60) > 180 THEN
       -- Maximum 3-hour session
       NEW.status := 'force_ended';
       NEW.end_time := NOW();
     END IF;
     RETURN NEW;
   END;
   $$ LANGUAGE plpgsql;
   ```

#### Zero-Balance Protocol (Step-by-Step)

```
┌─────────────────────────────────────────────────────────────┐
│ Balance State Machine                                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  NORMAL (balance > 5min) ──┐                                │
│                             │                                │
│                             ▼                                │
│  WARNING (balance < 5min, > 1min)                           │
│    └─► UI: Yellow banner "Low Balance - Top Up Now"        │
│                             │                                │
│                             ▼                                │
│  CRITICAL (balance < 1min, > 0)                             │
│    └─► UI: Red banner "Session ending soon!"               │
│    └─► Audio: Chime every 15 seconds                       │
│                             │                                │
│                             ▼                                │
│  GRACE_PERIOD (balance = 0, 60s countdown)                  │
│    └─► Edge Function sets session.status = 'ending'        │
│    └─► Client shows countdown modal (60...59...58)         │
│    └─► "Add funds now to continue"                         │
│                             │                                │
│                             ▼                                │
│  TERMINATED (60s elapsed)                                    │
│    └─► Daily.co room destroyed                             │
│    └─► session.status = 'completed'                        │
│    └─► Redirect to "Session Summary" page                  │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

#### In-Call Top-Up Flow

**Requirement:** Student must be able to add funds without leaving the video call.

**Implementation:**

1. **Modal Overlay** (doesn't unmount video component):
   ```tsx
   <VideoRoom>
     <DailyVideo />
     {isLowBalance && (
       <TopUpModal>
         <StripePaymentElement />
         {/* Video continues playing in background */}
       </TopUpModal>
     )}
   </VideoRoom>
   ```

2. **Optimistic UI Update:**
   ```typescript
   async function handleTopUp(amount: number) {
     // Immediately show "Processing..." (don't wait for Stripe webhook)
     setWalletState({ balance: wallet.balance + amount, isPending: true })

     // Stripe Payment Intent
     const { sessionId } = await stripe.checkout.sessions.create({
       mode: 'payment',
       success_url: '/classroom?topup=success'
     })

     // Open Stripe modal (non-blocking)
     stripe.redirectToCheckout({ sessionId })
   }

   // Webhook confirms → Supabase updates wallet → Realtime pushes update
   ```

---

### 4.2 The "God Mode" Admin Dashboard

**Philosophy:** Absolute visibility and control without breaking the financial ledger.

#### Live Session Monitor

**UI Component:**
```tsx
// app/(admin)/god-mode/components/LiveSessionsTable.tsx
export function LiveSessionsTable() {
  const { data: sessions } = useQuery({
    queryKey: ['admin-live-sessions'],
    queryFn: async () => {
      const { data } = await supabase
        .from('sessions')
        .select(`
          *,
          student:profiles!student_id(full_name, email),
          tutor:profiles!tutor_id(full_name, email)
        `)
        .eq('status', 'active')
        .order('start_time', { ascending: false })
      return data
    },
    refetchInterval: 5000 // Live update every 5s
  })

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Session ID</TableHead>
          <TableHead>Student</TableHead>
          <TableHead>Tutor</TableHead>
          <TableHead>Duration</TableHead>
          <TableHead>Revenue</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sessions?.map(session => (
          <TableRow key={session.id}>
            <TableCell>{session.id.slice(0, 8)}</TableCell>
            <TableCell>{session.student.full_name}</TableCell>
            <TableCell>{session.tutor.full_name}</TableCell>
            <TableCell>
              <LiveDuration startTime={session.start_time} />
            </TableCell>
            <TableCell>
              ${session.total_charged.toFixed(2)}
            </TableCell>
            <TableCell>
              <Button onClick={() => viewSession(session.id)}>
                View Live
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
```

#### Dispute Resolution Center

**Feature Set:**

1. **Server-Side Logs (Immutable Audit Trail):**
   ```sql
   CREATE TABLE session_events (
     id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
     session_id UUID REFERENCES sessions(id),
     event_type TEXT NOT NULL, -- 'JOIN', 'LEAVE', 'RECONNECT', 'MESSAGE'
     user_id UUID REFERENCES profiles(id),
     timestamp TIMESTAMPTZ DEFAULT NOW(),
     metadata JSONB,
     ip_address INET
   );

   -- Example query: "When did tutor join?"
   SELECT * FROM session_events
   WHERE session_id = 'sess-123'
     AND event_type = 'JOIN'
     AND user_id = 'tutor-456';
   ```

2. **Timeline Visualization:**
   ```tsx
   // Shows graphical timeline of session
   <Timeline>
     <Event time="14:00:00" icon={User}>Student joined</Event>
     <Event time="14:02:15" icon={User}>Tutor joined</Event>
     <Event time="14:05:30" icon={Wifi}>Student reconnected</Event>
     <Event time="14:45:00" icon={DollarSign}>
       Student balance depleted
     </Event>
     <Event time="14:46:00" icon={X}>Session ended</Event>
   </Timeline>
   ```

3. **Chat Log Viewer:**
   ```typescript
   // Messages stored in JSONB column
   SELECT
     messages,
     sender_id,
     timestamp
   FROM session_events
   WHERE session_id = 'sess-123'
     AND event_type = 'MESSAGE'
   ORDER BY timestamp ASC;
   ```

#### Financial Override System

**Refund Logic (Without Breaking Double-Entry):**

```sql
-- Never DELETE from transactions_ledger
-- Instead, create compensating transaction

CREATE OR REPLACE FUNCTION admin_issue_refund(
  p_admin_id UUID,
  p_original_transaction_id UUID,
  p_reason TEXT
) RETURNS VOID AS $$
DECLARE
  v_original_amount NUMERIC;
  v_student_id UUID;
BEGIN
  -- Get original transaction
  SELECT amount, from_user_id
  INTO v_original_amount, v_student_id
  FROM transactions_ledger
  WHERE id = p_original_transaction_id;

  -- Create refund transaction
  INSERT INTO transactions_ledger (
    type,
    to_user_id,
    amount,
    reference_transaction_id,
    created_by_admin_id,
    metadata
  ) VALUES (
    'ADMIN_REFUND',
    v_student_id,
    v_original_amount,
    p_original_transaction_id,
    p_admin_id,
    jsonb_build_object('reason', p_reason)
  );

  -- Add back to student wallet
  UPDATE wallets
  SET balance = balance + v_original_amount
  WHERE user_id = v_student_id;

  -- Deduct from escrow or tutor balance
  -- (Complex logic depending on session state)

END;
$$ LANGUAGE plpgsql;
```

**Admin Audit Log:**
```sql
CREATE TABLE admin_actions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID REFERENCES profiles(id),
  action_type TEXT, -- 'REFUND', 'BAN_USER', 'APPROVE_TUTOR'
  target_id UUID,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  ip_address INET,
  reason TEXT
);
```

---

### 4.3 The Swahili Classroom Experience

**Design Principle:** This is not a generic video tool. Every UI element serves the language learning mission.

#### Layout Architecture

**Desktop (Widescreen):**
```
┌────────────────────────────────────────────────────────────┐
│  TUTOR VIDEO (320x240)  │  INTERACTIVE WHITEBOARD         │
│                          │                                  │
│  STUDENT VIDEO (160x120) │  [Drawing Tools] [Noun Class]  │
│  (Picture-in-Picture)    │                                  │
│                          │  ┌──────────────────────────┐  │
│                          │  │                          │  │
│                          │  │  Shared Canvas           │  │
│                          │  │                          │  │
│                          │  └──────────────────────────┘  │
├──────────────────────────┴──────────────────────────────────┤
│  CHAT & RESOURCES                                           │
│  [Type message...]  [📎 Attach]  [📚 Resources]           │
└────────────────────────────────────────────────────────────┘
```

**Mobile (Stacked):**
```
┌─────────────────────┐
│  TUTOR VIDEO        │
│                     │
│  [Student PiP]      │
├─────────────────────┤
│  TABS:              │
│  [ Whiteboard ]     │
│  [ Chat ]           │
│  [ Grammar ]        │
└─────────────────────┘
```

#### The "Noun Class" Reference Sidebar

**Problem:** Swahili has 18 noun classes (M/Wa, Ki/Vi, etc.). Students constantly need reference.

**Solution:**
```tsx
// components/classroom/NounClassSidebar.tsx
export function NounClassSidebar() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button
        variant="ghost"
        className="fixed right-4 top-20 z-50"
        onClick={() => setIsOpen(!isOpen)}
      >
        <BookOpen /> Ngeli (Classes)
      </Button>

      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent side="right" className="w-[400px]">
          <SheetHeader>
            <SheetTitle>Swahili Noun Classes</SheetTitle>
          </SheetHeader>

          <ScrollArea className="h-[calc(100vh-100px)]">
            {NOUN_CLASSES.map(nounClass => (
              <AccordionItem key={nounClass.id}>
                <AccordionTrigger>
                  {nounClass.name} ({nounClass.prefix})
                </AccordionTrigger>
                <AccordionContent>
                  <p>{nounClass.description}</p>
                  <h4>Examples:</h4>
                  <ul>
                    {nounClass.examples.map(ex => (
                      <li key={ex}>{ex}</li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </>
  )
}
```

**Data Structure:**
```typescript
const NOUN_CLASSES = [
  {
    id: 1,
    name: "M-Wa",
    prefix: "m-/wa-",
    description: "People and living things",
    examples: ["mtu/watu (person/people)", "mwalimu/walimu (teacher/teachers)"]
  },
  {
    id: 2,
    name: "Ki-Vi",
    prefix: "ki-/vi-",
    description: "Objects, languages, and diminutives",
    examples: ["kitabu/vitabu (book/books)", "kiswahili (Swahili language)"]
  },
  // ... 16 more classes
]
```

#### Resource Drawer (Admin-Uploaded PDFs)

**Admin Upload Flow:**
```typescript
// app/(admin)/resources/page.tsx
async function uploadResource(file: File) {
  // Upload to Supabase Storage
  const { data } = await supabase.storage
    .from('learning-resources')
    .upload(`public/${file.name}`, file)

  // Create metadata record
  await supabase.from('global_resources').insert({
    title: file.name,
    file_url: data.path,
    category: 'Grammar', // or 'Vocabulary', 'Culture'
    is_global: true, // Available to all classrooms
  })
}
```

**Classroom Integration:**
```tsx
// components/classroom/ResourceDrawer.tsx
function ResourceDrawer() {
  const { data: resources } = useQuery({
    queryKey: ['global-resources'],
    queryFn: async () => {
      const { data } = await supabase
        .from('global_resources')
        .select('*')
        .eq('is_global', true)
      return data
    }
  })

  function shareResourceInChat(resource: Resource) {
    // Send special message type to chat
    sendChatMessage({
      type: 'RESOURCE_SHARE',
      content: resource.title,
      metadata: {
        file_url: resource.file_url,
        thumbnail: resource.thumbnail_url
      }
    })
  }

  return (
    <Drawer>
      <DrawerTrigger>
        <Button>📚 Resources</Button>
      </DrawerTrigger>
      <DrawerContent>
        {resources?.map(resource => (
          <Card key={resource.id}>
            <CardHeader>{resource.title}</CardHeader>
            <CardFooter>
              <Button onClick={() => shareResourceInChat(resource)}>
                Share in Chat
              </Button>
            </CardFooter>
          </Card>
        ))}
      </DrawerContent>
    </Drawer>
  )
}
```

#### Connection Health Indicator

**Real-Time Network Quality Display:**

```tsx
// components/classroom/NetworkIndicator.tsx
function NetworkIndicator() {
  const [quality, setQuality] = useState<'good' | 'medium' | 'poor'>('good')
  const { callObject } = useDaily()

  useEffect(() => {
    if (!callObject) return

    // Daily.co provides network stats
    const interval = setInterval(async () => {
      const stats = await callObject.getNetworkStats()

      const uploadSpeed = stats.stats.latest.videoSend.bitsPerSecond / 1000 // kbps

      if (uploadSpeed > 1000) setQuality('good')
      else if (uploadSpeed > 500) setQuality('medium')
      else setQuality('poor')
    }, 5000)

    return () => clearInterval(interval)
  }, [callObject])

  return (
    <div className="flex items-center gap-2">
      <div className={cn(
        "h-3 w-3 rounded-full",
        quality === 'good' && "bg-green-500",
        quality === 'medium' && "bg-yellow-500",
        quality === 'poor' && "bg-red-500 animate-pulse"
      )} />
      <span className="text-sm">
        {quality === 'good' && 'Excellent connection'}
        {quality === 'medium' && 'Moderate connection'}
        {quality === 'poor' && 'Poor connection - reducing quality'}
      </span>
    </div>
  )
}
```

---

## 5. Database Design

*See separate file: `database_schema.sql` for complete SQL implementation*

### 5.1 Core Tables Overview

```
profiles (extends Supabase auth.users)
├── wallets (1:1)
│   └── transactions_ledger (1:many)
├── sessions (many:many via student_id, tutor_id)
│   ├── session_events (audit log)
│   └── reviews (1:1)
└── tutor_availability (1:many)

global_resources (admin-managed)
admin_actions (audit log)
escrow_ledger (financial holds)
```

### 5.2 Key Design Decisions

**Double-Entry Bookkeeping:**
```sql
-- Every debit has a corresponding credit
INSERT INTO transactions_ledger (type, from_user_id, amount)
VALUES ('DEBIT', 'student-123', 10.00);

INSERT INTO transactions_ledger (type, to_user_id, amount)
VALUES ('CREDIT', 'platform-escrow', 10.00);
```

**Immutable Ledger:**
```sql
-- No UPDATE or DELETE allowed
CREATE POLICY "Ledger is append-only"
  ON transactions_ledger
  FOR DELETE
  TO authenticated
  USING (false); -- Always deny deletes
```

**Row-Level Security (Multi-Tenancy):**
```sql
-- Students only see their own wallet
CREATE POLICY "Users see own wallet"
  ON wallets
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());
```

---

## 6. Security & Risk Mitigation

### 6.1 The "Free-Rider" Attack Vector

**Threat:** Malicious student blocks WebSocket billing signal while video continues.

**Defense Mechanisms:**

#### Layer 1: Server-Side Billing Authority
```typescript
// CLIENT CANNOT control billing
// All deductions happen server-side in Edge Function
// Client only DISPLAYS balance (read-only)
```

#### Layer 2: Video-Billing Coupling
```typescript
// Video access token expires every 5 minutes
// Token refresh requires:
// 1. Active wallet balance
// 2. Recent heartbeat ping
// 3. Session status = 'active'

async function refreshVideoToken(sessionId: string) {
  const { data: session } = await supabase
    .from('sessions')
    .select('*, student:wallets!student_id(balance)')
    .eq('id', sessionId)
    .single()

  if (session.student.balance < session.price_per_minute) {
    throw new Error('INSUFFICIENT_FUNDS')
  }

  // Generate new Daily.co token (5min expiry)
  const token = daily.createMeetingToken({
    room: session.room_url,
    exp: Math.floor(Date.now() / 1000) + 300 // 5 minutes
  })

  return token
}
```

#### Layer 3: Blockchain-Style Verification
```sql
-- Each billing cycle generates a hash
CREATE TABLE billing_cycles (
  id UUID PRIMARY KEY,
  session_id UUID,
  cycle_number INTEGER,
  amount_charged NUMERIC,
  previous_hash TEXT,
  current_hash TEXT GENERATED ALWAYS AS (
    md5(cycle_number || amount_charged || previous_hash)
  ) STORED
);

-- Client and server verify hash chain
-- If mismatch detected → Session terminated
```

### 6.2 The "No-Show" Risk

**Scenario:** Student books slot → Tutor waits 15 minutes → Student never joins.

**Policy Implementation:**

```sql
CREATE TYPE session_status AS ENUM (
  'scheduled',   -- Booking created
  'tutor_ready', -- Tutor joined video room
  'active',      -- Both parties present
  'student_late',-- Tutor present, student absent >5min
  'cancelled',
  'completed'
);

CREATE OR REPLACE FUNCTION check_no_show()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'tutor_ready' THEN
    -- Schedule check in 15 minutes
    PERFORM pg_cron.schedule(
      'check-no-show-' || NEW.id,
      '15 minutes',
      $$
        SELECT handle_no_show('NEW.id')
      $$
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION handle_no_show(p_session_id UUID)
RETURNS VOID AS $$
DECLARE
  v_session sessions%ROWTYPE;
BEGIN
  SELECT * INTO v_session FROM sessions WHERE id = p_session_id;

  IF v_session.status = 'tutor_ready' THEN
    -- Student never showed up

    -- Charge 25% cancellation fee
    INSERT INTO transactions_ledger (
      type,
      from_user_id,
      amount,
      metadata
    ) VALUES (
      'NO_SHOW_PENALTY',
      v_session.student_id,
      v_session.price_per_minute * 15 * 0.25, -- 15 min * 25%
      jsonb_build_object('reason', 'Student no-show')
    );

    -- Pay tutor 50% compensation
    UPDATE wallets
    SET balance = balance + (v_session.price_per_minute * 15 * 0.5)
    WHERE user_id = v_session.tutor_id;

    -- Mark session as cancelled
    UPDATE sessions
    SET status = 'cancelled',
        metadata = metadata || '{"cancellation_reason": "student_no_show"}'
    WHERE id = p_session_id;
  END IF;
END;
$$ LANGUAGE plpgsql;
```

### 6.3 Data Privacy & GDPR Compliance

**Personal Data Handling:**
```sql
-- Encryption at rest
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Encrypt sensitive fields
ALTER TABLE profiles
  ADD COLUMN id_document_encrypted BYTEA;

-- Encrypt on insert
INSERT INTO profiles (id_document_encrypted)
VALUES (pgp_sym_encrypt('ID_NUMBER', current_setting('app.encryption_key')));

-- Decrypt on read (only admins)
SELECT pgp_sym_decrypt(id_document_encrypted, current_setting('app.encryption_key'))
FROM profiles
WHERE id = 'user-123';
```

**Right to Deletion:**
```sql
CREATE OR REPLACE FUNCTION anonymize_user(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  -- Replace PII with anonymized values
  UPDATE profiles
  SET
    full_name = 'Deleted User',
    email = 'deleted-' || p_user_id || '@example.com',
    phone = NULL,
    id_document_encrypted = NULL
  WHERE id = p_user_id;

  -- Keep financial records (legal requirement) but anonymize
  -- Sessions, transactions remain for audit trail
END;
$$ LANGUAGE plpgsql;
```

---

## 7. Performance & Scalability

### 7.1 Optimization Strategies

**Database Indexing:**
```sql
-- Speed up "Find Available Tutors" query
CREATE INDEX idx_availability_search ON tutor_availability
  USING GIST (time_range); -- Range index for overlapping times

CREATE INDEX idx_active_sessions ON sessions (status)
  WHERE status = 'active'; -- Partial index for billing query

CREATE INDEX idx_wallet_balance ON wallets (user_id, balance)
  WHERE balance < 50; -- Find low-balance users quickly
```

**Connection Pooling:**
```typescript
// Supabase client configuration
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  db: {
    schema: 'public',
  },
  global: {
    headers: { 'x-connection-pool': 'true' }
  },
  realtime: {
    params: {
      eventsPerSecond: 10 // Rate limit to prevent overload
    }
  }
})
```

**CDN Strategy:**
```typescript
// next.config.js
module.exports = {
  images: {
    loader: 'cloudinary', // Or Cloudflare Images
    domains: ['res.cloudinary.com'],
  },
  // Static assets served from edge
  assetPrefix: process.env.NODE_ENV === 'production'
    ? 'https://cdn.swahiliconnect.com'
    : undefined
}
```

### 7.2 Caching Architecture

**Redis Alternative (Supabase doesn't include Redis):**
```typescript
// Use Vercel KV (Redis-compatible) for session caching
import { kv } from '@vercel/kv'

// Cache tutor availability (expires every 5 minutes)
async function getAvailableTutors(filters) {
  const cacheKey = `tutors:available:${JSON.stringify(filters)}`

  let tutors = await kv.get(cacheKey)

  if (!tutors) {
    tutors = await supabase
      .from('profiles')
      .select('*, availability:tutor_availability(*)')
      .eq('role', 'tutor')
      // ...complex query

    await kv.setex(cacheKey, 300, tutors) // Cache for 5 minutes
  }

  return tutors
}
```

### 7.3 Load Testing Targets

**Expected Capacity:**
- 50 concurrent video sessions
- 500 active users (browsing/searching)
- 100 wallet transactions per minute

**Test Script (k6):**
```javascript
import { check } from 'k6'
import http from 'k6/http'

export let options = {
  stages: [
    { duration: '2m', target: 50 },  // Ramp up to 50 sessions
    { duration: '5m', target: 50 },  // Stay at 50 for 5 min
    { duration: '2m', target: 0 },   // Ramp down
  ],
}

export default function() {
  // Simulate billing heartbeat
  let res = http.post('https://swahiliconnect.com/api/billing-heartbeat')
  check(res, {
    'billing completed in <2s': (r) => r.timings.duration < 2000,
  })
}
```

---

## 8. Development Milestones

### Phase 1: Foundation (Weeks 1-4)

**Sprint 1-2: Authentication & User Management**
- [ ] Supabase auth setup (email, Google, Apple)
- [ ] Profile creation flow
- [ ] Tutor onboarding (ID upload, video intro)
- [ ] Admin approval interface

**Sprint 3-4: Wallet System**
- [ ] Wallet table schema
- [ ] Stripe integration (test mode)
- [ ] Top-up flow (non-blocking modal)
- [ ] Transaction ledger

### Phase 2: Core Platform (Weeks 5-8)

**Sprint 5: Search & Booking**
- [ ] Tutor discovery page
- [ ] Filter by price, accent, availability
- [ ] Booking creation

**Sprint 6-7: Video Classroom**
- [ ] Daily.co integration
- [ ] Whiteboard (canvas API or Excalidraw)
- [ ] Chat with file attachments
- [ ] Noun class sidebar

**Sprint 8: Metered Billing**
- [ ] Edge Function heartbeat
- [ ] Real-time wallet deduction
- [ ] Zero-balance protocol
- [ ] State drift prevention

### Phase 3: Finalization (Weeks 9-10)

**Sprint 9: Payments & Payouts**
- [ ] Paystack integration
- [ ] Automated payout scheduling
- [ ] Admin payout approval

**Sprint 10: Testing & Launch**
- [ ] Load testing (50 concurrent sessions)
- [ ] Security audit
- [ ] Beta launch (10 tutors, 50 students)

---

## 9. Key UI Components Required

### 9.1 Video Room Components

1. **`<VideoGrid />`** - Daily.co participant tiles
2. **`<Whiteboard />`** - Canvas-based drawing tool
3. **`<ChatPanel />`** - Real-time messaging
4. **`<NounClassSidebar />`** - Grammar reference
5. **`<NetworkIndicator />`** - Connection health
6. **`<WalletBalanceWidget />`** - Live balance display
7. **`<TopUpModal />`** - In-call payment

### 9.2 Dashboard Components

8. **`<TutorCard />`** - Search results display
9. **`<AvailabilityCalendar />`** - Tutor schedule management
10. **`<EarningsDashboard />`** - Tutor revenue analytics

### 9.3 Admin Components

11. **`<LiveSessionsTable />`** - God mode monitoring
12. **`<DisputeTimeline />`** - Session event visualization
13. **`<RefundInterface />`** - Financial override tool

---

## 10. Conclusion & Next Steps

SwahiliConnect represents a sophisticated intersection of EdTech, FinTech, and real-time video infrastructure tailored for emerging markets. The metered billing model requires careful architectural planning to ensure:

1. **Financial Integrity:** Double-entry ledger, immutable transactions
2. **Real-Time Accuracy:** WebSocket synchronization, state drift prevention
3. **Regulatory Compliance:** GDPR, PCI-DSS (via Stripe), data encryption
4. **User Experience:** Seamless top-ups, graceful disconnections, mobile optimization

**Immediate Actions:**
1. Provision Supabase project (select Nairobi region)
2. Set up Next.js repository with TypeScript strict mode
3. Create Daily.co developer account
4. Register Stripe account (enable test mode)
5. Design Figma mockups based on "Modern Savanna" design system

---

**Document Status:** Ready for Implementation
**Review Cycle:** Weekly architecture reviews during development
**Version Control:** This TDD lives in `/docs` and is updated as requirements evolve
