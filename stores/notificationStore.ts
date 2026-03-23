// MatchDay - Notification Store (Zustand)
// Global state for unread badge count and notification list
// Includes real-time Supabase subscription for live badge updates

import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import {
    DbNotification,
    fetchNotifications,
    getUnreadCount,
    markAllAsRead,
} from '../lib/notifications';
import { RealtimeChannel } from '@supabase/supabase-js';

// ============ STORE INTERFACE ============

interface NotificationStore {
    // State
    unreadCount: number;
    notifications: DbNotification[];
    isLoading: boolean;
    realtimeChannel: RealtimeChannel | null;

    // Actions
    loadUnreadCount: (userId: string) => Promise<void>;
    loadNotifications: (userId: string) => Promise<void>;
    markAllRead: (userId: string) => Promise<void>;
    incrementUnreadCount: () => void;
    subscribeToNotifications: (currentUserId: string) => void;
    unsubscribe: () => void;
}

// ============ STORE IMPLEMENTATION ============

export const useNotificationStore = create<NotificationStore>((set, get) => ({
    unreadCount: 0,
    notifications: [],
    isLoading: false,
    realtimeChannel: null,

    // Fetch unread count (for badge)
    loadUnreadCount: async (userId: string) => {
        const count = await getUnreadCount(userId);
        set({ unreadCount: count });
    },

    // Fetch full notification list (for screen)
    loadNotifications: async (userId: string) => {
        set({ isLoading: true });
        const data = await fetchNotifications(userId);
        set({ notifications: data, isLoading: false });
    },

    // Mark all as read and reset badge
    markAllRead: async (userId: string) => {
        await markAllAsRead(userId);
        set((state) => ({
            unreadCount: 0,
            notifications: state.notifications.map(n => ({ ...n, is_read: true })),
        }));
    },

    // Increment badge count (called by realtime listener)
    incrementUnreadCount: () => {
        set((state) => ({ unreadCount: state.unreadCount + 1 }));
    },

    // Subscribe to real-time INSERT events on the notifications table
    subscribeToNotifications: (currentUserId: string) => {
        // Don't double-subscribe
        const existing = get().realtimeChannel;
        if (existing) return;

        const channel = supabase
            .channel('notifications-realtime')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `recipient_id=eq.${currentUserId}`,
                },
                (_payload) => {
                    // New notification received — bump the badge
                    get().incrementUnreadCount();
                }
            )
            .subscribe();

        set({ realtimeChannel: channel });
    },

    // Clean up subscription
    unsubscribe: () => {
        const channel = get().realtimeChannel;
        if (channel) {
            supabase.removeChannel(channel);
            set({ realtimeChannel: null });
        }
    },
}));

export default useNotificationStore;
