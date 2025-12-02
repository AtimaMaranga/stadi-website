-- ============================================================================
-- SwahiliConnect Database Schema
-- PostgreSQL 14+ (Supabase)
-- Double-Entry Bookkeeping System with Row-Level Security
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- ============================================================================
-- ENUMS (Type Safety)
-- ============================================================================

CREATE TYPE user_role AS ENUM ('student', 'tutor', 'admin');

CREATE TYPE session_status AS ENUM (
  'scheduled',      -- Booking created, not started
  'tutor_ready',    -- Tutor joined, waiting for student
  'active',         -- Both parties present, billing active
  'paused',         -- Temporarily paused (bathroom break)
  'ending',         -- Grace period (student balance = 0)
  'completed',      -- Successfully ended
  'cancelled',      -- Cancelled by user or no-show
  'force_ended'     -- System terminated (error, overcharge prevention)
);

CREATE TYPE transaction_type AS ENUM (
  'WALLET_TOPUP',           -- Student adds funds
  'BILLING_DEDUCTION',      -- Per-minute charge during session
  'TUTOR_EARNING',          -- Funds released to tutor
  'PLATFORM_COMMISSION',    -- Platform cut (15%)
  'REFUND',                 -- Dispute resolved, money returned
  'ADMIN_REFUND',           -- Manual admin refund
  'NO_SHOW_PENALTY',        -- Student didn't show up
  'TUTOR_COMPENSATION',     -- Tutor paid for student no-show
  'WITHDRAWAL',             -- Tutor withdraws to M-Pesa
  'WITHDRAWAL_FEE'          -- Paystack/Flutterwave fee
);

CREATE TYPE tutor_verification_status AS ENUM (
  'pending',       -- Submitted, awaiting admin review
  'approved',      -- Can accept bookings
  'rejected',      -- Failed verification
  'suspended'      -- Temporarily disabled
);

CREATE TYPE accent_type AS ENUM (
  'kenyan',
  'tanzanian',
  'ugandan',
  'coastal',       -- Mombasa, Zanzibar
  'standard'       -- Kiswahili Sanifu
);

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- profiles (extends Supabase auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Basic Info
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  avatar_url TEXT,
  timezone TEXT DEFAULT 'Africa/Nairobi',
  locale TEXT DEFAULT 'en-US',

  -- Role & Status
  role user_role NOT NULL DEFAULT 'student',
  is_active BOOLEAN DEFAULT TRUE,
  email_verified BOOLEAN DEFAULT FALSE,

  -- Tutor-Specific Fields
  bio TEXT,
  accent accent_type,
  price_per_minute NUMERIC(10, 2), -- In USD
  video_intro_url TEXT, -- Supabase Storage URL
  years_experience INTEGER,
  verification_status tutor_verification_status DEFAULT 'pending',

  -- Verification Documents (Encrypted)
  id_document_encrypted BYTEA, -- pgp_sym_encrypt(doc_content, key)
  id_verified_at TIMESTAMPTZ,
  id_verified_by UUID REFERENCES profiles(id),

  -- Ratings
  average_rating NUMERIC(3, 2) DEFAULT 0.0, -- 0.00 to 5.00
  total_reviews INTEGER DEFAULT 0,
  total_sessions_completed INTEGER DEFAULT 0,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ,

  -- Metadata (flexible JSONB for future fields)
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Constraints
  CONSTRAINT price_positive CHECK (price_per_minute IS NULL OR price_per_minute > 0),
  CONSTRAINT rating_range CHECK (average_rating >= 0 AND average_rating <= 5)
);

-- Indexes
CREATE INDEX idx_profiles_role ON profiles(role) WHERE is_active = TRUE;
CREATE INDEX idx_tutors_available ON profiles(role, verification_status, is_active)
  WHERE role = 'tutor' AND verification_status = 'approved' AND is_active = TRUE;
CREATE INDEX idx_profiles_email ON profiles(email);

