-- ============================================
-- USER BLOCKS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS user_blocks (
    blocker_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    blocked_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (blocker_id, blocked_id)
);

-- Prevent self-blocking
ALTER TABLE user_blocks ADD CONSTRAINT no_self_block CHECK (blocker_id != blocked_id);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker ON user_blocks(blocker_id);

-- RLS
ALTER TABLE user_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own blocks"
    ON user_blocks FOR SELECT
    USING (auth.uid() = blocker_id);

CREATE POLICY "Users can block others"
    ON user_blocks FOR INSERT
    WITH CHECK (auth.uid() = blocker_id);

CREATE POLICY "Users can unblock others"
    ON user_blocks FOR DELETE
    USING (auth.uid() = blocker_id);

-- ============================================
-- HIDDEN POSTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS hidden_posts (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    post_id UUID NOT NULL REFERENCES logs(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id, post_id)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_hidden_posts_user ON hidden_posts(user_id);

-- RLS
ALTER TABLE hidden_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own hidden posts"
    ON hidden_posts FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can hide posts"
    ON hidden_posts FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unhide posts"
    ON hidden_posts FOR DELETE
    USING (auth.uid() = user_id);
