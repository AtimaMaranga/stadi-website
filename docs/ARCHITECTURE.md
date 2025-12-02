# System Architecture & Data Flow
## SwahiliConnect Platform

---

## 1. High-Level Architecture Diagram (Text)

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT TIER (Next.js 14)                     │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │   Student    │  │    Tutor     │  │    Admin     │              │
│  │  Dashboard   │  │  Dashboard   │  │  Dashboard   │              │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘              │
│         │                  │                  │                       │
│         └──────────────────┴──────────────────┘                      │
│                            │                                          │
│                 ┌──────────▼─────────────┐                          │
│                 │  Zustand State Store   │                          │
│                 │  (Wallet, Session)     │                          │
│                 └──────────┬─────────────┘                          │
│                            │                                          │
└────────────────────────────┼──────────────────────────────────────┘
                             │
                             │ HTTPS / WSS
                             │
┌────────────────────────────▼──────────────────────────────────────┐
│                      APPLICATION TIER                              │
├────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │             Supabase Backend (Managed)                   │     │
│  ├─────────────────────────────────────────────────────────┤     │
│  │                                                           │     │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │     │
│  │  │ PostgreSQL   │  │  Realtime    │  │    Auth      │  │     │
│  │  │   Database   │◄─┤  WebSocket   │  │   (JWT)      │  │     │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  │     │
│  │                                                           │     │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │     │
│  │  │    Edge      │  │   Storage    │  │  Row-Level   │  │     │
│  │  │  Functions   │  │   (S3-like)  │  │   Security   │  │     │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  │     │
│  └─────────────────────────────────────────────────────────┘     │
│                                                                     │
└────────────────────────────┬────────────────────────────────────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
          ▼                  ▼                  ▼
┌──────────────────┐  ┌──────────────┐  ┌──────────────┐
│   Daily.co API   │  │  Stripe API  │  │  Paystack    │
│   (Video/WebRTC) │  │  (Payments)  │  │  (Payouts)   │
└──────────────────┘  └──────────────┘  └──────────────┘
```

---

## 2. Request Flow Examples

### 2.1 Student Top-Up Wallet Flow

```
┌─────────┐                 ┌─────────┐                 ┌─────────┐
│ Student │                 │ Next.js │                 │ Stripe  │
│ Browser │                 │  API    │                 │   API   │
└────┬────┘                 └────┬────┘                 └────┬────┘
     │                           │                           │
     │ 1. Click "Add $50"        │                           │
     ├──────────────────────────►│                           │
     │                           │                           │
     │                           │ 2. Create Payment Intent  │
     │                           ├──────────────────────────►│
     │                           │                           │
     │                           │ 3. Return client_secret   │
     │                           │◄──────────────────────────┤
     │                           │                           │
     │ 4. Render Stripe Elements │                           │
     │◄──────────────────────────┤                           │
     │                           │                           │
     │ 5. Enter card details     │                           │
     │ 6. Submit payment         │                           │
     ├──────────────────────────────────────────────────────►│
     │                           │                           │
     │                           │ 7. Webhook: payment_intent│
     │                           │    .succeeded             │
     │                           │◄──────────────────────────┤
     │                           │                           │
     │                           │ 8. Call Supabase Function │
     ┌─────────┐                │    add_wallet_balance()   │
     │Supabase │◄───────────────┤                           │
     │  Edge   │                │                           │
     │Function │                │                           │
     └────┬────┘                │                           │
          │                     │                           │
          │ 9. INSERT INTO transactions_ledger             │
          │ 10. UPDATE wallets SET balance += $50          │
          │                     │                           │
     ┌────▼────┐                │                           │
     │PostgreSQL│                │                           │
     │ Database│                │                           │
     └────┬────┘                │                           │
          │                     │                           │
          │ 11. Trigger: Broadcast via Realtime            │
          │                     │                           │
          │                     │ 12. WebSocket push        │
          │                     │    {balance: 150}         │
     ┌────▼────┐                │                           │
     │  Client │◄───────────────┤                           │
     │ Zustand │                │                           │
     │  Store  │                │                           │
     └────┬────┘                │                           │
          │                     │                           │
     ┌────▼────┐                │                           │
     │   UI    │  "Balance: $150" displayed instantly      │
     │ Updates │                │                           │
     └─────────┘                │                           │