-- Trigger: Update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ----------------------------------------------------------------------------
-- wallets (1:1 with profiles)
-- ----------------------------------------------------------------------------
CREATE TABLE wallets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,

  -- Balance (in platform credits, 1 credit = 1 USD)
  balance NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,

  -- Lifetime Stats
  total_deposited NUMERIC(10, 2) DEFAULT 0.00,
  total_spent NUMERIC(10, 2) DEFAULT 0.00,
  total_earned NUMERIC(10, 2) DEFAULT 0.00, -- For tutors
  total_withdrawn NUMERIC(10, 2) DEFAULT 0.00, -- For tutors

  -- Security
  last_topup_at TIMESTAMPTZ,
  last_withdrawal_at TIMESTAMPTZ,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT balance_non_negative CHECK (balance >= 0)
);

CREATE INDEX idx_wallets_user ON wallets(user_id);
CREATE INDEX idx_low_balance ON wallets(user_id, balance) WHERE balance < 50;

CREATE TRIGGER wallets_updated_at
  BEFORE UPDATE ON wallets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ----------------------------------------------------------------------------
-- transactions_ledger (IMMUTABLE - Append-Only Double-Entry)
-- ----------------------------------------------------------------------------
CREATE TABLE transactions_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Transaction Details
  type transaction_type NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,

  -- Double-Entry (always one of these is NULL)
  from_user_id UUID REFERENCES profiles(id), -- Debit
  to_user_id UUID REFERENCES profiles(id),   -- Credit

  -- Context
  session_id UUID REFERENCES sessions(id),
  reference_transaction_id UUID REFERENCES transactions_ledger(id), -- For refunds

  -- External IDs (for reconciliation)
  stripe_payment_intent_id TEXT,
  paystack_transfer_id TEXT,

  -- Admin Actions
  created_by_admin_id UUID REFERENCES profiles(id),

  -- Timestamp (immutable)
  timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  -- Metadata (flexible)
  metadata JSONB DEFAULT '{}'::jsonb,

  CONSTRAINT amount_positive CHECK (amount > 0),
  CONSTRAINT has_from_or_to CHECK (
    (from_user_id IS NOT NULL AND to_user_id IS NULL) OR
    (from_user_id IS NULL AND to_user_id IS NOT NULL) OR
    (from_user_id IS NOT NULL AND to_user_id IS NOT NULL)
  )
);

-- Indexes for fast queries
CREATE INDEX idx_ledger_from_user ON transactions_ledger(from_user_id, timestamp DESC);
CREATE INDEX idx_ledger_to_user ON transactions_ledger(to_user_id, timestamp DESC);
CREATE INDEX idx_ledger_session ON transactions_ledger(session_id);
CREATE INDEX idx_ledger_type ON transactions_ledger(type, timestamp DESC);
CREATE INDEX idx_ledger_timestamp ON transactions_ledger(timestamp DESC);

-- Prevent modifications (append-only)
CREATE POLICY "Ledger is immutable"
  ON transactions_ledger
  FOR UPDATE
  TO authenticated
  USING (false);

CREATE POLICY "Ledger cannot be deleted"
  ON transactions_ledger
  FOR DELETE
  TO authenticated
  USING (false);

