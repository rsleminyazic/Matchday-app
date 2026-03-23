// MatchDay - Feed Logic Hook
// Handles feed loading, sorting, and actions with real Supabase data

import { useMemo, useCallback, useEffect } from 'react';
import { useFeedStore, FeedPost } from '../stores/feedStore';
import { useAuth } from '../providers/AuthProvider';

export interface UseFeedLogicReturn {
    feed: FeedPost[];
    isLoading: boolean;
    refresh: () => void;
    toggleLike: (id: string) => void;
    toggleSave: (id: string) => void;
    hidePost: (id: string) => void;
    blockUser: (userId: string) => void;
}

/**
 * Hook to load and manage the social feed.
 * Fetches real data from Supabase on mount via feedStore.loadFeed().
 */
export function useFeedLogic(): UseFeedLogicReturn {
    const { user } = useAuth();

    // Get atomic selectors from store
    const posts = useFeedStore((state) => state.posts);
    const isLoading = useFeedStore((state) => state.isLoading);
    const feedInitialized = useFeedStore((state) => state.feedInitialized);
    const loadFeed = useFeedStore((state) => state.loadFeed);
    const toggleLike = useFeedStore((state) => state.toggleLike);
    const toggleSave = useFeedStore((state) => state.toggleSave);
    const storeHidePost = useFeedStore((state) => state.hidePost);
    const storeBlockUser = useFeedStore((state) => state.blockUser);
    const initializeInteractions = useFeedStore((state) => state.initializeInteractions);

    // Load feed from Supabase on mount (only once)
    useEffect(() => {
        if (user?.id && !feedInitialized) {
            loadFeed(user.id);
        }
    }, [user?.id, feedInitialized, loadFeed]);

    // Initialize interactions from Supabase on mount
    useEffect(() => {
        initializeInteractions();
    }, [initializeInteractions]);

    // Sort by timestamp (newest first)
    const feed = useMemo(() => {
        return [...posts].sort((a, b) => b.timestamp - a.timestamp);
    }, [posts]);

    // Pull-to-refresh callback
    const refresh = useCallback(() => {
        if (user?.id) {
            loadFeed(user.id);
        }
    }, [user?.id, loadFeed]);

    // Stable callback references
    const handleLike = useCallback((id: string) => {
        toggleLike(id);
    }, [toggleLike]);

    const handleSave = useCallback((id: string) => {
        toggleSave(id);
    }, [toggleSave]);

    const handleHidePost = useCallback((id: string) => {
        storeHidePost(id);
    }, [storeHidePost]);

    const handleBlockUser = useCallback((userId: string) => {
        storeBlockUser(userId);
    }, [storeBlockUser]);

    return {
        feed,
        isLoading,
        refresh,
        toggleLike: handleLike,
        toggleSave: handleSave,
        hidePost: handleHidePost,
        blockUser: handleBlockUser,
    };
}
