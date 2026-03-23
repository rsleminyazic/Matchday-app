-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================
-- Stores in-app notifications for social interactions:
-- post_like, post_comment, comment_like, follow

CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  recipient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('post_like', 'post_comment', 'comment_like', 'follow')),
  post_id UUID,
  comment_id UUID,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- INDEXES
-- ============================================

-- Primary lookup: user's notifications sorted by newest
CREATE INDEX idx_notifications_recipient ON notifications(recipient_id, created_at DESC);

-- Fast unread count
CREATE INDEX idx_notifications_unread ON notifications(recipient_id, is_read) WHERE is_read = false;

-- For deleteNotification (cleanup on undo): find by sender + recipient + type + post/comment
CREATE INDEX idx_notifications_cleanup ON notifications(sender_id, recipient_id, type);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can only read their own notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  USING (auth.uid() = recipient_id);

-- Users can only update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  USING (auth.uid() = recipient_id);

-- Authenticated users can insert notifications (as sender)
CREATE POLICY "Authenticated users can insert notifications"
  ON notifications FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

-- Users can delete notifications they sent (for undo/cleanup)
CREATE POLICY "Users can delete sent notifications"
  ON notifications FOR DELETE
  USING (auth.uid() = sender_id);

-- ============================================
-- ENABLE REALTIME
-- ============================================
-- Required for the Supabase subscription in notificationStore.ts
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