-- ----------------------------------------------------------------------------
-- sessions (The Core of the Platform)
-- ----------------------------------------------------------------------------
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Participants
  student_id UUID NOT NULL REFERENCES profiles(id),
  tutor_id UUID NOT NULL REFERENCES profiles(id),

  -- Pricing Snapshot (immutable at session creation)
  price_per_minute NUMERIC(10, 2) NOT NULL,

  -- Status & Timing
  status session_status DEFAULT 'scheduled',
  scheduled_start_time TIMESTAMPTZ, -- For future bookings
  actual_start_time TIMESTAMPTZ,    -- When first person joined
  end_time TIMESTAMPTZ,
  last_billed_at TIMESTAMPTZ,       -- For heartbeat tracking

  -- Financial
  total_charged NUMERIC(10, 2) DEFAULT 0.00,
  platform_commission_rate NUMERIC(3, 2) DEFAULT 0.15, -- 15%

  -- Video Infrastructure
  room_url TEXT UNIQUE,              -- Daily.co room name
  room_token_student TEXT,           -- JWT for student
  room_token_tutor TEXT,             -- JWT for tutor
  recording_url TEXT,                -- Post-session recording

  -- Connection Tracking
  student_last_heartbeat TIMESTAMPTZ,
  tutor_last_heartbeat TIMESTAMPTZ,

  -- Metadata
  chat_messages JSONB DEFAULT '[]'::jsonb, -- Stored chat history
  shared_resources JSONB DEFAULT '[]'::jsonb, -- Files shared in session
  whiteboard_snapshots JSONB DEFAULT '[]'::jsonb, -- Saved drawings

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Flexible metadata
  metadata JSONB DEFAULT '{}'::jsonb,

  CONSTRAINT price_positive CHECK (price_per_minute > 0),
  CONSTRAINT valid_participants CHECK (student_id != tutor_id),
  CONSTRAINT commission_range CHECK (platform_commission_rate >= 0 AND platform_commission_rate <= 1)
);

-- Indexes
CREATE INDEX idx_sessions_student ON sessions(student_id, created_at DESC);
CREATE INDEX idx_sessions_tutor ON sessions(tutor_id, created_at DESC);
CREATE INDEX idx_sessions_status ON sessions(status);
CREATE INDEX idx_active_sessions ON sessions(status, last_billed_at)
  WHERE status = 'active'; -- Critical for billing heartbeat
CREATE INDEX idx_scheduled_sessions ON sessions(scheduled_start_time)
  WHERE status = 'scheduled';

CREATE TRIGGER sessions_updated_at
  BEFORE UPDATE ON sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Prevent overcharging (max 3 hours)
CREATE OR REPLACE FUNCTION prevent_overcharge()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.actual_start_time IS NOT NULL AND
     EXTRACT(EPOCH FROM (NOW() - NEW.actual_start_time)) / 60 > 180 THEN
    NEW.status := 'force_ended';
    NEW.end_time := NOW();
    RAISE NOTICE 'Session % force-ended after 3 hours', NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sessions_prevent_overcharge
  BEFORE UPDATE ON sessions
  FOR EACH ROW
  EXECUTE FUNCTION prevent_overcharge();

-- ----------------------------------------------------------------------------
-- session_events (Immutable Audit Trail)
-- ----------------------------------------------------------------------------
CREATE TABLE session_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,

  -- Event Details
  event_type TEXT NOT NULL, -- 'JOIN', 'LEAVE', 'RECONNECT', 'MESSAGE', 'BILLING'
  user_id UUID REFERENCES profiles(id),

  -- Context
  timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  ip_address INET,
  user_agent TEXT,

  -- Metadata (event-specific data)
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Cannot modify or delete
  CONSTRAINT valid_event_type CHECK (event_type IN (
    'JOIN', 'LEAVE', 'RECONNECT', 'DISCONNECT',
    'MESSAGE', 'BILLING', 'TOPUP', 'WARNING',
    'RESOURCE_SHARE', 'WHITEBOARD_UPDATE'
  ))
);

CREATE INDEX idx_events_session ON session_events(session_id, timestamp);
CREATE INDEX idx_events_type ON session_events(event_type);

-- ----------------------------------------------------------------------------
-- reviews (1:1 with completed sessions)
-- ----------------------------------------------------------------------------
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL UNIQUE REFERENCES sessions(id) ON DELETE CASCADE,

  -- Reviewer (student or tutor)
  reviewer_id UUID NOT NULL REFERENCES profiles(id),
  reviewee_id UUID NOT NULL REFERENCES profiles(id),

  -- Rating & Feedback
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,

  -- Tags (multi-select)
  tags TEXT[] DEFAULT '{}', -- ['patient', 'clear-accent', 'good-materials']

  -- Visibility
  is_public BOOLEAN DEFAULT TRUE,
  is_flagged BOOLEAN DEFAULT FALSE,
  flagged_reason TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT reviewer_not_reviewee CHECK (reviewer_id != reviewee_id)
);

