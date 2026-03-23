// MatchDay - Moderation API
// Block users, hide posts, fetch moderation data from Supabase

import { supabase } from './supabase';

// ============================================
// TYPES
// ============================================

export interface BlockedUserProfile {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
    blocked_at: string;
}

// ============================================
// BLOCK / UNBLOCK
// ============================================

/** Block a user. Returns true on success. */
export const blockUser = async (blockedId: string): Promise<boolean> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return false;

        const { error } = await supabase
            .from('user_blocks')
            .insert({ blocker_id: user.id, blocked_id: blockedId });

        if (error) {
            // Already blocked (duplicate) is fine
            if (error.code === '23505') return true;
            console.error('[Moderation] blockUser error:', error);
            return false;
        }
        return true;
    } catch (e) {
        console.error('[Moderation] blockUser exception:', e);
        return false;
    }
};

/** Unblock a user. Returns true on success. */
export const unblockUser = async (blockedId: string): Promise<boolean> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return false;

        const { error } = await supabase
            .from('user_blocks')
            .delete()
            .eq('blocker_id', user.id)
            .eq('blocked_id', blockedId);

        if (error) {
            console.error('[Moderation] unblockUser error:', error);
            return false;
        }
        return true;
    } catch (e) {
        console.error('[Moderation] unblockUser exception:', e);
        return false;
    }
};

// ============================================
// HIDE POST
// ============================================

/** Hide a post from the current user's feed. Returns true on success. */
export const hidePost = async (postId: string): Promise<boolean> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return false;

        const { error } = await supabase
            .from('hidden_posts')
            .insert({ user_id: user.id, post_id: postId });

        if (error) {
            if (error.code === '23505') return true; // Already hidden
            console.error('[Moderation] hidePost error:', error);
            return false;
        }
        return true;
    } catch (e) {
        console.error('[Moderation] hidePost exception:', e);
        return false;
    }
};

// ============================================
// FETCH MODERATION DATA
// ============================================

/** Fetch IDs of all users the current user has blocked. */
export const fetchBlockedIds = async (): Promise<string[]> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        const { data, error } = await supabase
            .from('user_blocks')
            .select('blocked_id')
            .eq('blocker_id', user.id);

        if (error) {
            console.error('[Moderation] fetchBlockedIds error:', error);
            return [];
        }
        return data?.map(r => r.blocked_id) || [];
    } catch (e) {
        console.error('[Moderation] fetchBlockedIds exception:', e);
        return [];
    }
};

/** Fetch IDs of all posts the current user has hidden. */
export const fetchHiddenPostIds = async (): Promise<string[]> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        const { data, error } = await supabase
            .from('hidden_posts')
            .select('post_id')
            .eq('user_id', user.id);

        if (error) {
            console.error('[Moderation] fetchHiddenPostIds error:', error);
            return [];
        }
        return data?.map(r => r.post_id) || [];
    } catch (e) {
        console.error('[Moderation] fetchHiddenPostIds exception:', e);
        return [];
    }
};

/** Fetch blocked user profiles (for the Blocked Users screen). */
export const fetchBlockedUsers = async (): Promise<BlockedUserProfile[]> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        // 1. Get block records
        const { data: blocks, error } = await supabase
            .from('user_blocks')
            .select('blocked_id, created_at')
            .eq('blocker_id', user.id)
            .order('created_at', { ascending: false });

        if (error || !blocks || blocks.length === 0) return [];

        // 2. Fetch profiles for blocked users
        const blockedIds = blocks.map(b => b.blocked_id);
        const { data: profiles } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .in('id', blockedIds);

        // 3. Merge
        const profileMap = new Map<string, any>();
        profiles?.forEach(p => profileMap.set(p.id, p));

        return blocks.map(b => {
            const profile = profileMap.get(b.blocked_id);
            return {
                id: b.blocked_id,
                username: profile?.username || null,
                full_name: profile?.full_name || null,
                avatar_url: profile?.avatar_url || null,
                blocked_at: b.created_at,
            };
        });
    } catch (e) {
        console.error('[Moderation] fetchBlockedUsers exception:', e);
        return [];
    }
};
