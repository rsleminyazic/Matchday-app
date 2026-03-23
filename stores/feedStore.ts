// MatchDay - Feed Store (Zustand)
// Global state for social feed — real data from Supabase

import { create } from 'zustand';
import { toggleInteraction, fetchUserInteractions } from '../lib/interactions';
import { fetchHomeFeed, FeedLogRow } from '../lib/feed';
import { createNotification, deleteNotification } from '../lib/notifications';
import { hidePost as hidePostApi, blockUser as blockUserApi } from '../lib/moderation';
import { supabase } from '../lib/supabase';

// ============ TYPES ============
export interface FeedPost {
    id: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    avatarColor: string;
    match: {
        id: string;
        homeTeam: string;
        homeAcronym: string;
        awayTeam: string;
        awayAcronym: string;
        scoreHome: number;
        scoreAway: number;
        homeLogo: string;
        awayLogo: string;
        league?: string;
    };
    rating: number;
    review: string;
    timestamp: number;
    likes: number;
    comments: number;
    liked: boolean;
    saved: boolean;
}

// ============ HELPERS ============

/** Generate a 3-letter acronym from a team name */
const makeAcronym = (name: string): string =>
    name.replace(/[^A-Za-z ]/g, '').substring(0, 3).toUpperCase();

/** Generate a deterministic avatar color from a string */
const avatarColorFromId = (id: string): string => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#30D158'];
    let hash = 0;
    for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
};

/** Map a Supabase FeedLogRow to the UI FeedPost shape */
const mapLogToPost = (row: FeedLogRow, currentUserId: string): FeedPost => {
    const interactions = row.interactions || [];
    const isLiked = interactions.some(i => i.user_id === currentUserId && i.type === 'like');
    const isSaved = interactions.some(i => i.user_id === currentUserId && i.type === 'save');
    const likeCount = interactions.filter(i => i.type === 'like').length;

    return {
        id: row.id,
        userId: row.user_id,
        userName: row.profiles?.username || row.profiles?.full_name || 'User',
        userAvatar: row.profiles?.avatar_url || undefined,
        avatarColor: avatarColorFromId(row.user_id),
        match: {
            id: row.id,           // Real UUID from logs table
            homeTeam: row.home_team,
            homeAcronym: makeAcronym(row.home_team),
            awayTeam: row.away_team,
            awayAcronym: makeAcronym(row.away_team),
            scoreHome: row.score_home ?? 0,
            scoreAway: row.score_away ?? 0,
            homeLogo: row.logo_home || '',
            awayLogo: row.logo_away || '',
            league: row.league || undefined,
        },
        rating: row.rating,
        review: row.notes || '',
        timestamp: new Date(row.created_at).getTime(),
        likes: likeCount,
        comments: row.comment_count || 0,
        liked: isLiked,
        saved: isSaved,
    };
};

// ============ STORE INTERFACE ============
interface FeedStore {
    posts: FeedPost[];
    isLoading: boolean;
    feedInitialized: boolean;
    likedLogIds: Set<string>;
    savedLogIds: Set<string>;
    interactionsInitialized: boolean;

    // Actions
    loadFeed: (userId: string) => Promise<void>;
    addPost: (postData: Omit<FeedPost, 'id' | 'timestamp' | 'likes' | 'comments' | 'liked' | 'saved'>) => void;
    removePostByMatchId: (matchApiId: string) => void;
    initializeInteractions: () => Promise<void>;
    toggleLike: (postId: string) => void;
    toggleSave: (postId: string) => void;
    hidePost: (postId: string) => void;
    blockUser: (userId: string) => void;

    // Selectors
    getFeed: () => FeedPost[];
    getPostById: (id: string) => FeedPost | undefined;
    isLiked: (matchId: string) => boolean;
    isSaved: (matchId: string) => boolean;
}