CREATE INDEX idx_reviews_reviewee ON reviews(reviewee_id, created_at DESC)
  WHERE is_public = TRUE;
CREATE INDEX idx_reviews_session ON reviews(session_id);

-- Update tutor's average rating on new review
CREATE OR REPLACE FUNCTION update_tutor_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles
  SET
    average_rating = (
      SELECT AVG(rating)::NUMERIC(3,2)
      FROM reviews
      WHERE reviewee_id = NEW.reviewee_id AND is_public = TRUE
    ),
    total_reviews = (
      SELECT COUNT(*)
      FROM reviews
      WHERE reviewee_id = NEW.reviewee_id AND is_public = TRUE
    )
  WHERE id = NEW.reviewee_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER reviews_update_rating
  AFTER INSERT ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_tutor_rating();

-- ----------------------------------------------------------------------------
-- tutor_availability (Recurring Schedule)
-- ----------------------------------------------------------------------------
CREATE TABLE tutor_availability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tutor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- Day of Week (0 = Sunday, 6 = Saturday)
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),

  -- Time Range (in tutor's local timezone)
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,

  -- Override for specific date
  specific_date DATE, -- NULL = recurring weekly, DATE = one-time override

  -- Status
  is_active BOOLEAN DEFAULT TRUE,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT valid_time_range CHECK (end_time > start_time)
);

CREATE INDEX idx_availability_tutor ON tutor_availability(tutor_id)
  WHERE is_active = TRUE;
CREATE INDEX idx_availability_dow ON tutor_availability(day_of_week, start_time);
CREATE INDEX idx_availability_date ON tutor_availability(specific_date)
  WHERE specific_date IS NOT NULL;

-- ----------------------------------------------------------------------------
-- escrow_ledger (Funds in Transit)
-- ----------------------------------------------------------------------------
CREATE TABLE escrow_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES sessions(id),

  -- Amount held in escrow
  amount NUMERIC(10, 2) NOT NULL,

  -- Status
  status TEXT DEFAULT 'holding', -- 'holding', 'released', 'refunded'

  -- Release Logic
  held_until TIMESTAMPTZ, -- Automatic release time (24 hours after session)
  released_at TIMESTAMPTZ,
  released_to_user_id UUID REFERENCES profiles(id),

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT amount_positive CHECK (amount > 0),
  CONSTRAINT valid_status CHECK (status IN ('holding', 'released', 'refunded'))
);

CREATE INDEX idx_escrow_session ON escrow_ledger(session_id);
CREATE INDEX idx_escrow_release ON escrow_ledger(held_until)
  WHERE status = 'holding';

-- ----------------------------------------------------------------------------
-- global_resources (Admin-Managed Learning Materials)
-- ----------------------------------------------------------------------------
CREATE TABLE global_resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Resource Details
  title TEXT NOT NULL,
  description TEXT,
  category TEXT, -- 'Grammar', 'Vocabulary', 'Culture', 'Pronunciation'

  -- File Storage (Supabase Storage)
  file_url TEXT NOT NULL,
  thumbnail_url TEXT,
  file_size_bytes INTEGER,
  mime_type TEXT,

  -- Accessibility
  is_global BOOLEAN DEFAULT TRUE, -- Available to all classrooms

  -- Admin Control
  uploaded_by UUID REFERENCES profiles(id),

  -- Stats
  download_count INTEGER DEFAULT 0,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_resources_category ON global_resources(category)
  WHERE is_global = TRUE;

-- ----------------------------------------------------------------------------
-- admin_actions (Audit Trail for Admin Operations)
-- ----------------------------------------------------------------------------
CREATE TABLE admin_actions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID NOT NULL REFERENCES profiles(id),

  -- Action Details
  action_type TEXT NOT NULL, -- 'REFUND', 'BAN_USER', 'APPROVE_TUTOR', etc.
  target_type TEXT, -- 'user', 'session', 'transaction'
  target_id UUID,

  -- Context
  reason TEXT,
  ip_address INET,
  user_agent TEXT,

  -- Result
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Timestamp (immutable)
  timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_admin_actions_admin ON admin_actions(admin_id, timestamp DESC);
