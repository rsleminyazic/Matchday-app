-- ============================================
-- MatchDay - Database Schema Updates
-- Run this in Supabase SQL Editor
-- Date: 2026-02-09
-- ============================================

-- ============================================
-- 1. UPDATE PROFILES TABLE
-- Add new columns for Edit Profile & Privacy
-- ============================================

-- Bio field for user description
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS bio TEXT;

-- Website/link field
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS website TEXT;

-- Privacy: Private Account toggle
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS is_private BOOLEAN DEFAULT FALSE;

-- Privacy: Show Activity Status toggle
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS show_activity_status BOOLEAN DEFAULT TRUE;

-- Privacy: Who can comment on posts
-- Values: 'everyone', 'following', 'followers', 'none'
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS allow_comments_from TEXT DEFAULT 'everyone';

-- Privacy: Who can mention/tag user
-- Values: 'everyone', 'following', 'none'
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS allow_mentions_from TEXT DEFAULT 'everyone';

-- Privacy: Sync contacts preference
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS sync_contacts BOOLEAN DEFAULT FALSE;

-- ============================================
-- 2. CREATE RELATIONSHIPS TABLE (Follow System)
-- Tracks who follows whom
-- ============================================

CREATE TABLE IF NOT EXISTS relationships (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    follower_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    following_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Prevent duplicate follows
    CONSTRAINT unique_follow UNIQUE (follower_id, following_id),
    
    -- Prevent self-follow
    CONSTRAINT no_self_follow CHECK (follower_id != following_id)
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_relationships_follower ON relationships(follower_id);
CREATE INDEX IF NOT EXISTS idx_relationships_following ON relationships(following_id);

-- ============================================
-- 3. CREATE BLOCKS TABLE (Privacy/Safety)
-- Tracks blocked users
-- ============================================

CREATE TABLE IF NOT EXISTS blocks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    blocker_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    blocked_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Prevent duplicate blocks
    CONSTRAINT unique_block UNIQUE (blocker_id, blocked_id),
    
    -- Prevent self-block
    CONSTRAINT no_self_block CHECK (blocker_id != blocked_id)
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_blocks_blocker ON blocks(blocker_id);
CREATE INDEX IF NOT EXISTS idx_blocks_blocked ON blocks(blocked_id);

-- ============================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on new tables
ALTER TABLE relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;

-- RELATIONSHIPS POLICIES
-- Users can view their own follows
CREATE POLICY "Users can view own relationships" ON relationships
    FOR SELECT USING (auth.uid() = follower_id OR auth.uid() = following_id);

-- Users can follow others
CREATE POLICY "Users can follow others" ON relationships
    FOR INSERT WITH CHECK (auth.uid() = follower_id);

-- Users can unfollow
CREATE POLICY "Users can unfollow" ON relationships
    FOR DELETE USING (auth.uid() = follower_id);

-- BLOCKS POLICIES
-- Users can view their own blocks
CREATE POLICY "Users can view own blocks" ON blocks
    FOR SELECT USING (auth.uid() = blocker_id);

-- Users can block others
CREATE POLICY "Users can block others" ON blocks
    FOR INSERT WITH CHECK (auth.uid() = blocker_id);

-- Users can unblock
CREATE POLICY "Users can unblock" ON blocks
    FOR DELETE USING (auth.uid() = blocker_id);

-- ============================================
-- 5. HELPER FUNCTIONS
-- ============================================

-- Function to get follower count
CREATE OR REPLACE FUNCTION get_follower_count(user_id UUID)
RETURNS INTEGER AS $$
    SELECT COUNT(*)::INTEGER 
    FROM relationships 
    WHERE following_id = user_id;
$$ LANGUAGE SQL STABLE;

-- Function to get following count
CREATE OR REPLACE FUNCTION get_following_count(user_id UUID)
RETURNS INTEGER AS $$
    SELECT COUNT(*)::INTEGER 
    FROM relationships 
    WHERE follower_id = user_id;
$$ LANGUAGE SQL STABLE;

-- Function to check if user A follows user B
CREATE OR REPLACE FUNCTION is_following(follower UUID, following UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS(
        SELECT 1 FROM relationships 
        WHERE follower_id = follower AND following_id = following
    );
$$ LANGUAGE SQL STABLE;

-- Function to check if user A blocked user B
CREATE OR REPLACE FUNCTION is_blocked(blocker UUID, blocked UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS(
        SELECT 1 FROM blocks 
        WHERE blocker_id = blocker AND blocked_id = blocked
    );
$$ LANGUAGE SQL STABLE;

-- ============================================
-- SUCCESS MESSAGE
-- ============================================
SELECT 'Schema update completed successfully!' AS status;