```

**Key Decisions:**
- **Webhook Handler:** Stripe webhook → Supabase Edge Function (not Next.js API route)
  - Why? Edge Functions are geographically distributed (faster in Africa)
- **Optimistic UI:** Client shows "Processing..." immediately, WebSocket confirms
- **Idempotency:** Stripe `idempotency_key` prevents double-charging on retry

---

### 2.2 Real-Time Session Billing Flow

```
TIME: 14:00:00 - Session Starts
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

┌──────────────────┐
│ Daily.co Webhook │  "participant.joined"
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Supabase Edge    │  UPDATE sessions SET status='active'
│ Function:        │  UPDATE sessions SET actual_start_time=NOW()
│ /daily-webhook   │  UPDATE sessions SET last_billed_at=NOW()
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ PostgreSQL       │  sessions.status = 'active'
└──────────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TIME: 14:01:00 - First Billing Cycle (60 seconds later)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

┌──────────────────┐
│ pg_cron Job      │  Triggers every 60 seconds
│ (Supabase)       │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Edge Function:   │  SELECT * FROM sessions
│ billing-heartbeat│  WHERE status='active'
└────────┬─────────┘  AND last_billed_at < NOW() - INTERVAL '60s'
         │
         │ Found: session-abc123
         │
         ▼
┌────────────────────────────────────────────────────────┐
│ Billing Logic (ATOMIC TRANSACTION)                     │
├────────────────────────────────────────────────────────┤
│                                                         │
│ 1. Calculate charge:                                   │
│    price_per_minute = $2.00                            │
│    elapsed_minutes = 1                                 │
│    charge_amount = $2.00                               │
│                                                         │
│ 2. Check student wallet:                               │
│    SELECT balance FROM wallets WHERE user_id=student   │
│    balance = $50.00 ✓ (sufficient)                     │
│                                                         │
│ 3. Deduct from wallet:                                 │
│    UPDATE wallets                                      │
│    SET balance = balance - $2.00                       │
│    WHERE user_id = student_id                          │
│                                                         │
│ 4. Write to ledger:                                    │
│    INSERT INTO transactions_ledger (                   │
│      type='BILLING_DEDUCTION',                         │
│      from_user_id=student,                             │
│      amount=$2.00,                                     │
│      session_id=session-abc123                         │
│    )                                                   │
│                                                         │
│ 5. Add to escrow:                                      │
│    INSERT INTO escrow_ledger (                         │
│      session_id=session-abc123,                        │
│      amount=$2.00,                                     │
│      held_until=NOW() + INTERVAL '24 hours'            │
│    )                                                   │
│                                                         │
│ 6. Update session:                                     │
│    UPDATE sessions                                     │
│    SET last_billed_at=NOW(),                           │
│        total_charged=total_charged + $2.00             │
│    WHERE id=session-abc123                             │
│                                                         │
│ 7. Create billing cycle hash:                          │
│    INSERT INTO billing_cycles (                        │
│      session_id, cycle_number=1,                       │
│      amount_charged=$2.00,                             │
│      previous_hash=NULL,                               │
│      current_hash=md5('1|2.00|')                       │
│    )                                                   │
│                                                         │
└────────────────────────────────────────────────────────┘
         │
         ▼
┌──────────────────┐
│ PostgreSQL       │  COMMIT TRANSACTION
│ Trigger:         │  ON wallets UPDATE → Broadcast Realtime
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Supabase         │  WebSocket message to client:
│ Realtime         │  {
└────────┬─────────┘    table: 'wallets',
         │              user_id: 'student-123',
         ▼              new: { balance: 48.00 }
┌──────────────────┐  }
│ Student Browser  │
│ Zustand Store    │  walletStore.setBalance(48.00)
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ UI Component     │  "Balance: $48.00" (updated in real-time)
│ <WalletWidget /> │
└──────────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TIME: 14:02:00 - Second Billing Cycle
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[Repeat above process]
- Charge $2.00
- New balance: $46.00
- billing_cycles.cycle_number = 2
- current_hash = md5('2|2.00|<previous_hash>')

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TIME: 14:25:00 - Balance Critical (Balance < 5 minutes)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Current balance: $8.00
price_per_minute: $2.00
Remaining time: 4 minutes

