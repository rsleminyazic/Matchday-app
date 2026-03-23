-- ============================================
-- ADD comment_reply TO NOTIFICATION TYPES
-- ============================================
-- Run this in Supabase Dashboard → SQL Editor

ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check 
  CHECK (type IN ('post_like', 'post_comment', 'comment_like', 'follow', 'comment_reply'));
