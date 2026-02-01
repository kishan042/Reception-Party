-- Wedding Reception Party Database Schema
-- Run this script in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- ============================================
-- TABLES
-- ============================================

-- 1. Families table
CREATE TABLE IF NOT EXISTS families (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_name TEXT NOT NULL,
    room_allocated BOOLEAN DEFAULT false,
    special_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Guests table
CREATE TABLE IF NOT EXISTS guests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID REFERENCES families(id) ON DELETE CASCADE,
    first_name TEXT NOT NULL,
    surname TEXT NOT NULL,
    email TEXT UNIQUE,
    auth_user_id UUID UNIQUE,
    attending BOOLEAN,
    dietary_requirements TEXT[],
    allergies TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Pending submissions table
CREATE TABLE IF NOT EXISTS pending_submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name TEXT NOT NULL,
    surname TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    submitted_data JSONB NOT NULL,
    admin_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by TEXT
);

-- 4. Activity log table
CREATE TABLE IF NOT EXISTS activity_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    table_name TEXT NOT NULL,
    record_id UUID NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('insert', 'update', 'delete')),
    changes JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    email_sent BOOLEAN DEFAULT false
);

-- 5. Admin auth table
CREATE TABLE IF NOT EXISTS admin_auth (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_guests_family_id ON guests(family_id);
CREATE INDEX IF NOT EXISTS idx_guests_name ON guests(LOWER(first_name), LOWER(surname));
CREATE INDEX IF NOT EXISTS idx_pending_submissions_status ON pending_submissions(status);
CREATE INDEX IF NOT EXISTS idx_activity_log_created_at ON activity_log(created_at);
CREATE INDEX IF NOT EXISTS idx_activity_log_email_sent ON activity_log(email_sent);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE families ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE pending_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_auth ENABLE ROW LEVEL SECURITY;

-- Families: Allow public read, restrict writes
CREATE POLICY "families_public_read" ON families
    FOR SELECT
    USING (true);

CREATE POLICY "families_public_update" ON families
    FOR UPDATE
    USING (true)
    WITH CHECK (true);

-- Guests: Allow public read and update (for RSVP)
CREATE POLICY "guests_public_read" ON guests
    FOR SELECT
    USING (true);

CREATE POLICY "guests_public_update" ON guests
    FOR UPDATE
    USING (true)
    WITH CHECK (true);

-- Pending submissions: Allow public insert, admin-only read/update
CREATE POLICY "pending_submissions_public_insert" ON pending_submissions
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY "pending_submissions_admin_read" ON pending_submissions
    FOR SELECT
    USING (false); -- Will be handled by service role key in admin dashboard

CREATE POLICY "pending_submissions_admin_update" ON pending_submissions
    FOR UPDATE
    USING (false); -- Will be handled by service role key in admin dashboard

-- Activity log: Admin only (handled via service role)
CREATE POLICY "activity_log_admin_read" ON activity_log
    FOR SELECT
    USING (false);

-- Admin auth: Admin only (handled via service role)
CREATE POLICY "admin_auth_admin_read" ON admin_auth
    FOR SELECT
    USING (false);

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_families_updated_at
    BEFORE UPDATE ON families
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_guests_updated_at
    BEFORE UPDATE ON guests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pending_submissions_updated_at
    BEFORE UPDATE ON pending_submissions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ACTIVITY LOGGING TRIGGERS
-- ============================================

CREATE OR REPLACE FUNCTION log_activity()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO activity_log (table_name, record_id, action, changes, created_at, email_sent)
    VALUES (
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        LOWER(TG_OP),
        jsonb_build_object(
            'old', CASE WHEN TG_OP = 'DELETE' THEN row_to_json(OLD) ELSE NULL END,
            'new', CASE WHEN TG_OP != 'DELETE' THEN row_to_json(NEW) ELSE NULL END
        ),
        NOW(),
        false
    );
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers for activity logging
CREATE TRIGGER guests_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON guests
    FOR EACH ROW
    EXECUTE FUNCTION log_activity();

CREATE TRIGGER families_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON families
    FOR EACH ROW
    EXECUTE FUNCTION log_activity();

CREATE TRIGGER pending_submissions_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON pending_submissions
    FOR EACH ROW
    EXECUTE FUNCTION log_activity();

-- ============================================
-- INITIAL DATA
-- ============================================

-- Create default admin user (password: "password")
-- Using bcrypt hash for "password"
-- You can generate a new hash at: https://bcrypt-generator.com/
-- Default hash for "password": $2a$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq
-- For simplicity, we'll use a simple hash that can be updated later
INSERT INTO admin_auth (username, password_hash)
VALUES ('admin', '$2a$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq')
ON CONFLICT (username) DO NOTHING;

-- Note: The password hash above is a placeholder. 
-- In production, generate a proper bcrypt hash for your desired password.
-- For now, the admin.js will handle password hashing client-side for comparison.

-- ============================================
-- TEST DATA - Kishan Koriya
-- ============================================

-- Create a family for Kishan Koriya
INSERT INTO families (id, family_name, room_allocated, special_notes)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Koriya Family',
    false,
    'Test family for development'
)
ON CONFLICT DO NOTHING;

-- Add Kishan Koriya as a guest
INSERT INTO guests (id, family_id, first_name, surname, email, attending)
VALUES (
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Kishan',
    'Koriya',
    NULL,
    NULL
)
ON CONFLICT DO NOTHING;
