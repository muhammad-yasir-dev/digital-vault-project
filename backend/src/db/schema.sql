-- ══════════════════════════════════════
-- Digital Inheritance Vault — Schema
-- ══════════════════════════════════════

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ══════════════════════════════════════
-- USERS TABLE
-- Stores account info only — never stores encryption keys
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'active',
    -- status can be: active, inactive, deceased, suspended
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════
-- VAULT ITEMS TABLE
-- Stores ONLY encrypted blobs — server never sees plaintext
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS vault_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_type VARCHAR(50) NOT NULL,
    -- item_type can be: file, password, crypto_key, social_account, note
    item_name VARCHAR(255) NOT NULL,
    encrypted_blob TEXT NOT NULL,
    -- This is AES-256 ciphertext — server cannot decrypt it
    blob_storage_key VARCHAR(500),
    -- S3 key if the blob is stored externally (large files)
    metadata JSONB DEFAULT '{}',
    -- Non-sensitive metadata: file size, type, etc.
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════
-- NOMINEES TABLE
-- People who will receive access after death is confirmed
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS nominees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    relationship VARCHAR(100),
    -- e.g. spouse, child, lawyer, trusted friend
    verification_status VARCHAR(50) DEFAULT 'pending',
    -- pending, confirmed, rejected
    confirmed_at TIMESTAMP,
    confirmation_token VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════
-- KEY SHARES TABLE
-- Shamir Secret Sharing — each nominee holds one encrypted share
-- No single share can reconstruct the master key
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS key_shares (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nominee_id UUID NOT NULL REFERENCES nominees(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    encrypted_share TEXT NOT NULL,
    -- The share itself is encrypted with the nominee's email-derived key
    share_index INTEGER NOT NULL,
    -- Which share number this is (1, 2, 3...)
    submitted_at TIMESTAMP,
    -- When nominee submitted this share during unlock
    created_at TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════
-- ACTIVITY LOG TABLE
-- Tracks logins to power the inactivity timer
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS activity_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    last_check_in TIMESTAMP DEFAULT NOW(),
    inactivity_days INTEGER DEFAULT 0,
    trigger_status VARCHAR(50) DEFAULT 'watching',
    -- watching, warning_sent, trigger_active, unlocked, cancelled
    warning_sent_at TIMESTAMP,
    trigger_activated_at TIMESTAMP,
    unlock_completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════
-- UNLOCK REQUESTS TABLE
-- Tracks when nominees request vault unlock
-- Both conditions must be met: inactivity + 2 of 3 nominees confirm
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS unlock_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    requested_by UUID REFERENCES nominees(id),
    status VARCHAR(50) DEFAULT 'pending',
    -- pending, cooling_off, approved, rejected, cancelled
    confirmations_count INTEGER DEFAULT 0,
    confirmations_required INTEGER DEFAULT 2,
    cooling_off_ends_at TIMESTAMP,
    -- 7-day cooling off window before vault actually unlocks
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════
-- INDEXES — for fast lookups
-- ══════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_vault_items_user_id ON vault_items(user_id);
CREATE INDEX IF NOT EXISTS idx_nominees_user_id ON nominees(user_id);
CREATE INDEX IF NOT EXISTS idx_key_shares_nominee_id ON key_shares(nominee_id);
CREATE INDEX IF NOT EXISTS idx_key_shares_user_id ON key_shares(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_user_id ON activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_unlock_requests_user_id ON unlock_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ══════════════════════════════════════
-- AUTO-UPDATE updated_at TRIGGER
-- ══════════════════════════════════════
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_vault_items_updated_at
    BEFORE UPDATE ON vault_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_activity_log_updated_at
    BEFORE UPDATE ON activity_log
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_unlock_requests_updated_at
    BEFORE UPDATE ON unlock_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();


ALTER TABLE users
  ADD COLUMN IF NOT EXISTS required_threshold INTEGER DEFAULT 2,
  ADD COLUMN IF NOT EXISTS total_shares INTEGER DEFAULT 3,
  ADD COLUMN IF NOT EXISTS vault_finalized BOOLEAN DEFAULT FALSE;
  
  ALTER TABLE unlock_requests
  ADD COLUMN IF NOT EXISTS reconstructed_secret TEXT,
  ADD COLUMN IF NOT EXISTS secret_retrieved_at TIMESTAMP;

  ALTER TABLE key_shares ALTER COLUMN encrypted_share DROP NOT NULL;
ALTER TABLE nominees ADD COLUMN IF NOT EXISTS share_index INTEGER;
ALTER TABLE key_shares ADD CONSTRAINT unique_nominee_share UNIQUE (nominee_id);
  
-- ══════════════════════════════════════
-- DONE
-- ══════════════════════════════════════
-- To run this file:
-- psql -U postgres -d digital_vault -f schema.sql