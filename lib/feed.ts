// MatchDay - Feed API
// Fetches real feed data from Supabase (user's logs + followed users' logs)
// Now includes interactions (likes/saves) for each log

import { supabase } from './supabase';
import { fetchBlockedIds, fetchHiddenPostIds } from './moderation';

// ============================================
// TYPES
// ============================================

export interface FeedInteraction {
    user_id: string;
    type: 'like' | 'save';
}

export interface FeedLogRow {
    id: string;
    user_id: string;
    api_match_id: string;
    home_team: string;
    away_team: string;
    score_home: number | null;
    score_away: number | null;
    match_date: string | null;
    full_date: string | null;
    league: string | null;
    logo_home: string | null;
    logo_away: string | null;
    rating: number;
    notes: string | null;
    viewing_context: 'screen' | 'stadium';
    created_at: string;
    // Merged manually
    comment_count?: number;
    interactions?: FeedInteraction[];
    profiles?: {
        id: string;
        username: string | null;
        full_name: string | null;
        avatar_url: string | null;
    };
}

// ============================================
// FETCH HOME FEED
// ============================================

/**
 * Fetch the home feed: current user's logs + logs from people they follow.
 * Filters out blocked users and hidden posts.
 */
export const fetchHomeFeed = async (userId: string): Promise<FeedLogRow[]> => {
    try {
        // 0. Fetch moderation lists (blocked users & hidden posts)
        const [blockedIds, hiddenPostIds] = await Promise.all([
            fetchBlockedIds(),
            fetchHiddenPostIds(),
        ]);

        // 1. Get list of user IDs the current user follows
        const { data: relationships } = await supabase
            .from('relationships')
            .select('following_id')
            .eq('follower_id', userId);

        // Build the list: self + followed users, excluding blocked users
        const followedIds = relationships?.map(r => r.following_id) || [];
        const feedUserIds = [userId, ...followedIds].filter(id => !blockedIds.includes(id));

        // 2. Fetch logs from those users
        const { data: logs, error } = await supabase
            .from('logs')
            .select('*')
            .in('user_id', feedUserIds)
            .order('created_at', { ascending: false })
            .limit(50);

        if (error) {
            console.error('[Feed] fetchHomeFeed error:', error);
            return [];
        }

        if (!logs || logs.length === 0) return [];

        // 2b. Filter out hidden posts
        const filteredLogs = hiddenPostIds.length > 0
            ? logs.filter(l => !hiddenPostIds.includes(l.id))
            : logs;

        // 3. Fetch profiles for unique user_ids
        const userIds = [...new Set(filteredLogs.map(l => l.user_id))];
        const { data: profiles } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .in('id', userIds);

        // 4. Build profile lookup
        const profileMap = new Map<string, FeedLogRow['profiles']>();
        profiles?.forEach(p => profileMap.set(p.id, p));

        // 5. Fetch comment counts per log
        const logIds = filteredLogs.map(l => l.id);
        const commentCountMap = new Map<string, number>();
        try {
            const { data: countRows } = await supabase
                .from('comments')
                .select('log_id')
                .in('log_id', logIds);
            if (countRows) {
                countRows.forEach(row => {
                    commentCountMap.set(row.log_id, (commentCountMap.get(row.log_id) || 0) + 1);
                });
            }
        } catch (e) {
            console.warn('[Feed] comment count fetch failed, defaulting to 0');
        }

        // 6. Fetch ALL interactions for these logs (likes + saves from all users)
        const interactionsMap = new Map<string, FeedInteraction[]>();
        try {
            const { data: interactions } = await supabase
                .from('interactions')
                .select('log_id, user_id, type')
                .in('log_id', logIds);
            if (interactions) {
                interactions.forEach(row => {
                    const existing = interactionsMap.get(row.log_id) || [];
                    existing.push({ user_id: row.user_id, type: row.type });
                    interactionsMap.set(row.log_id, existing);
                });
            }
        } catch (e) {
            console.warn('[Feed] interactions fetch failed, defaulting to empty');
        }

        // 7. Merge and return
        return filteredLogs.map(log => ({
            ...log,
            profiles: profileMap.get(log.user_id) || undefined,
            comment_count: commentCountMap.get(log.id) || 0,
            interactions: interactionsMap.get(log.id) || [],
        }));
    } catch (error) {
        console.error('[Feed] fetchHomeFeed exception:', error);
        return [];
    }
};

// ============================================
// FETCH SINGLE LOG BY ID
// ============================================

/**
 * Fetch a single log/post by its ID from Supabase.
 * Used when navigating from a notification to a post not already in the store.
 */
export const fetchLogById = async (logId: string, currentUserId: string): Promise<FeedLogRow | null> => {
    try {
        const { data: log, error } = await supabase
            .from('logs')
            .select('*')
            .eq('id', logId)
            .single();

        if (error || !log) {
            console.error('[Feed] fetchLogById error:', error);
            return null;
        }

        // Fetch profile
        const { data: profile } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .eq('id', log.user_id)
            .single();

        // Fetch comment count
        const { count: commentCount } = await supabase
            .from('comments')
            .select('*', { count: 'exact', head: true })
            .eq('log_id', logId);

        // Fetch interactions
        const { data: interactions } = await supabase
            .from('interactions')
            .select('user_id, type')
            .eq('log_id', logId);

        return {
            ...log,
            profiles: profile || undefined,
            comment_count: commentCount || 0,
            interactions: interactions?.map(i => ({ user_id: i.user_id, type: i.type })) || [],
        };
    } catch (error) {
        console.error('[Feed] fetchLogById exception:', error);
        return null;
    }
};
