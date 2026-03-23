// MatchDay - Notifications API
// Supabase CRUD for in-app notifications
// All functions are designed to be fire-and-forget safe (never throw)

import { supabase } from './supabase';

// ============================================
// TYPES
// ============================================

export type NotificationType = 'post_like' | 'post_comment' | 'comment_like' | 'follow' | 'comment_reply';

export interface DbNotification {
    id: string;
    recipient_id: string;
    sender_id: string;
    type: NotificationType;
    post_id: string | null;
    comment_id: string | null;
    is_read: boolean;
    created_at: string;
    // Joined sender profile
    sender?: {
        id: string;
        username: string | null;
        full_name: string | null;
        avatar_url: string | null;
    };
}

// ============================================
// CREATE NOTIFICATION
// ============================================

/**
 * Insert a notification row. Fire-and-forget — errors are logged but never thrown.
 * CRITICAL: Caller must ensure recipientId !== senderId before calling.
 */
export const createNotification = async (
    recipientId: string,
    senderId: string,
    type: NotificationType,
    postId?: string | null,
    commentId?: string | null
): Promise<void> => {
    try {
        // Safety guard: never notify yourself
        if (recipientId === senderId) return;

        const { error } = await supabase
            .from('notifications')
            .insert({
                recipient_id: recipientId,
                sender_id: senderId,
                type,
                post_id: postId || null,
                comment_id: commentId || null,
            });

        if (error) {
            console.warn('[Notifications] Insert error:', error.message);
        }
    } catch (error) {
        console.warn('[Notifications] createNotification exception:', error);
    }
};

// ============================================
// DELETE NOTIFICATION (Undo / Cleanup)
// ============================================

/**
 * Remove a notification when the user undoes an action (unlike, unfollow).
 * Matches by sender + recipient + type + optional post/comment ID.
 * Fire-and-forget.
 */
export const deleteNotification = async (
    recipientId: string,
    senderId: string,
    type: NotificationType,
    postId?: string | null,
    commentId?: string | null
): Promise<void> => {
    try {
        let query = supabase
            .from('notifications')
            .delete()
            .eq('sender_id', senderId)
            .eq('recipient_id', recipientId)
            .eq('type', type);

        if (postId) {
            query = query.eq('post_id', postId);
        }
        if (commentId) {
            query = query.eq('comment_id', commentId);
        }

        const { error } = await query;
        if (error) {
            console.warn('[Notifications] Delete error:', error.message);
        }
    } catch (error) {
        console.warn('[Notifications] deleteNotification exception:', error);
    }
};

// ============================================
// FETCH NOTIFICATIONS
// ============================================

/**
 * Fetch the user's notifications with sender profile data.
 * Returns newest first, limited to 50.
 */
export const fetchNotifications = async (userId: string): Promise<DbNotification[]> => {
    try {
        // Fetch notifications
        const { data: notifications, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('recipient_id', userId)
            .order('created_at', { ascending: false })
            .limit(50);

        if (error) {
            console.error('[Notifications] Fetch error:', error.message);
            return [];
        }

        if (!notifications || notifications.length === 0) return [];

        // Fetch sender profiles separately (no FK to profiles)
        const senderIds = [...new Set(notifications.map(n => n.sender_id))];
        const { data: profiles } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .in('id', senderIds);

        // Merge profiles into notifications
        const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

        return notifications.map(n => ({
            ...n,
            sender: profileMap.get(n.sender_id) || undefined,
        }));
    } catch (error) {
        console.error('[Notifications] fetchNotifications exception:', error);
        return [];
    }
};

// ============================================
// UNREAD COUNT
// ============================================

/**
 * Get count of unread notifications for a user.
 */
export const getUnreadCount = async (userId: string): Promise<number> => {
    try {
        const { count, error } = await supabase
            .from('notifications')
            .select('*', { count: 'exact', head: true })
            .eq('recipient_id', userId)
            .eq('is_read', false);

        if (error) {
            console.warn('[Notifications] Unread count error:', error.message);
            return 0;
        }

        return count || 0;
    } catch (error) {
        console.warn('[Notifications] getUnreadCount exception:', error);
        return 0;
    }
};

// ============================================
// MARK ALL AS READ
// ============================================

/**
 * Mark all unread notifications as read for a user.
 */
export const markAllAsRead = async (userId: string): Promise<void> => {
    try {
        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('recipient_id', userId)
            .eq('is_read', false);

        if (error) {
            console.warn('[Notifications] markAllAsRead error:', error.message);
        }
    } catch (error) {
        console.warn('[Notifications] markAllAsRead exception:', error);
    }
};
