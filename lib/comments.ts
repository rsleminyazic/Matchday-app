// MatchDay - Comments API
// Supabase CRUD for comments on match logs
// NOTE: comments table has no FK to profiles/logs, so we fetch & merge separately
// Comment likes are stored in a dedicated comment_likes table

import { supabase } from './supabase';
import { createNotification, deleteNotification } from './notifications';
import { checkAndAwardBadges } from './badges';

// ============================================
// HELPERS
// ============================================

/** Check if a string is a valid UUID (prevents queries with mock IDs like "mock_1") */
const isUuid = (str: string): boolean =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

// ============================================
// TYPES
// ============================================

export interface CommentLikeInfo {
    user_id: string;
}

export interface DbComment {
    id: string;
    user_id: string;
    log_id: string;
    content: string;
    parent_id: string | null;
    created_at: string;
    // Merged in manually (not from PostgREST join)
    profiles?: {
        id: string;
        username: string | null;
        full_name: string | null;
        avatar_url: string | null;
    };
    logs?: {
        id: string;
        home_team: string;
        away_team: string;
    };
    // Comment likes data
    comment_likes?: CommentLikeInfo[];
}

// ============================================
// FETCH COMMENTS FOR A LOG
// ============================================

/**
 * Fetch all comments for a specific match log.
 * Fetches profiles and comment likes separately and merges them.
 */
export const fetchComments = async (logId: string): Promise<DbComment[]> => {
    if (!isUuid(logId)) return []; // Skip for mock IDs
    try {
        // 1. Fetch comments
        const { data: comments, error } = await supabase
            .from('comments')
            .select('*')
            .eq('log_id', logId)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('[Comments] fetchComments error:', error);
            return [];
        }

        if (!comments || comments.length === 0) return [];

        // 2. Get unique user_ids and fetch their profiles
        const userIds = [...new Set(comments.map(c => c.user_id))];
        const { data: profiles } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .in('id', userIds);

        // 3. Build a lookup map
        const profileMap = new Map<string, DbComment['profiles']>();
        profiles?.forEach(p => profileMap.set(p.id, p));

        // 4. Fetch all likes for these comments
        const commentIds = comments.map(c => c.id);
        const commentLikesMap = new Map<string, CommentLikeInfo[]>();
        try {
            const { data: likes } = await supabase
                .from('comment_likes')
                .select('comment_id, user_id')
                .in('comment_id', commentIds);
            if (likes) {
                likes.forEach(row => {
                    const existing = commentLikesMap.get(row.comment_id) || [];
                    existing.push({ user_id: row.user_id });
                    commentLikesMap.set(row.comment_id, existing);
                });
            }
        } catch (e) {
            console.warn('[Comments] comment_likes fetch failed, defaulting to empty');
        }

        // 5. Merge profiles and likes into comments
        return comments.map(c => ({
            ...c,
            profiles: profileMap.get(c.user_id) || undefined,
            comment_likes: commentLikesMap.get(c.id) || [],
        }));
    } catch (error) {
        console.error('[Comments] fetchComments exception:', error);
        return [];
    }
};

// ============================================
// ADD COMMENT
// ============================================

/**
 * Add a new comment to a match log.
 * Returns the newly created comment with profile data merged.
 */