┌──────────────────┐
│ Billing Function │  Detects: balance < (price * 5)
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ INSERT session_  │  event_type='WARNING'
│ events           │  metadata={ warning_type: 'LOW_BALANCE' }
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Realtime Push    │  {event: 'LOW_BALANCE', remaining_time: 4}
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Student UI       │  🟡 "Low Balance! 4 minutes remaining."
│                  │  [Top Up Now] button appears
└──────────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TIME: 14:29:00 - Balance Depleted
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Current balance: $0.00

┌──────────────────┐
│ Billing Function │  Detects: balance = 0
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ UPDATE sessions  │  SET status='ending'
│                  │  SET metadata.grace_period_start=NOW()
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Realtime Push    │  {event: 'ZERO_BALANCE'}
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Student UI       │  🔴 "Session ending in 60 seconds..."
│                  │  Countdown: 59...58...57
│                  │  [Add Funds] (modal opens)
└──────────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TIME: 14:30:00 - Grace Period Expired
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

┌──────────────────┐
│ Edge Function    │  SELECT * FROM sessions
│ check-grace-     │  WHERE status='ending'
│ periods          │  AND metadata.grace_period_start
└────────┬─────────┘      < NOW() - INTERVAL '60s'
         │
         ▼
┌──────────────────┐
│ UPDATE sessions  │  SET status='completed'
│                  │  SET end_time=NOW()
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Call Daily.co    │  DELETE room (destroys video)
│ API              │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Client receives  │  Video disconnects
│ 'session.ended'  │  Redirect to /session-summary
└──────────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
POST-SESSION: Escrow Release (24 hours later)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

┌──────────────────┐
│ pg_cron Job      │  Triggers hourly
│ release-escrow   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ SELECT * FROM    │  WHERE status='holding'
│ escrow_ledger    │  AND held_until < NOW()
└────────┬─────────┘
         │
         │ Found: session-abc123, amount=$58.00
         │
         ▼
┌────────────────────────────────────────────────────────┐
│ Release Escrow (ATOMIC TRANSACTION)                    │
├────────────────────────────────────────────────────────┤
│                                                         │
│ 1. Calculate split:                                    │
│    total_amount = $58.00                               │
│    platform_commission = 15%                           │
│    platform_cut = $8.70                                │
│    tutor_amount = $49.30                               │
│                                                         │
│ 2. Pay tutor:                                          │
│    UPDATE wallets                                      │
│    SET balance = balance + $49.30,                     │
│        total_earned = total_earned + $49.30            │
│    WHERE user_id = tutor_id                            │
│                                                         │
│ 3. Record transactions:                                │
│    INSERT INTO transactions_ledger                     │
│      (type='TUTOR_EARNING', to_user_id=tutor,          │
│       amount=$49.30)                                   │
│                                                         │
│    INSERT INTO transactions_ledger                     │
│      (type='PLATFORM_COMMISSION', amount=$8.70)        │
│                                                         │
│ 4. Update escrow:                                      │
│    UPDATE escrow_ledger                                │
│    SET status='released',                              │
│        released_at=NOW(),                              │
│        released_to_user_id=tutor_id                    │
│                                                         │
└────────────────────────────────────────────────────────┘
```

---

## 3. State Management Architecture

### 3.1 Zustand Stores

```typescript
// stores/walletStore.ts
interface WalletState {
  balance: number
  isLowBalance: boolean
  isPending: boolean
  lastSyncTimestamp: number
  pricePerMinute: number

  // Actions
  subscribeToWallet: (userId: string) => void
  topUp: (amount: number) => Promise<void>
}

// stores/sessionStore.ts
interface SessionState {
  currentSessionId: string | null
  status: SessionStatus
  startTime: Date | null
  totalCharged: number
  participants: Participant[]

  // Actions
  startSession: (tutorId: string) => Promise<void>
  endSession: () => Promise<void>
}