CREATE INDEX idx_admin_actions_target ON admin_actions(target_type, target_id);

-- ----------------------------------------------------------------------------
-- billing_cycles (Blockchain-Style Verification)
-- ----------------------------------------------------------------------------
CREATE TABLE billing_cycles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES sessions(id),

  -- Cycle Info
  cycle_number INTEGER NOT NULL,
  amount_charged NUMERIC(10, 2) NOT NULL,

  -- Hash Chain (Tamper Detection)
  previous_hash TEXT,
  current_hash TEXT, -- md5(cycle_number || amount || previous_hash)

  -- Timestamp
  timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  UNIQUE(session_id, cycle_number)
);

CREATE INDEX idx_billing_cycles_session ON billing_cycles(session_id, cycle_number);

-- ============================================================================
-- DATABASE FUNCTIONS (Business Logic)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Wallet Operations (Atomic with Ledger)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION deduct_wallet_balance(
  p_user_id UUID,
  p_amount NUMERIC
) RETURNS VOID AS $$
BEGIN
  -- Deduct from wallet
  UPDATE wallets
  SET
    balance = balance - p_amount,
    total_spent = total_spent + p_amount,
    updated_at = NOW()
  WHERE user_id = p_user_id;

  -- Verify sufficient funds
  IF NOT FOUND OR (SELECT balance FROM wallets WHERE user_id = p_user_id) < 0 THEN
    RAISE EXCEPTION 'INSUFFICIENT_FUNDS';
  END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION add_wallet_balance(
  p_user_id UUID,
  p_amount NUMERIC
) RETURNS VOID AS $$
BEGIN
  UPDATE wallets
  SET
    balance = balance + p_amount,
    total_deposited = total_deposited + p_amount,
    last_topup_at = NOW(),
    updated_at = NOW()
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- Escrow Management
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION add_to_escrow(
  p_session_id UUID,
  p_amount NUMERIC
) RETURNS VOID AS $$
BEGIN
  INSERT INTO escrow_ledger (session_id, amount, held_until)
  VALUES (
    p_session_id,
    p_amount,
    NOW() + INTERVAL '24 hours' -- Release after 24 hours
  );
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION release_escrow(
  p_session_id UUID
) RETURNS VOID AS $$
DECLARE
  v_escrow escrow_ledger%ROWTYPE;
  v_session sessions%ROWTYPE;
  v_tutor_amount NUMERIC;
  v_platform_amount NUMERIC;
BEGIN
  -- Get escrow record
  SELECT * INTO v_escrow
  FROM escrow_ledger
  WHERE session_id = p_session_id AND status = 'holding'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN; -- No escrow to release
  END IF;

  -- Get session details
  SELECT * INTO v_session FROM sessions WHERE id = p_session_id;

  -- Calculate split
  v_platform_amount := v_escrow.amount * v_session.platform_commission_rate;
  v_tutor_amount := v_escrow.amount - v_platform_amount;

  -- Pay tutor
  UPDATE wallets
  SET
    balance = balance + v_tutor_amount,
    total_earned = total_earned + v_tutor_amount
  WHERE user_id = v_session.tutor_id;

  -- Record transactions
  INSERT INTO transactions_ledger (type, to_user_id, amount, session_id, metadata)
  VALUES (
    'TUTOR_EARNING',
    v_session.tutor_id,
    v_tutor_amount,
    p_session_id,
    jsonb_build_object('escrow_id', v_escrow.id)
  );

  INSERT INTO transactions_ledger (type, amount, session_id, metadata)
  VALUES (
    'PLATFORM_COMMISSION',
    v_platform_amount,
    p_session_id,
    jsonb_build_object('rate', v_session.platform_commission_rate)
  );

  -- Update escrow status
  UPDATE escrow_ledger
  SET
    status = 'released',
    released_at = NOW(),
    released_to_user_id = v_session.tutor_id
  WHERE id = v_escrow.id;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- No-Show Penalty
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION handle_no_show(p_session_id UUID)
RETURNS VOID AS $$
DECLARE
  v_session sessions%ROWTYPE;
  v_penalty_amount NUMERIC;
  v_compensation_amount NUMERIC;
