// MatchDay - Social Hook
// Functions for managing follower/following relationships

import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../providers/AuthProvider';
import { createNotification, deleteNotification } from '../lib/notifications';
import { checkAndAwardBadges } from '../lib/badges';

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface SocialStats {
    followersCount: number;
    followingCount: number;
}

export interface UseSocialReturn {
    // Stats
    stats: SocialStats;
    loading: boolean;
    error: string | null;

    // Actions
    getSocialStats: (userId: string) => Promise<SocialStats>;
    checkIsFollowing: (targetId: string) => Promise<boolean>;
    followUser: (targetId: string) => Promise<{ success: boolean; error: string | null }>;
    unfollowUser: (targetId: string) => Promise<{ success: boolean; error: string | null }>;
    refreshStats: () => Promise<void>;
}

// ============================================
// HOOK IMPLEMENTATION
// ============================================

export function useSocial(): UseSocialReturn {
    const { user } = useAuth();
    const [stats, setStats] = useState<SocialStats>({
        followersCount: 0,
        followingCount: 0,
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    /**
     * Get social stats (follower/following counts) for a user
     * @param userId - The user ID to get stats for
     */
    const getSocialStats = useCallback(async (userId: string): Promise<SocialStats> => {
        try {
            setLoading(true);
            setError(null);

            // Count followers: rows where following_id == userId
            const { count: followersCount, error: followersError } = await supabase
                .from('relationships')
                .select('*', { count: 'exact', head: true })
                .eq('following_id', userId);

            if (followersError) {
                throw new Error(followersError.message);
            }

            // Count following: rows where follower_id == userId
            const { count: followingCount, error: followingError } = await supabase
                .from('relationships')
                .select('*', { count: 'exact', head: true })
                .eq('follower_id', userId);

            if (followingError) {
                throw new Error(followingError.message);
            }

            const newStats: SocialStats = {
                followersCount: followersCount || 0,
                followingCount: followingCount || 0,
            };

            setStats(newStats);
            return newStats;
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to get social stats';
            setError(message);
            console.error('[useSocial] getSocialStats error:', message);
            return { followersCount: 0, followingCount: 0 };
        } finally {
            setLoading(false);
        }
    }, []);

    /**
     * Check if the current logged-in user follows a target user
     * @param targetId - The target user ID to check
     */
    const checkIsFollowing = useCallback(async (targetId: string): Promise<boolean> => {
        if (!user?.id) {
            console.warn('[useSocial] checkIsFollowing: No user logged in');
            return false;
        }

        try {
            const { data, error: queryError } = await supabase
                .from('relationships')
                .select('id')
                .eq('follower_id', user.id)
                .eq('following_id', targetId)
                .maybeSingle();

            if (queryError) {
                console.error('[useSocial] checkIsFollowing error:', queryError);
                return false;
            }

            return data !== null;
        } catch (err) {
            console.error('[useSocial] checkIsFollowing error:', err);
            return false;
        }
    }, [user?.id]);

    /**
     * Follow a user
     * @param targetId - The user ID to follow
     */
    const followUser = useCallback(async (targetId: string): Promise<{ success: boolean; error: string | null }> => {
        if (!user?.id) {
            return { success: false, error: 'Not logged in' };
        }

        if (user.id === targetId) {
            return { success: false, error: 'Cannot follow yourself' };
        }

        try {
            // Check if already following
            const isAlreadyFollowing = await checkIsFollowing(targetId);
            if (isAlreadyFollowing) {
                return { success: false, error: 'Already following this user' };
            }

            // Insert relationship
            const { error: insertError } = await supabase
                .from('relationships')
                .insert({
                    follower_id: user.id,
                    following_id: targetId,
                });

            if (insertError) {
                console.error('[useSocial] followUser error:', insertError);
                return { success: false, error: insertError.message };
            }

            // Fire-and-forget: notify the followed user
            createNotification(targetId, user.id, 'follow');

            // Fire-and-forget: check badges for the FOLLOWED user (İlk 11)
            checkAndAwardBadges(targetId);

            return { success: true, error: null };
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to follow user';
            console.error('[useSocial] followUser error:', message);
            return { success: false, error: message };
        }
    }, [user?.id, checkIsFollowing]);

    /**
     * Unfollow a user
     * @param targetId - The user ID to unfollow
     */
    const unfollowUser = useCallback(async (targetId: string): Promise<{ success: boolean; error: string | null }> => {
        if (!user?.id) {
            return { success: false, error: 'Not logged in' };
        }

        try {
            const { error: deleteError } = await supabase
                .from('relationships')
                .delete()
                .eq('follower_id', user.id)
                .eq('following_id', targetId);

            if (deleteError) {
                console.error('[useSocial] unfollowUser error:', deleteError);
                return { success: false, error: deleteError.message };
            }

            // Fire-and-forget: remove ghost notification
            deleteNotification(targetId, user.id, 'follow');

            return { success: true, error: null };
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to unfollow user';
            console.error('[useSocial] unfollowUser error:', message);
            return { success: false, error: message };
        }
    }, [user?.id]);

    /**
     * Refresh stats for the current user
     */
    const refreshStats = useCallback(async (): Promise<void> => {
        if (user?.id) {
            await getSocialStats(user.id);
        }
    }, [user?.id, getSocialStats]);

    return {
        stats,
        loading,
        error,
        getSocialStats,
        checkIsFollowing,
        followUser,
        unfollowUser,
        refreshStats,
    };
}

export default useSocial;
