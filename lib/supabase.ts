// MatchDay - Supabase Client
// Cloud database connection with AsyncStorage for React Native session persistence

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// ============================================
// CONFIGURATION
// ============================================

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// ============================================
// DATABASE TYPES
// ============================================

export interface DbProfile {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
    matches_watched_count: number;
    average_rating: number;
    created_at: string;
    updated_at: string;
}

export interface DbLog {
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
}

export interface LogInsert {
    user_id: string;
    api_match_id: string;
    home_team: string;
    away_team: string;
    score_home?: number | null;
    score_away?: number | null;
    match_date?: string | null;
    full_date?: string | null;
    league?: string | null;
    logo_home?: string | null;
    logo_away?: string | null;
    rating: number;
    notes?: string | null;
    viewing_context: 'screen' | 'stadium';
}

// ============================================
// SUPABASE CLIENT
// ============================================

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});

// ============================================
// AUTH HELPERS
// ============================================

export const getCurrentSession = async () => {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return session;
};

export const getCurrentUser = async () => {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return user;
};

export const signInAnonymously = async () => {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
    return data;
};

export const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
};

// ============================================
// LOGS API HELPERS
// ============================================

/**
 * Fetch all logs for the current user
 */
export const fetchUserLogs = async (userId: string): Promise<DbLog[]> => {
    const { data, error } = await supabase
        .from('logs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('[Supabase] fetchUserLogs error:', error);
        throw error;
    }

    return data || [];
};

/**
 * Insert a new log entry
 */
export const insertLog = async (log: LogInsert): Promise<DbLog> => {
    const { data, error } = await supabase
        .from('logs')
        .insert(log)
        .select()
        .single();

    if (error) {
        console.error('[Supabase] insertLog error:', error);
        throw error;
    }

    return data;
};

/**
 * Update an existing log entry
 */
export const updateLog = async (
    logId: string,
    updates: Partial<Pick<DbLog, 'rating' | 'notes' | 'viewing_context'>>
): Promise<DbLog> => {
    const { data, error } = await supabase
        .from('logs')
        .update(updates)
        .eq('id', logId)
        .select()
        .single();

    if (error) {
        console.error('[Supabase] updateLog error:', error);
        throw error;
    }

    return data;
};

/**
 * Delete a log entry
 */
export const deleteLog = async (logId: string): Promise<void> => {
    const { error } = await supabase
        .from('logs')
        .delete()
        .eq('id', logId);

    if (error) {
        console.error('[Supabase] deleteLog error:', error);
        throw error;
    }
};

/**
 * Check if a match is already logged by the user
 */
export const isMatchAlreadyLogged = async (userId: string, apiMatchId: string): Promise<boolean> => {
    const { data, error } = await supabase
        .from('logs')
        .select('id')
        .eq('user_id', userId)
        .eq('api_match_id', apiMatchId)
        .maybeSingle();

    if (error) {
        console.error('[Supabase] isMatchAlreadyLogged error:', error);
        return false;
    }

    return data !== null;
};

// ============================================
// PROFILE HELPERS
// ============================================

/**
 * Get user profile
 */
export const getUserProfile = async (userId: string): Promise<DbProfile | null> => {
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

    if (error) {
        console.error('[Supabase] getUserProfile error:', error);
        return null;
    }

    return data;
};

/**
 * Update user profile
 */
export const updateUserProfile = async (
    userId: string,
    updates: Partial<Pick<DbProfile, 'username' | 'full_name' | 'avatar_url'>>
): Promise<DbProfile | null> => {
    const { data, error } = await supabase
        .from('profiles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .select()
        .single();

    if (error) {
        console.error('[Supabase] updateUserProfile error:', error);
        return null;
    }

    return data;
};

/**
 * Update profile stats after logging a match
 */
export const updateProfileStats = async (userId: string): Promise<void> => {
    // Get all user logs to calculate stats
    const logs = await fetchUserLogs(userId);

    const matchesCount = logs.length;
    const avgRating = matchesCount > 0
        ? logs.reduce((sum, log) => sum + log.rating, 0) / matchesCount
        : 0;

    await supabase
        .from('profiles')
        .update({
            matches_watched_count: matchesCount,
            average_rating: Math.round(avgRating * 10) / 10, // Round to 1 decimal
            updated_at: new Date().toISOString(),
        })
        .eq('id', userId);
};
