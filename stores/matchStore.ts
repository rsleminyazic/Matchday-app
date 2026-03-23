// MatchDay - Match Store
// Zustand store with Supabase cloud sync + AsyncStorage cache

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    supabase,
    fetchUserLogs,
    insertLog,
    updateLog as updateLogApi,
    deleteLog as deleteLogApi,
    updateProfileStats,
    DbLog,
    LogInsert,
} from '../lib/supabase';
import { checkAndAwardBadges } from '../lib/badges';

// ============ TYPES ============
export interface SavedMatch {
    id: string;
    apiId: string; // API-Football fixture.id - For duplicate prevention
    homeTeam: string;
    awayTeam: string;
    scoreHome: number;
    scoreAway: number;
    date: string;
    fullDate: string;
    league: string;
    logoHome: string;  // Team logo URL
    logoAway: string;  // Team logo URL
    rating: number;
    notes: string;
    viewingContext: 'screen' | 'stadium';
    savedAt: string; // ISO date string
}

interface MatchStore {
    matches: SavedMatch[];
    isHydrated: boolean;
    isLoading: boolean;
    error: string | null;

    // Actions
    fetchLogs: () => Promise<void>;
    addMatch: (match: Omit<SavedMatch, 'id' | 'savedAt'>) => Promise<boolean>;
    updateMatch: (id: string, newRating: number, newNotes: string) => Promise<void>;
    removeMatch: (id: string) => Promise<void>;
    clearMatches: () => void;
    setHydrated: (hydrated: boolean) => void;
    isMatchLogged: (apiId: string) => boolean;
    setError: (error: string | null) => void;
}

// Helper: Convert DbLog to SavedMatch
const dbLogToSavedMatch = (log: DbLog): SavedMatch => ({
    id: log.id,
    apiId: log.api_match_id,
    homeTeam: log.home_team,
    awayTeam: log.away_team,
    scoreHome: log.score_home ?? 0,
    scoreAway: log.score_away ?? 0,
    date: log.match_date ?? '',
    fullDate: log.full_date ?? '',
    league: log.league ?? '',
    logoHome: log.logo_home ?? '',
    logoAway: log.logo_away ?? '',
    rating: log.rating,
    notes: log.notes ?? '',
    viewingContext: log.viewing_context,
    savedAt: log.created_at,
});

// ============ STORE ============
export const useMatchStore = create<MatchStore>()(
    persist(
        (set, get) => ({
            matches: [],
            isHydrated: false,
            isLoading: false,
            error: null,

            setError: (error) => set({ error }),

            // Fetch logs from Supabase
            fetchLogs: async () => {
                set({ isLoading: true, error: null });
                try {
                    const { data: { user } } = await supabase.auth.getUser();

                    if (!user) {
                        set({ isLoading: false });
                        return;
                    }

                    const logs = await fetchUserLogs(user.id);
                    const matches = logs.map(dbLogToSavedMatch);

                    set({ matches, isLoading: false });
                } catch (error) {
                    set({
                        isLoading: false,
                        error: 'Maçlar yüklenirken hata oluştu'
                    });
                }
            },

            // Add match - Supabase first, then local
            addMatch: async (matchData) => {
                set({ isLoading: true, error: null });
                try {
                    const { data: { user } } = await supabase.auth.getUser();

                    if (!user) {
                        // Fallback to local-only if no user
                        const newMatch: SavedMatch = {
                            ...matchData,
                            id: Date.now().toString(),
                            savedAt: new Date().toISOString(),
                        };
                        set((state) => ({
                            matches: [newMatch, ...state.matches],
                            isLoading: false,
                        }));
                        return true;
                    }

                    // Insert to Supabase
                    const logData: LogInsert = {
                        user_id: user.id,
                        api_match_id: matchData.apiId,
                        home_team: matchData.homeTeam,
                        away_team: matchData.awayTeam,
                        score_home: matchData.scoreHome,
                        score_away: matchData.scoreAway,
                        match_date: matchData.date,
                        full_date: matchData.fullDate,
                        league: matchData.league,
                        logo_home: matchData.logoHome,
                        logo_away: matchData.logoAway,
                        rating: matchData.rating,
                        notes: matchData.notes || null,
                        viewing_context: matchData.viewingContext,
                    };

                    const insertedLog = await insertLog(logData);

                    // Update profile stats
                    await updateProfileStats(user.id);

                    // Fire-and-forget: check for new badges
                    checkAndAwardBadges(user.id);

                    // Add to local state
                    const newMatch = dbLogToSavedMatch(insertedLog);
                    set((state) => ({
                        matches: [newMatch, ...state.matches],
                        isLoading: false,
                    }));

                    return true;
                } catch (error: any) {
                    // Check for duplicate error
                    if (error?.code === '23505') {
                        set({
                            isLoading: false,
                            error: 'Bu maç zaten kayıtlı!'
                        });
                    } else {
                        set({
                            isLoading: false,
                            error: 'Maç kaydedilirken hata oluştu'
                        });
                    }
                    return false;
                }
            },

            // Update match
            updateMatch: async (id, newRating, newNotes) => {
                try {
                    const { data: { user } } = await supabase.auth.getUser();

                    if (user) {
                        await updateLogApi(id, {
                            rating: newRating,
                            notes: newNotes || null
                        });
                        await updateProfileStats(user.id);
                    }

                    // Update local state
                    set((state) => ({
                        matches: state.matches.map((m) =>
                            m.id === id ? { ...m, rating: newRating, notes: newNotes } : m
                        ),
                    }));
                } catch (error) {
                    set({ error: 'Güncelleme sırasında hata oluştu' });
                }
            },

            // Remove match
            removeMatch: async (id) => {
                try {
                    const { data: { user } } = await supabase.auth.getUser();

                    if (user) {
                        await deleteLogApi(id);
                        await updateProfileStats(user.id);
                    }

                    // Remove from local state
                    set((state) => ({
                        matches: state.matches.filter((m) => m.id !== id),
                    }));
                } catch (error) {
                    set({ error: 'Silme sırasında hata oluştu' });
                }
            },

            clearMatches: () => {
                set({ matches: [] });
            },

            setHydrated: (hydrated) => {
                set({ isHydrated: hydrated });
            },

            isMatchLogged: (apiId) => {
                const { matches } = get();
                return matches.some((m) => m.apiId === apiId);
            },
        }),
        {
            name: 'matchday-matches',
            storage: createJSONStorage(() => AsyncStorage),
            onRehydrateStorage: () => (state) => {
                state?.setHydrated(true);
            },
        }
    )
);
