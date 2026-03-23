// MatchDay - Interactions API
// Supabase CRUD for likes/saves with optimistic UI support

import { supabase } from './supabase';

// ============================================
// TYPES
// ============================================

export type InteractionType = 'like' | 'save';

export interface DbInteraction {
    id: string;
    user_id: string;
    log_id: string;
    type: InteractionType;
    created_at: string;
}

export interface UserInteractions {
    likedLogIds: Set<string>;
    savedLogIds: Set<string>;
}

// ============================================
// INTERACTION CRUD
// ============================================

/**
 * Toggle an interaction (like/save) for a log
 * @param logId - The log/post ID to interact with
 * @param type - 'like' or 'save'
 * @param shouldCreate - true = create interaction, false = delete interaction
 */
export const toggleInteraction = async (
    logId: string,
    type: InteractionType,
    shouldCreate: boolean
): Promise<boolean> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            console.error('[Interactions] No authenticated user');
            return false;
        }

        if (shouldCreate) {
            // INSERT - Create new interaction
            const { error } = await supabase
                .from('interactions')
                .insert({
                    user_id: user.id,
                    log_id: logId,
                    type: type,
                });

            if (error) {
                // Handle duplicate gracefully (already exists)
                if (error.code === '23505') {
                    console.log('[Interactions] Already exists, ignoring');
                    return true;
                }
                console.error('[Interactions] Insert error:', error);
                return false;
            }
        } else {
            // DELETE - Remove existing interaction
            const { error } = await supabase
                .from('interactions')
                .delete()
                .eq('user_id', user.id)
                .eq('log_id', logId)
                .eq('type', type);

            if (error) {
                console.error('[Interactions] Delete error:', error);
                return false;
            }
        }

        return true;
    } catch (error) {
        console.error('[Interactions] Toggle error:', error);
        return false;
    }
};

/**
 * Fetch all interactions for the current user
 * Returns Sets of log IDs that user has liked/saved
 */
export const fetchUserInteractions = async (): Promise<UserInteractions> => {
    const empty: UserInteractions = {
        likedLogIds: new Set(),
        savedLogIds: new Set(),
    };

    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return empty;

        const { data, error } = await supabase
            .from('interactions')
            .select('log_id, type')
            .eq('user_id', user.id);

        if (error) {
            console.error('[Interactions] Fetch error:', error);
            return empty;
        }

        const likedLogIds = new Set<string>();
        const savedLogIds = new Set<string>();

        data?.forEach((interaction) => {
            if (interaction.type === 'like') {
                likedLogIds.add(interaction.log_id);
            } else if (interaction.type === 'save') {
                savedLogIds.add(interaction.log_id);
            }
        });

        return { likedLogIds, savedLogIds };
    } catch (error) {
        console.error('[Interactions] Fetch error:', error);
        return empty;
    }
};

/**
 * Get all saved logs for the current user (with full log data)
 * Used for the Profile "Saved" tab
 */
export const getSavedLogs = async () => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        // Fetch saved log IDs
        const { data: interactions, error: interactionsError } = await supabase
            .from('interactions')
            .select('log_id')
            .eq('user_id', user.id)
            .eq('type', 'save');

        if (interactionsError) {
            console.error('[Interactions] getSavedLogs error:', interactionsError);
            return [];
        }

        if (!interactions || interactions.length === 0) {
            return [];
        }

        // Fetch the actual logs
        const logIds = interactions.map((i) => i.log_id);
        const { data: logs, error: logsError } = await supabase
            .from('logs')
            .select('*')
            .in('id', logIds)
            .order('created_at', { ascending: false });

        if (logsError) {
            console.error('[Interactions] getSavedLogs fetch logs error:', logsError);
            return [];
        }

        return logs || [];
    } catch (error) {
        console.error('[Interactions] getSavedLogs error:', error);
        return [];
    }
};

/**
 * Check if a specific interaction exists
 */
export const checkInteraction = async (
    logId: string,
    type: InteractionType
): Promise<boolean> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return false;

        const { data, error } = await supabase
            .from('interactions')
            .select('id')
            .eq('user_id', user.id)
            .eq('log_id', logId)
            .eq('type', type)
            .maybeSingle();

        if (error) {
            console.error('[Interactions] Check error:', error);
            return false;
        }

        return data !== null;
    } catch (error) {
        console.error('[Interactions] Check error:', error);
        return false;
    }
};
