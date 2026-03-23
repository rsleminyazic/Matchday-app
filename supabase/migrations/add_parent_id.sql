-- MatchDay: Add parent_id column to comments table
-- Enables threaded/nested replies in discussions
-- Run this in Supabase SQL Editor

ALTER TABLE public.comments
ADD COLUMN parent_id UUID REFERENCES public.comments(id) ON DELETE CASCADE;

-- Add index for efficient child comment lookups
CREATE INDEX idx_comments_parent_id ON public.comments(parent_id);