// stores/videoStore.ts
interface VideoState {
  callObject: DailyCall | null
  isCameraOn: boolean
  isMicOn: boolean
  networkQuality: 'good' | 'medium' | 'poor'

  // Actions
  initializeVideo: (roomUrl: string) => void
  toggleCamera: () => void
  toggleMic: () => void
}
```

### 3.2 Data Synchronization Strategy

```
┌──────────────────────────────────────────────────────────┐
│ Server as Source of Truth                                │
├──────────────────────────────────────────────────────────┤
│                                                           │
│  PostgreSQL                                              │
│      ↓                                                    │
│  Supabase Realtime (WebSocket)                          │
│      ↓                                                    │
│  Zustand Store (Client)                                  │
│      ↓                                                    │
│  React Components (UI)                                   │
│                                                           │
└──────────────────────────────────────────────────────────┘

Write Path (User Action):
  UI → Server Action (Next.js) → Database → Realtime Broadcast

Read Path (Initial Load):
  UI → useQuery (React Query) → Supabase RPC → Database

Live Updates:
  Database Change → Trigger → Realtime → Zustand → UI Re-render
```

---

## 4. Security Architecture

### 4.1 Authentication Flow

```
┌──────────────┐
│ User visits  │
│ /login       │
└──────┬───────┘
       │
       ▼
┌──────────────────────────────────────────────────────┐
│ Supabase Auth                                         │
├──────────────────────────────────────────────────────┤
│                                                       │
│  Options:                                            │
│  1. Email/Password → createUserWithEmailAndPassword  │
│  2. Google OAuth → signInWithOAuth({ provider })     │
│  3. Apple OAuth → signInWithOAuth({ provider })      │
│                                                       │
└────────────────────┬──────────────────────────────────┘
                     │
                     ▼
              ┌──────────────┐
              │ Returns JWT  │
              │ (access_token│
              │ + refresh)   │
              └──────┬───────┘
                     │
                     ▼
┌────────────────────────────────────────────────────────┐
│ Middleware (Next.js)                                   │
├────────────────────────────────────────────────────────┤
│                                                         │
│  export async function middleware(req) {               │
│    const token = req.cookies.get('sb-access-token')   │
│    const { data } = await supabase.auth.getUser(token)│
│                                                         │
│    if (!data.user && isProtectedRoute) {              │
│      return NextResponse.redirect('/login')           │
│    }                                                   │
│                                                         │
│    // Check role                                       │
│    if (req.url.includes('/admin') &&                  │
│        data.user.role !== 'admin') {                  │
│      return NextResponse.redirect('/dashboard')       │
│    }                                                   │
│  }                                                     │
│                                                         │
└────────────────────────────────────────────────────────┘
```

### 4.2 Row-Level Security (RLS) Flow

```
┌──────────────┐
│ Student      │  SELECT * FROM wallets WHERE user_id='student-123'
│ (user-123)   │
└──────┬───────┘
       │
       ▼
┌────────────────────────────────────────────────────────┐
│ PostgreSQL RLS Policy Evaluation                       │
├────────────────────────────────────────────────────────┤
│                                                         │
│  Policy: "Users see own wallet"                        │
│  ON wallets FOR SELECT                                 │
│  TO authenticated                                      │
│  USING (user_id = auth.uid())                          │
│                                                         │
│  Evaluation:                                           │
│  1. auth.uid() = 'user-123' (from JWT)                │
│  2. user_id in query = 'student-123'                   │
│  3. user-123 == student-123? → YES ✓                  │
│                                                         │
└────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────┐
│ Return rows  │  { balance: 48.00, ... }
└──────────────┘


Example: Attempt to access another user's wallet
┌──────────────┐
│ Student      │  SELECT * FROM wallets WHERE user_id='other-user-456'
│ (user-123)   │
└──────┬───────┘
       │
       ▼
