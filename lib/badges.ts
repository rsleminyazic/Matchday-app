// MatchDay - Badge Engine
// MVP Gamification: badge definitions + evaluation logic
// Badges are stored as TEXT[] on the profiles table

import { supabase } from './supabase';
import Toast from 'react-native-toast-message';

// ============================================
// BADGE DEFINITIONS
// ============================================

export interface BadgeDef {
    id: string;
    name: string;
    icon: string;
    description: string;
    color: string;
}

export const BADGE_DEF: Record<string, BadgeDef> = {
    CAYLAK: {
        id: 'CAYLAK',
        name: 'Çaylak',
        icon: '🐣',
        description: '1 maç logla',
        color: '#4CAF50',
    },
    KOMBINELI: {
        id: 'KOMBINELI',
        name: 'Kombineli',
        icon: '🎟️',
        description: '10 maç logla',
        color: '#2196F3',
    },
    DEPLASMAN: {
        id: 'DEPLASMAN',
        name: 'Deplasman Otobüsü',
        icon: '🚌',
        description: '50 maç logla',
        color: '#FF9800',
    },
    EFSANE: {
        id: 'EFSANE',
        name: 'Efsane',
        icon: '👑',
        description: '100 maç logla',
        color: '#FFD700',
    },
    AMIGO: {
        id: 'AMIGO',
        name: 'Amigo',
        icon: '📢',
        description: '20 yorum yap',
        color: '#E91E63',
    },
    SEVILEN: {
        id: 'SEVILEN',
        name: 'Sevilen Yazar',
        icon: '✍️',
        description: '50 beğeni al',
        color: '#9C27B0',
    },
    ILK_11: {
        id: 'ILK_11',
        name: 'İlk 11',
        icon: '⚽',
        description: '3 takipçiye ulaş',
        color: '#00BCD4',
    },
};

// Helper: get badge metadata from an ID string
export const getBadgeById = (id: string): BadgeDef | undefined => BADGE_DEF[id];

// ============================================
// BADGE EVALUATION
// ============================================

interface BadgeRule {
    id: string;
    check: (counts: UserCounts) => boolean;
}

interface UserCounts {
    logs: number;
    comments: number;
    likesReceived: number;
    followers: number;
}

const BADGE_RULES: BadgeRule[] = [
    { id: 'CAYLAK', check: (c) => c.logs >= 1 },
    { id: 'KOMBINELI', check: (c) => c.logs >= 10 },
    { id: 'DEPLASMAN', check: (c) => c.logs >= 50 },
    { id: 'EFSANE', check: (c) => c.logs >= 100 },
    { id: 'AMIGO', check: (c) => c.comments >= 20 },
    { id: 'SEVILEN', check: (c) => c.likesReceived >= 50 },
    { id: 'ILK_11', check: (c) => c.followers >= 3 },
];

/**
 * Evaluate and award badges for a user.
 * Fetches counts, compares against rules, updates profile if new badges earned.
 * Fire-and-forget — safe to call without awaiting.
 */
export const checkAndAwardBadges = async (userId: string): Promise<void> => {
    try {
        // 1. Fetch all counts in parallel
        const [logsResult, commentsResult, likesResult, followersResult, profileResult] =
            await Promise.all([
                // Total logs
                supabase
                    .from('logs')
                    .select('*', { count: 'exact', head: true })
                    .eq('user_id', userId),
                // Total comments
                supabase
                    .from('comments')
                    .select('*', { count: 'exact', head: true })
                    .eq('user_id', userId),
                // Total likes received (interactions of type 'like' on user's logs)
                supabase.rpc('count_likes_received', { target_user_id: userId }).maybeSingle(),
                // Total followers
                supabase
                    .from('relationships')
                    .select('*', { count: 'exact', head: true })
                    .eq('following_id', userId),
                // Current badges
                supabase
                    .from('profiles')
                    .select('badges')
                    .eq('id', userId)
                    .single(),
            ]);

        const counts: UserCounts = {
            logs: logsResult.count ?? 0,
            comments: commentsResult.count ?? 0,
            likesReceived: (likesResult.data as any)?.count ?? 0,
            followers: followersResult.count ?? 0,
        };

        const currentBadges: string[] = profileResult.data?.badges ?? [];

        // 2. Evaluate rules
        const earnedBadges = BADGE_RULES
            .filter((rule) => rule.check(counts))
            .map((rule) => rule.id);

        // 3. Find truly new badges
        const newBadges = earnedBadges.filter((id) => !currentBadges.includes(id));

        if (newBadges.length === 0) return; // Nothing new

        // 4. Merge and update
        const updatedBadges = [...new Set([...currentBadges, ...newBadges])];

        await supabase
            .from('profiles')
            .update({ badges: updatedBadges })
            .eq('id', userId);

        // 5. Show toast for the first new badge
        const firstNew = BADGE_DEF[newBadges[0]];
        if (firstNew) {
            Toast.show({
                type: 'success',
                text1: '🏆 Yeni Rozet Kazandın!',
                text2: `${firstNew.icon} ${firstNew.name} rozeti profiline eklendi.`,
                visibilityTime: 3500,
            });
        }

        console.log(`[Badges] Awarded ${newBadges.length} new badge(s) to ${userId}:`, newBadges);
    } catch (error) {
        // Non-critical — just log and move on
        console.warn('[Badges] checkAndAwardBadges error:', error);
    }
};