export const addComment = async (
    logId: string,
    content: string,
    parentId?: string | null
): Promise<DbComment | null> => {
    try {
        if (!isUuid(logId)) return null; // Skip for mock IDs

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            console.error('[Comments] No authenticated user');
            return null;
        }

        const insertData: any = {
            log_id: logId,
            content,
            user_id: user.id,
        };

        if (parentId) {
            insertData.parent_id = parentId;
        }

        // 1. Insert the comment
        const { data, error } = await supabase
            .from('comments')
            .insert(insertData)
            .select('*')
            .single();

        if (error) {
            console.error('[Comments] addComment error:', error);
            return null;
        }

        // 2. Fetch the user's profile separately
        const { data: profile } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .eq('id', user.id)
            .single();

        // 3. Fire-and-forget notification trigger
        if (parentId) {
            // It's a REPLY → notify the parent comment owner
            supabase
                .from('comments')
                .select('user_id')
                .eq('id', parentId)
                .single()
                .then(({ data: parentComment }) => {
                    if (parentComment?.user_id && parentComment.user_id !== user.id) {
                        createNotification(parentComment.user_id, user.id, 'comment_reply', logId, data.id);
                    }
                });
        } else {
            // It's a TOP-LEVEL comment → notify the log/post owner
            supabase
                .from('logs')
                .select('user_id')
                .eq('id', logId)
                .single()
                .then(({ data: logData }) => {
                    if (logData?.user_id && logData.user_id !== user.id) {
                        createNotification(logData.user_id, user.id, 'post_comment', logId, data.id);
                    }
                });
        }

        // Fire-and-forget: check for new badges
        checkAndAwardBadges(user.id);

        return {
            ...data,
            profiles: profile || undefined,
            comment_likes: [],
        };
    } catch (error) {
        console.error('[Comments] addComment exception:', error);
        return null;
    }
};

// ============================================
// TOGGLE COMMENT LIKE
// ============================================

/**
 * Toggle a like on a comment. Insert if shouldCreate, delete if not.
 */
export const toggleCommentLike = async (
    commentId: string,
    shouldCreate: boolean
): Promise<boolean> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            console.error('[Comments] No authenticated user for like toggle');
            return false;
        }

        if (shouldCreate) {
            const { error } = await supabase
                .from('comment_likes')
                .insert({ user_id: user.id, comment_id: commentId });
            if (error) {
                // Handle duplicate gracefully
                if (error.code === '23505') return true;
                console.error('[Comments] Comment like insert error:', error);
                return false;
            }

            // Fire-and-forget: notify comment owner
            supabase
                .from('comments')
                .select('user_id')
                .eq('id', commentId)
                .single()
                .then(({ data: commentData }) => {
                    if (commentData?.user_id && commentData.user_id !== user.id) {
                        createNotification(commentData.user_id, user.id, 'comment_like', null, commentId);
                    }
                });
        } else {
            const { error } = await supabase
                .from('comment_likes')
                .delete()
                .eq('user_id', user.id)
                .eq('comment_id', commentId);
            if (error) {
                console.error('[Comments] Comment like delete error:', error);
                return false;
            }

            // Fire-and-forget: remove ghost notification
            supabase
                .from('comments')
                .select('user_id')
                .eq('id', commentId)
                .single()
                .then(({ data: commentData }) => {
                    if (commentData?.user_id) {
                        deleteNotification(commentData.user_id, user.id, 'comment_like', null, commentId);
                    }
                });
        }
        return true;
    } catch (error) {
        console.error('[Comments] toggleCommentLike error:', error);
        return false;
    }
};

// ============================================
// FETCH USER'S COMMENT HISTORY
// ============================================

/**
 * Fetch all comments made by a specific user.
 * Fetches log data separately to show which match was commented on.
 */
export const fetchUserReplies = async (userId: string): Promise<DbComment[]> => {
    if (!isUuid(userId)) return []; // Skip for mock IDs
    try {
        // 1. Fetch user's comments
        const { data: comments, error } = await supabase
            .from('comments')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('[Comments] fetchUserReplies error:', error);
            return [];
        }

        if (!comments || comments.length === 0) return [];

        // 2. Get unique log_ids and fetch their log data
        const logIds = [...new Set(comments.map(c => c.log_id))];
        const { data: logs } = await supabase
            .from('logs')
            .select('id, home_team, away_team')
            .in('id', logIds);

        // 3. Build a lookup map
        const logMap = new Map<string, DbComment['logs']>();
        logs?.forEach(l => logMap.set(l.id, l));

        // 4. Merge log data into comments
        return comments.map(c => ({
            ...c,
            logs: logMap.get(c.log_id) || undefined,
        }));
    } catch (error) {
        console.error('[Comments] fetchUserReplies exception:', error);
        return [];
    }
};