┌────────────────────────────────────────────────────────┐
│ RLS Policy Evaluation                                  │
├────────────────────────────────────────────────────────┤
│                                                         │
│  USING (user_id = auth.uid())                          │
│                                                         │
│  Evaluation:                                           │
│  1. auth.uid() = 'user-123'                           │
│  2. user_id in query = 'other-user-456'                │
│  3. user-123 == other-user-456? → NO ✗                │
│                                                         │
└────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────┐
│ Return []    │  Empty result (not an error, just no rows)
└──────────────┘
```

---

## 5. Video Infrastructure Integration

### 5.1 Daily.co Room Lifecycle

```
┌─────────────────────────────────────────────────────────────┐
│ 1. SESSION CREATION (Student Books Tutor)                   │
└─────────────────────────────────────────────────────────────┘

Next.js Server Action → Call Daily.co API

POST https://api.daily.co/v1/rooms
{
  "name": "session-abc123",
  "privacy": "private",
  "properties": {
    "max_participants": 2,
    "enable_chat": true,
    "enable_screenshare": true,
    "enable_recording": "cloud",
    "exp": 1735689600, // Unix timestamp (session end time + 1 hour)
    "eject_at_room_exp": true
  }
}

Response:
{
  "url": "https://swahiliconnect.daily.co/session-abc123",
  "name": "session-abc123"
}

Store in database:
UPDATE sessions
SET room_url = 'https://swahiliconnect.daily.co/session-abc123'
WHERE id = 'session-abc123'

┌─────────────────────────────────────────────────────────────┐
│ 2. TOKEN GENERATION (User Joins Session)                    │
└─────────────────────────────────────────────────────────────┘

POST https://api.daily.co/v1/meeting-tokens
{
  "properties": {
    "room_name": "session-abc123",
    "user_name": "Student Jane",
    "is_owner": false,
    "enable_recording": false, // Only tutor can record
    "exp": Math.floor(Date.now() / 1000) + 300 // 5 min expiry
  }
}

Response:
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}

Send to client:
const roomUrl = `${session.room_url}?t=${token}`

┌─────────────────────────────────────────────────────────────┐
│ 3. CLIENT JOINS VIDEO (Browser)                             │
└─────────────────────────────────────────────────────────────┘

import DailyIframe from '@daily-co/daily-js'

const callObject = DailyIframe.createFrame({
  url: roomUrl,
  showLeaveButton: false, // Custom UI
  iframeStyle: {
    width: '100%',
    height: '100%',
    border: '0'
  }
})

await callObject.join()

// Listen for events
callObject.on('participant-joined', (event) => {
  console.log('Participant joined:', event.participant.user_name)

  // Update database
  await supabase.rpc('update_session_heartbeat', {
    session_id: sessionId,
    user_id: userId
  })
})

┌─────────────────────────────────────────────────────────────┐
│ 4. WEBHOOK NOTIFICATIONS (Daily.co → Server)                │
└─────────────────────────────────────────────────────────────┘

Daily.co sends webhooks to:
POST /api/webhooks/daily

Example: Participant joined
{
  "type": "participant.joined",
  "room": "session-abc123",
  "participant": {
    "user_id": "student-123",
    "user_name": "Student Jane"
  },
  "timestamp": 1735689600
}

Handler:
- Check if both participants present → SET status='active'
- Log to session_events table
- Start billing heartbeat

Example: Recording ready
{
  "type": "recording.ready",
  "room": "session-abc123",
  "recording": {
    "download_url": "https://cdn.daily.co/recordings/abc123.mp4"
  }
}

Handler:
- Download recording
- Upload to Supabase Storage
- Update sessions.recording_url

┌─────────────────────────────────────────────────────────────┐
│ 5. SESSION END (Clean Up)                                   │
└─────────────────────────────────────────────────────────────┘

DELETE https://api.daily.co/v1/rooms/session-abc123

- Room destroyed
- Participants ejected
- Recording processing begins (if enabled)
```

---

## 6. Payment Processing Flows

### 6.1 Stripe Integration (Inbound)

```
Student Top-Up: $50.00
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CLIENT SIDE:
┌──────────────────────────────────────────────────────────┐
│ 1. Student clicks "Add $50"                              │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 2. Next.js Server Action: createTopUpSession()           │
│    POST /api/actions/create-topup                        │
└────────────────────────┬─────────────────────────────────┘
                         │
