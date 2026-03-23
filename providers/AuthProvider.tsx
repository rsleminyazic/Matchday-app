// MatchDay - Auth Provider (Enterprise Edition)
// ============================================
// 
// This provider implements a DETERMINISTIC authentication state machine.
// It GUARANTEES the app will always exit the loading state, even if:
// - Supabase SDK hangs
// - Network is unavailable  
// - Profile fetch fails
// - Component unmounts during async operations
//
// Architecture:
// 1. useRef for mount tracking (memory-safe)
// 2. Promise.race for timeout enforcement
// 3. Atomic loading state transitions
// 4. Graceful degradation (fail-open to guest state)
//
// ============================================

import React, {
    createContext,
    useContext,
    useEffect,
    useState,
    useRef,
    useCallback,
    ReactNode,
} from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
    // Maximum time to wait for session fetch before forcing app entry
    SESSION_TIMEOUT_MS: 2000,
    // Maximum time to wait for profile fetch (non-blocking, runs in background)
    PROFILE_TIMEOUT_MS: 3000,
    // Enable verbose logging (disable in production)
    DEBUG: __DEV__,
};

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface Profile {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
    bio: string | null;
    is_private: boolean;
    show_activity_status: boolean;
    allow_comments_from: 'everyone' | 'following' | 'followers' | 'none';
    allow_mentions_from: 'everyone' | 'following' | 'none';
    sync_contacts: boolean;
    matches_watched_count: number;
    average_rating: number;
    badges: string[];
    created_at: string;
    updated_at: string;
}

interface AuthContextType {
    session: Session | null;
    user: User | null;
    profile: Profile | null;
    loading: boolean;
    signOut: () => Promise<void>;
    refreshProfile: () => Promise<void>;
    updateProfile: (updates: Partial<Profile>) => Promise<{ error: Error | null }>;
}

// ============================================
// UTILITIES
// ============================================

/**
 * Logger that respects debug mode
 */
const log = {
    info: (...args: any[]) => CONFIG.DEBUG && console.log('[AuthProvider]', ...args),
    warn: (...args: any[]) => CONFIG.DEBUG && console.warn('[AuthProvider]', ...args),
    error: (...args: any[]) => console.error('[AuthProvider]', ...args),
};

/**
 * Creates a promise that rejects after specified milliseconds
 * Used with Promise.race to enforce timeouts
 */
function createTimeoutPromise<T>(ms: number, errorMessage: string): Promise<T> {
    return new Promise((_, reject) => {
        setTimeout(() => reject(new Error(errorMessage)), ms);
    });
}

/**
 * Race a promise against a timeout
 * Returns either the result or null (on timeout/error)
 */
async function withTimeout<T>(
    promise: Promise<T>,
    ms: number,
    operationName: string
): Promise<T | null> {
    try {
        const result = await Promise.race([
            promise,
            createTimeoutPromise<T>(ms, `${operationName} timed out after ${ms}ms`),
        ]);
        return result;
    } catch (error) {
        log.warn(`${operationName} failed or timed out:`, error);
        return null;
    }
}

// ============================================
// CONTEXT
// ============================================

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ============================================
// PROVIDER COMPONENT
// ============================================

