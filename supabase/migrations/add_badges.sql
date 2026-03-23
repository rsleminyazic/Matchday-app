-- MatchDay - Badge System Migration
-- Adds badges column to profiles table
-- Run this in Supabase SQL Editor

-- 1. Add badges column
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS badges TEXT[] DEFAULT '{}';

-- 2. Create helper function for counting likes received
-- This counts all 'like' interactions on a user's logs
CREATE OR REPLACE FUNCTION count_likes_received(target_user_id UUID)
RETURNS TABLE(count BIGINT) AS $$
BEGIN
    RETURN QUERY
    SELECT COUNT(*)::BIGINT
    FROM interactions i
    JOIN logs l ON l.id = i.log_id
    WHERE l.user_id = target_user_id
    AND i.type = 'like';
END;
$$ LANGUAGE plpgsql STABLE;