BEGIN
  SELECT * INTO v_session FROM sessions WHERE id = p_session_id;

  -- Check if still in 'tutor_ready' state
  IF v_session.status != 'tutor_ready' THEN
    RETURN;
  END IF;

  -- Calculate amounts (15 min * price_per_minute)
  v_penalty_amount := v_session.price_per_minute * 15 * 0.25; -- 25% penalty
  v_compensation_amount := v_session.price_per_minute * 15 * 0.5; -- 50% to tutor

  -- Charge student
  BEGIN
    PERFORM deduct_wallet_balance(v_session.student_id, v_penalty_amount);

    -- Record penalty transaction
    INSERT INTO transactions_ledger (type, from_user_id, amount, session_id)
    VALUES ('NO_SHOW_PENALTY', v_session.student_id, v_penalty_amount, p_session_id);
  EXCEPTION WHEN OTHERS THEN
    -- Student has insufficient funds, just log it
    RAISE NOTICE 'Student % has insufficient funds for no-show penalty', v_session.student_id;
  END;

  -- Compensate tutor
  UPDATE wallets
  SET balance = balance + v_compensation_amount
  WHERE user_id = v_session.tutor_id;

  INSERT INTO transactions_ledger (type, to_user_id, amount, session_id)
  VALUES ('TUTOR_COMPENSATION', v_session.tutor_id, v_compensation_amount, p_session_id);

  -- Mark session as cancelled
  UPDATE sessions
  SET
    status = 'cancelled',
    end_time = NOW(),
    metadata = metadata || jsonb_build_object('cancellation_reason', 'student_no_show')
  WHERE id = p_session_id;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- Admin Refund (Creates Compensating Transaction)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION admin_issue_refund(
  p_admin_id UUID,
  p_original_transaction_id UUID,
  p_reason TEXT
) RETURNS UUID AS $$
DECLARE
  v_original transactions_ledger%ROWTYPE;
  v_refund_id UUID;
BEGIN
  -- Get original transaction
  SELECT * INTO v_original
  FROM transactions_ledger
  WHERE id = p_original_transaction_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'TRANSACTION_NOT_FOUND';
  END IF;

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
    v_original.from_user_id,
    v_original.amount,
    p_original_transaction_id,
    p_admin_id,
    jsonb_build_object('reason', p_reason)
  ) RETURNING id INTO v_refund_id;

  -- Add funds back to student wallet
  PERFORM add_wallet_balance(v_original.from_user_id, v_original.amount);

  -- Log admin action
  INSERT INTO admin_actions (admin_id, action_type, target_type, target_id, reason)
  VALUES (p_admin_id, 'REFUND', 'transaction', p_original_transaction_id, p_reason);

  RETURN v_refund_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE tutor_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE global_resources ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Profiles Policies
-- ----------------------------------------------------------------------------

-- Users can view their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Users can view public tutor profiles
CREATE POLICY "Public can view approved tutors"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    role = 'tutor' AND
    verification_status = 'approved' AND
    is_active = TRUE
  );

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Admins have full access
CREATE POLICY "Admins have full access to profiles"
  ON profiles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ----------------------------------------------------------------------------
-- Wallets Policies
-- ----------------------------------------------------------------------------

CREATE POLICY "Users see own wallet"
  ON wallets FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Only system can modify wallets"
  ON wallets FOR UPDATE
  TO authenticated
  USING (false) -- Only server-side functions can update
  WITH CHECK (false);

-- ----------------------------------------------------------------------------
-- Transactions Ledger Policies
-- ----------------------------------------------------------------------------

CREATE POLICY "Users see own transactions"
  ON transactions_ledger FOR SELECT
  TO authenticated
  USING (
    from_user_id = auth.uid() OR
    to_user_id = auth.uid()
  );