SERVER SIDE:             │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 3. Call Stripe API                                       │
│                                                           │
│    stripe.checkout.sessions.create({                     │
│      mode: 'payment',                                    │
│      amount: 5000, // $50.00 in cents                    │
│      currency: 'usd',                                    │
│      customer_email: student.email,                      │
│      metadata: {                                         │
│        user_id: 'student-123',                           │
│        purpose: 'wallet_topup'                           │
│      },                                                  │
│      success_url: '/wallet?success=true',                │
│      cancel_url: '/wallet?cancelled=true'                │
│    })                                                    │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 4. Return session URL to client                          │
│    { url: 'https://checkout.stripe.com/pay/cs_...' }    │
└────────────────────────┬─────────────────────────────────┘
                         │
CLIENT SIDE:             │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 5. Redirect to Stripe Checkout                           │
│    window.location.href = url                            │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 6. Student enters card details on Stripe's secure page  │
│    (PCI-compliant, we never see card numbers)            │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 7. Stripe processes payment                              │
│    - Charges card                                        │
│    - Sends webhook                                       │
└────────────────────────┬─────────────────────────────────┘
                         │
WEBHOOK:                 │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 8. POST /api/webhooks/stripe                             │
│    {                                                     │
│      type: 'checkout.session.completed',                 │
│      data: {                                             │
│        metadata: { user_id: 'student-123' },             │
│        amount_total: 5000                                │
│      }                                                   │
│    }                                                     │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 9. Verify webhook signature (security)                   │
│    stripe.webhooks.constructEvent(body, sig, secret)     │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 10. Call Supabase Edge Function                          │
│     supabase.functions.invoke('wallet-topup', {          │
│       body: {                                            │
│         user_id: 'student-123',                          │
│         amount: 50.00,                                   │
│         stripe_payment_intent_id: 'pi_...'               │
│       }                                                  │
│     })                                                   │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 11. Database operations (ATOMIC)                         │
│     - UPDATE wallets SET balance += 50                   │
│     - INSERT INTO transactions_ledger                    │
│     - Realtime broadcast                                 │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 12. Student sees updated balance in real-time           │
│     (via WebSocket, no page refresh needed)              │
└──────────────────────────────────────────────────────────┘
```

### 6.2 Paystack Integration (Outbound to Tutors)

```
Tutor Withdrawal: KES 5,000 → M-Pesa
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

┌──────────────────────────────────────────────────────────┐
│ 1. Tutor clicks "Withdraw" in dashboard                  │
│    - Current balance: $100.00                            │
│    - Withdrawing: $100.00                                │
│    - M-Pesa number: +254712345678                        │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 2. Insert withdrawal request                             │
│    INSERT INTO withdrawal_requests (                     │
│      user_id, amount, method='mpesa',                    │
│      phone_number, status='pending'                      │
│    )                                                     │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 3. Admin approval (if amount > $500) OR automatic        │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 4. Supabase Edge Function: process-payout               │
│    (Runs every 6 hours via pg_cron)                      │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 5. Call Paystack Transfer API                            │
│                                                           │
│    POST https://api.paystack.co/transfer                 │
│    {                                                     │
│      "source": "balance",                                │
│      "amount": 500000, // KES 5,000 (100 * 50 rate)     │
│      "recipient": "RCP_xxx", // Pre-created recipient    │
│      "reason": "Tutoring earnings withdrawal",           │
│      "currency": "KES"                                   │
│    }                                                     │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 6. Paystack processes                                    │
│    - Deducts from our Paystack balance                   │
│    - Sends money to M-Pesa                               │
│    - Returns transfer ID                                 │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 7. Update database                                       │
│    - UPDATE withdrawal_requests SET status='completed'   │
│    - UPDATE wallets SET balance -= 100                   │
│    - INSERT INTO transactions_ledger (type='WITHDRAWAL') │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│ 8. Tutor receives M-Pesa SMS                             │
│    "You have received KES 5,000 from SwahiliConnect"     │
└──────────────────────────────────────────────────────────┘
```

---

## 7. Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│ PRODUCTION DEPLOYMENT                                        │
└─────────────────────────────────────────────────────────────┘

┌──────────────────┐
│ GitHub Repo      │
│ (Main Branch)    │
└────────┬─────────┘
         │
         │ git push origin main
         │
         ▼
┌──────────────────┐
│ Vercel           │  Automatically triggers build
│ (Next.js)        │
└────────┬─────────┘
         │
         │ Build Process:
         │ 1. npm install
         │ 2. npm run build
         │ 3. Deploy to Edge Network
         │
         ▼
┌──────────────────────────────────────────────────────────┐
│ Vercel Edge Network (CDN)                                 │
├──────────────────────────────────────────────────────────┤
│  Static Assets: JS bundles, CSS, images                  │
│  Cached at edge locations globally                       │
│  - San Francisco (student browsing from USA)             │
│  - Frankfurt (student from Europe)                       │
│  - Nairobi (tutor from Kenya) ← Primary region          │
└──────────────────────────────────────────────────────────┘
         │
         │ Dynamic requests
         │
         ▼
┌──────────────────────────────────────────────────────────┐
│ Supabase (Hosted in Nairobi Region)                      │
├──────────────────────────────────────────────────────────┤
│  - PostgreSQL (Primary database)                         │
│  - Realtime (WebSocket server)                           │
│  - Auth (JWT issuer)                                     │
│  - Storage (S3-compatible)                               │
│  - Edge Functions (Deno runtime)                         │
└──────────────────────────────────────────────────────────┘
         │
         │ Video traffic
         │
         ▼
┌──────────────────────────────────────────────────────────┐
│ Daily.co Global Infrastructure                           │
├──────────────────────────────────────────────────────────┤
│  WebRTC SFU servers in multiple regions                 │
│  - Automatically selects closest server                  │
│  - TURN servers for NAT traversal                        │
└──────────────────────────────────────────────────────────┘
```