interface AuthProviderProps {
    children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    // ========== STATE ==========
    const [session, setSession] = useState<Session | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);

    // ========== REFS ==========
    // Track if component is still mounted to prevent memory leaks
    const isMountedRef = useRef(true);

    // Track if initialization is complete to prevent duplicate runs
    const isInitializedRef = useRef(false);

    // Track if initial loading is still in progress (to skip onAuthStateChange during init)
    const isInitialLoadingRef = useRef(true);

    // Guard against concurrent profile fetches (init vs listener race)
    const profileFetchInProgressRef = useRef(false);

    // ========== HELPER: Safe State Update ==========
    // Only update state if component is still mounted
    const safeSetState = useCallback(<T,>(setter: React.Dispatch<React.SetStateAction<T>>, value: React.SetStateAction<T>) => {
        if (isMountedRef.current) {
            setter(value);
        }
    }, []);

    // ========== FETCH PROFILE ==========
    const fetchProfile = useCallback(async (userId: string): Promise<Profile | null> => {
        log.info('Fetching profile for:', userId);

        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) {
                log.error('Profile fetch error:', error.message);
                return null;
            }

            log.info('Profile fetched successfully');
            return data as Profile;
        } catch (error) {
            log.error('Profile fetch exception:', error);
            return null;
        }
    }, []);

    // ========== REFRESH PROFILE (Public API) ==========
    const refreshProfile = useCallback(async () => {
        if (!user?.id) {
            log.warn('refreshProfile called without user');
            return;
        }

        const profileData = await fetchProfile(user.id);
        safeSetState(setProfile, profileData);
    }, [user?.id, fetchProfile, safeSetState]);

    // ========== UPDATE PROFILE (Public API) ==========
    const updateProfile = useCallback(async (updates: Partial<Profile>): Promise<{ error: Error | null }> => {
        if (!user?.id) {
            return { error: new Error('No user logged in') };
        }

        try {
            const { error } = await supabase
                .from('profiles')
                .update({ ...updates, updated_at: new Date().toISOString() })
                .eq('id', user.id);

            if (error) {
                log.error('Profile update error:', error.message);
                return { error };
            }

            // Refresh local profile state
            await refreshProfile();
            return { error: null };
        } catch (error) {
            log.error('Profile update exception:', error);
            return { error: error as Error };
        }
    }, [user?.id, refreshProfile]);

    // ========== SIGN OUT (Public API) ==========
    const signOut = useCallback(async () => {
        log.info('Signing out...');
        try {
            await supabase.auth.signOut();
        } catch (error) {
            log.error('Sign out error:', error);
        }
        // Always clear local state regardless of API success
        safeSetState(setSession, null);
        safeSetState(setUser, null);
        safeSetState(setProfile, null);
    }, [safeSetState]);

    // ========== INITIALIZATION EFFECT ==========
    useEffect(() => {
        // Prevent duplicate initialization (React Strict Mode protection)
        if (isInitializedRef.current) {
            log.info('Already initialized, skipping');
            return;
        }
        isInitializedRef.current = true;

        log.info('=== INITIALIZATION START ===');

        /**
         * CORE INITIALIZATION LOGIC (FAST PATH)
         * 
         * 1. Fetch session with short timeout (2s)
         * 2. Immediately unblock UI (loading = false)  
         * 3. Fetch profile in background (non-blocking)
         * 
         * The key insight: the UI should never wait for profile data.
         * Session alone is enough to determine auth state.
         */
        const initializeAuth = async () => {
            let fetchedSession: Session | null = null;

            try {
                // ===== STEP 1: Fetch Session with Timeout =====
                log.info('Step 1: Fetching session...');

                const sessionPromise = supabase.auth.getSession()
                    .then(({ data, error }) => {
                        if (error) {
                            log.error('Session API error:', error.message);
                            return null;
                        }
                        return data.session;
                    });

                // Race session fetch against timeout
                fetchedSession = await withTimeout(
                    sessionPromise,
                    CONFIG.SESSION_TIMEOUT_MS,
                    'Session fetch'
                );

                // Bail if unmounted
                if (!isMountedRef.current) {
                    log.warn('Unmounted during session fetch, aborting');
                    return;
                }

                // Update session state immediately
                safeSetState(setSession, fetchedSession);
                safeSetState(setUser, fetchedSession?.user ?? null);

                log.info('Session result:', fetchedSession ? 'Authenticated' : 'Guest');

            } catch (error) {
                log.error('Unexpected initialization error:', error);

                // Clear state to known defaults (guest mode)
                if (isMountedRef.current) {
                    safeSetState(setSession, null);
                    safeSetState(setUser, null);
                    safeSetState(setProfile, null);
                }

            } finally {
                // ===== UNBLOCK UI IMMEDIATELY =====
                // Do NOT wait for profile fetch — session is sufficient
                if (isMountedRef.current) {
                    log.info('=== UI UNBLOCKED (loading = false) ===');
                    setLoading(false);
                    isInitialLoadingRef.current = false;
                }
            }

            // ===== STEP 2: Fetch Profile in Background =====
            // This runs AFTER loading is set to false.
            // Reuses the session from Step 1 — NO redundant getSession() call.
            try {
                const activeUser = fetchedSession?.user;

                if (activeUser && isMountedRef.current && !profileFetchInProgressRef.current) {
                    profileFetchInProgressRef.current = true;
                    log.info('Step 2: Fetching profile in background...');
                    const profileData = await withTimeout(
                        fetchProfile(activeUser.id),
                        CONFIG.PROFILE_TIMEOUT_MS,
                        'Profile fetch'
                    );

                    if (isMountedRef.current) {
                        safeSetState(setProfile, profileData);
                        log.info('Profile result:', profileData ? 'Loaded' : 'Not found');
                    }
                    profileFetchInProgressRef.current = false;
                }
            } catch (error) {
                profileFetchInProgressRef.current = false;
                log.warn('Background profile fetch failed:', error);
            }
        };

        // Start initialization
        initializeAuth();

        // ========== AUTH STATE CHANGE LISTENER ==========
        // Listen for auth events (sign in, sign out, token refresh)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, newSession) => {
                log.info('Auth state changed:', event);

                // Skip if unmounted
                if (!isMountedRef.current) return;

                // Skip TOKEN_REFRESHED during initial load — initializeAuth handles it
                if (isInitialLoadingRef.current && event === 'TOKEN_REFRESHED') {
                    log.info('Skipping TOKEN_REFRESHED during initial load');
                    return;
                }

                // Update session and user
                safeSetState(setSession, newSession);
                safeSetState(setUser, newSession?.user ?? null);

                // Fetch/clear profile based on session
                if (newSession?.user) {
                    // Guard: skip if a profile fetch from init is already running
                    if (profileFetchInProgressRef.current) {
                        log.info('Skipping listener profile fetch — init fetch in progress');
                        return;
                    }
                    profileFetchInProgressRef.current = true;
                    const profileData = await withTimeout(
                        fetchProfile(newSession.user.id),
                        CONFIG.PROFILE_TIMEOUT_MS,
                        'Listener profile fetch'
                    );
                    profileFetchInProgressRef.current = false;
                    if (isMountedRef.current) {
                        safeSetState(setProfile, profileData);
                    }
                } else {
                    safeSetState(setProfile, null);
                }
            }
        );

        // ========== CLEANUP ==========
        return () => {
            log.info('Cleanup: Unmounting');
            isMountedRef.current = false;
            subscription.unsubscribe();
        };
    }, [fetchProfile, safeSetState]);

    // ========== CONTEXT VALUE ==========
    const value: AuthContextType = {
        session,
        user,
        profile,
        loading,
        signOut,
        refreshProfile,
        updateProfile,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

// ============================================
// CUSTOM HOOK
// ============================================

export function useAuth(): AuthContextType {
    const context = useContext(AuthContext);

    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }

    return context;
}

// Export default for convenience
export default AuthProvider;