CREATE POLICY "Only system can insert transactions"
  ON transactions_ledger FOR INSERT
  TO authenticated
  WITH CHECK (false); -- Only server-side functions

-- ----------------------------------------------------------------------------
-- Sessions Policies
-- ----------------------------------------------------------------------------

CREATE POLICY "Users see own sessions"
  ON sessions FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid() OR
    tutor_id = auth.uid()
  );

CREATE POLICY "Users can create sessions"
  ON sessions FOR INSERT
  TO authenticated
  WITH CHECK (student_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Reviews Policies
-- ----------------------------------------------------------------------------

CREATE POLICY "Public reviews are visible"
  ON reviews FOR SELECT
  TO authenticated
  USING (is_public = TRUE);

CREATE POLICY "Users can create reviews for their sessions"
  ON reviews FOR INSERT
  TO authenticated
  WITH CHECK (reviewer_id = auth.uid());

-- ============================================================================
-- AUTOMATED JOBS (pg_cron)
-- ============================================================================

-- Release escrow automatically after 24 hours
SELECT cron.schedule(
  'release-escrow',
  '0 * * * *', -- Every hour
  $$
  SELECT release_escrow(session_id)
  FROM escrow_ledger
  WHERE status = 'holding' AND held_until < NOW();
  $$
);

-- Check for no-shows every 5 minutes
SELECT cron.schedule(
  'check-no-shows',
  '*/5 * * * *',
  $$
  SELECT handle_no_show(id)
  FROM sessions
  WHERE status = 'tutor_ready'
    AND actual_start_time < NOW() - INTERVAL '15 minutes';
  $$
);

-- Force-end sessions over 3 hours old
SELECT cron.schedule(
  'force-end-long-sessions',
  '*/10 * * * *',
  $$
  UPDATE sessions
  SET status = 'force_ended', end_time = NOW()
  WHERE status = 'active'
    AND actual_start_time < NOW() - INTERVAL '3 hours';
  $$
);

-- ============================================================================
-- INITIAL DATA
-- ============================================================================

-- Create system/platform user (for commission transactions)
INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-000000000000', 'system@swahiliconnect.com')
ON CONFLICT DO NOTHING;

INSERT INTO profiles (id, full_name, email, role) VALUES
  ('00000000-0000-0000-0000-000000000000', 'Platform System', 'system@swahiliconnect.com', 'admin')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- HELPER VIEWS
-- ============================================================================

-- Tutor Earnings Summary
CREATE VIEW tutor_earnings_summary AS
SELECT
  p.id AS tutor_id,
  p.full_name,
  COUNT(DISTINCT s.id) AS total_sessions,
  SUM(s.total_charged) AS total_revenue,
  SUM(s.total_charged * (1 - s.platform_commission_rate)) AS net_earnings,
  AVG(r.rating) AS average_rating
FROM profiles p
LEFT JOIN sessions s ON s.tutor_id = p.id AND s.status = 'completed'
LEFT JOIN reviews r ON r.reviewee_id = p.id AND r.is_public = TRUE
WHERE p.role = 'tutor'
GROUP BY p.id, p.full_name;

-- Active Sessions Dashboard
CREATE VIEW active_sessions_dashboard AS
SELECT
  s.id,
  s.status,
  student.full_name AS student_name,
  tutor.full_name AS tutor_name,
  s.actual_start_time,
  EXTRACT(EPOCH FROM (NOW() - s.actual_start_time)) / 60 AS duration_minutes,
  s.total_charged,
  s.room_url
FROM sessions s
JOIN profiles student ON s.student_id = student.id
JOIN profiles tutor ON s.tutor_id = tutor.id
WHERE s.status IN ('active', 'tutor_ready', 'ending');

-- ============================================================================
-- SCHEMA VERSION
-- ============================================================================

CREATE TABLE schema_version (
  version INTEGER PRIMARY KEY,
  description TEXT,
  applied_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO schema_version (version, description) VALUES
  (1, 'Initial schema for SwahiliConnect platform');

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