---

## 8. Monitoring & Observability

```
┌─────────────────────────────────────────────────────────────┐
│ MONITORING STACK                                             │
└─────────────────────────────────────────────────────────────┘

┌──────────────────┐
│ Vercel Analytics │  Frontend performance
│                  │  - Core Web Vitals (LCP, FID, CLS)
│                  │  - Page load times
│                  │  - Error rates
└──────────────────┘

┌──────────────────┐
│ Sentry           │  Error tracking
│                  │  - JavaScript errors
│                  │  - API failures
│                  │  - Source maps for debugging
└──────────────────┘

┌──────────────────┐
│ Supabase Logs    │  Database queries
│                  │  - Slow queries (>1s)
│                  │  - RLS policy violations
│                  │  - Connection pool usage
└──────────────────┘

┌──────────────────┐
│ Daily.co         │  Video quality metrics
│ Analytics        │  - Packet loss
│                  │  - Bitrate
│                  │  - Join success rate
└──────────────────┘

CRITICAL ALERTS (PagerDuty):
- Wallet balance < 0 (billing failure)
- Active session count = 0 for >1 hour (system down)
- Stripe webhook failures
- Daily.co room creation failures
```

---

## 9. Scalability Considerations

### Current Architecture Limits
- **Database:** Supabase free tier = 500 MB, $25/mo = 8 GB
- **Concurrent Sessions:** 50 (Daily.co standard plan)
- **Realtime Connections:** 200 simultaneous (Supabase Pro plan)
- **API Rate Limits:** Stripe = 100 req/s, Paystack = 10 req/s

### Scaling Strategy (When reaching 1000+ users)

1. **Database:**
   - Upgrade to Supabase Pro ($25/mo → $599/mo for dedicated resources)
   - Implement read replicas for analytics queries
   - Archive old sessions to cold storage (AWS S3 Glacier)

2. **Video:**
   - Upgrade Daily.co to Enterprise (unlimited rooms)
   - Consider self-hosted Jitsi for cost reduction (requires DevOps)

3. **Caching:**
   - Add Redis (Upstash) for tutor availability caching
   - Implement CDN caching for profile images (Cloudinary)

4. **Load Balancing:**
   - Vercel automatically handles this
   - No manual configuration needed

---

**Document Complete**
This architecture is designed for rapid development while maintaining production-grade reliability and security standards.