// ============ STORE IMPLEMENTATION ============
export const useFeedStore = create<FeedStore>((set, get) => ({
    posts: [],
    isLoading: false,
    feedInitialized: false,
    likedLogIds: new Set<string>(),
    savedLogIds: new Set<string>(),
    interactionsInitialized: false,

    // Load feed from Supabase — now also builds likedLogIds/savedLogIds from fetched data
    loadFeed: async (userId: string) => {
        set({ isLoading: true });
        try {
            const rows = await fetchHomeFeed(userId);
            const posts = rows.map(row => mapLogToPost(row, userId));

            // Build liked/saved sets from the fetched interactions data
            const likedLogIds = new Set<string>();
            const savedLogIds = new Set<string>();
            rows.forEach(row => {
                const interactions = row.interactions || [];
                interactions.forEach(i => {
                    if (i.user_id === userId && i.type === 'like') {
                        likedLogIds.add(row.id);
                    }
                    if (i.user_id === userId && i.type === 'save') {
                        savedLogIds.add(row.id);
                    }
                });
            });

            set({
                posts,
                feedInitialized: true,
                likedLogIds,
                savedLogIds,
                interactionsInitialized: true,
            });
        } catch (error) {
            console.error('[FeedStore] loadFeed error:', error);
        } finally {
            set({ isLoading: false });
        }
    },

    // Add new post - inserts at top (Optimistic UI)
    addPost: (postData) => {
        const newPost: FeedPost = {
            ...postData,
            id: `post_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            timestamp: Date.now(),
            likes: 0,
            comments: 0,
            liked: false,
            saved: false,
        };

        set((state) => ({
            posts: [newPost, ...state.posts],
        }));
    },

    // Remove post by match API ID (for syncing with matchStore deletions)
    removePostByMatchId: (matchApiId) => {
        set((state) => ({
            posts: state.posts.filter((post) => post.match.id !== matchApiId),
        }));
    },

    // Initialize interactions from Supabase (fallback — also applies to existing posts)
    initializeInteractions: async () => {
        if (get().interactionsInitialized) return;

        try {
            const { likedLogIds, savedLogIds } = await fetchUserInteractions();

            // Apply interaction state to existing posts so UI reflects correctly
            set((state) => ({
                likedLogIds,
                savedLogIds,
                interactionsInitialized: true,
                posts: state.posts.map(p => ({
                    ...p,
                    liked: likedLogIds.has(p.match.id),
                    saved: savedLogIds.has(p.match.id),
                })),
            }));
        } catch (error) {
            console.error('[FeedStore] Failed to initialize interactions:', error);
        }
    },

    // Toggle like on a post (Optimistic + Supabase)
    toggleLike: (postId) => {
        const post = get().posts.find((p) => p.id === postId);
        if (!post) return;

        const matchId = post.match.id;
        const isCurrentlyLiked = get().likedLogIds.has(matchId);
        const shouldCreate = !isCurrentlyLiked;

        // Optimistic update
        set((state) => {
            const newLikedLogIds = new Set(state.likedLogIds);
            if (shouldCreate) {
                newLikedLogIds.add(matchId);
            } else {
                newLikedLogIds.delete(matchId);
            }
            return {
                likedLogIds: newLikedLogIds,
                posts: state.posts.map((p) =>
                    p.id === postId
                        ? {
                            ...p,
                            liked: shouldCreate,
                            likes: shouldCreate ? p.likes + 1 : p.likes - 1,
                        }
                        : p
                ),
            };
        });

        // All posts now have real UUIDs — always persist
        toggleInteraction(matchId, 'like', shouldCreate).then((success) => {
            if (!success) {
                // Revert on failure
                set((state) => {
                    const revertedLikedLogIds = new Set(state.likedLogIds);
                    if (shouldCreate) {
                        revertedLikedLogIds.delete(matchId);
                    } else {
                        revertedLikedLogIds.add(matchId);
                    }
                    return {
                        likedLogIds: revertedLikedLogIds,
                        posts: state.posts.map((p) =>
                            p.id === postId
                                ? {
                                    ...p,
                                    liked: !shouldCreate,
                                    likes: shouldCreate ? p.likes - 1 : p.likes + 1,
                                }
                                : p
                        ),
                    };
                });
            } else {
                // Fire-and-forget notification trigger
                supabase.auth.getUser().then(({ data: { user: currentUser } }) => {
                    if (!currentUser) return;
                    if (shouldCreate) {
                        // Like → notify post owner
                        createNotification(post.userId, currentUser.id, 'post_like', matchId);
                    } else {
                        // Unlike → clean up ghost notification
                        deleteNotification(post.userId, currentUser.id, 'post_like', matchId);
                    }
                });
            }
        });
    },

    // Toggle save on a post (Optimistic + Supabase)
    toggleSave: (postId) => {
        const post = get().posts.find((p) => p.id === postId);
        if (!post) return;

        const matchId = post.match.id;
        const isCurrentlySaved = get().savedLogIds.has(matchId);
        const shouldCreate = !isCurrentlySaved;

        // Optimistic update
        set((state) => {
            const newSavedLogIds = new Set(state.savedLogIds);
            if (shouldCreate) {
                newSavedLogIds.add(matchId);
            } else {
                newSavedLogIds.delete(matchId);
            }
            return {
                savedLogIds: newSavedLogIds,
                posts: state.posts.map((p) =>
                    p.id === postId
                        ? { ...p, saved: shouldCreate }
                        : p
                ),
            };
        });

        // All posts now have real UUIDs — always persist
        toggleInteraction(matchId, 'save', shouldCreate).then((success) => {
            if (!success) {
                // Revert on failure
                set((state) => {
                    const revertedSavedLogIds = new Set(state.savedLogIds);
                    if (shouldCreate) {
                        revertedSavedLogIds.delete(matchId);
                    } else {
                        revertedSavedLogIds.add(matchId);
                    }
                    return {
                        savedLogIds: revertedSavedLogIds,
                        posts: state.posts.map((p) =>
                            p.id === postId
                                ? { ...p, saved: !shouldCreate }
                                : p
                        ),
                    };
                });
            }
        });
    },

    // Get feed sorted by timestamp (newest first)
    getFeed: () => {
        const { posts } = get();
        return [...posts].sort((a, b) => b.timestamp - a.timestamp);
    },

    // Get single post by ID
    getPostById: (id) => {
        return get().posts.find((p) => p.id === id);
    },

    // Check if a match is liked
    isLiked: (matchId) => {
        return get().likedLogIds.has(matchId);
    },

    // Check if a match is saved
    isSaved: (matchId) => {
        return get().savedLogIds.has(matchId);
    },

    // Hide a single post (Optimistic + Supabase)
    hidePost: (postId) => {
        // Optimistic: remove from local state immediately
        set((state) => ({
            posts: state.posts.filter(p => p.id !== postId),
        }));
        // Persist in background
        hidePostApi(postId).then(success => {
            if (!success) {
                console.warn('[FeedStore] hidePost failed to persist');
            }
        });
    },

    // Block a user — remove ALL their posts (Optimistic + Supabase)
    blockUser: (userId) => {
        // Optimistic: remove all posts from this user
        set((state) => ({
            posts: state.posts.filter(p => p.userId !== userId),
        }));
        // Persist in background
        blockUserApi(userId).then(success => {
            if (!success) {
                console.warn('[FeedStore] blockUser failed to persist');
            }
        });
    },
}));

// Export default for convenience
export default useFeedStore;
