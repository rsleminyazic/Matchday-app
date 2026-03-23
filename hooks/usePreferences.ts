// MatchDay - User Preferences Hook
// Persisted settings using AsyncStorage

import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================
// STORAGE KEYS
// ============================================
const STORAGE_KEYS = {
    NOTIFICATIONS_ENABLED: '@matchday_notifications_enabled',
    DARK_MODE_ENABLED: '@matchday_dark_mode_enabled',
} as const;

// ============================================
// DEFAULT VALUES
// ============================================
const DEFAULTS = {
    notificationsEnabled: true,
    darkModeEnabled: true,
};

// ============================================
// HOOK INTERFACE
// ============================================
interface UsePreferencesReturn {
    // State
    notificationsEnabled: boolean;
    darkModeEnabled: boolean;
    isLoading: boolean;

    // Actions
    toggleNotifications: () => Promise<void>;
    toggleDarkMode: () => Promise<void>;
    setNotificationsEnabled: (value: boolean) => Promise<void>;
    setDarkModeEnabled: (value: boolean) => Promise<void>;
}

// ============================================
// HOOK IMPLEMENTATION
// ============================================
export function usePreferences(): UsePreferencesReturn {
    const [notificationsEnabled, setNotificationsState] = useState(DEFAULTS.notificationsEnabled);
    const [darkModeEnabled, setDarkModeState] = useState(DEFAULTS.darkModeEnabled);
    const [isLoading, setIsLoading] = useState(true);

    // ============================================
    // LOAD PREFERENCES ON MOUNT
    // ============================================
    useEffect(() => {
        const loadPreferences = async () => {
            try {
                const [notificationsValue, darkModeValue] = await Promise.all([
                    AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS_ENABLED),
                    AsyncStorage.getItem(STORAGE_KEYS.DARK_MODE_ENABLED),
                ]);

                if (notificationsValue !== null) {
                    setNotificationsState(JSON.parse(notificationsValue));
                }
                if (darkModeValue !== null) {
                    setDarkModeState(JSON.parse(darkModeValue));
                }
            } catch (error) {
                console.error('Failed to load preferences:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadPreferences();
    }, []);

    // ============================================
    // NOTIFICATION PREFERENCES
    // ============================================
    const setNotificationsEnabled = useCallback(async (value: boolean) => {
        try {
            await AsyncStorage.setItem(
                STORAGE_KEYS.NOTIFICATIONS_ENABLED,
                JSON.stringify(value)
            );
            setNotificationsState(value);
        } catch (error) {
            console.error('Failed to save notifications preference:', error);
        }
    }, []);

    const toggleNotifications = useCallback(async () => {
        await setNotificationsEnabled(!notificationsEnabled);
    }, [notificationsEnabled, setNotificationsEnabled]);

    // ============================================
    // DARK MODE PREFERENCES
    // ============================================
    const setDarkModeEnabled = useCallback(async (value: boolean) => {
        try {
            await AsyncStorage.setItem(
                STORAGE_KEYS.DARK_MODE_ENABLED,
                JSON.stringify(value)
            );
            setDarkModeState(value);
        } catch (error) {
            console.error('Failed to save dark mode preference:', error);
        }
    }, []);

    const toggleDarkMode = useCallback(async () => {
        await setDarkModeEnabled(!darkModeEnabled);
    }, [darkModeEnabled, setDarkModeEnabled]);

    // ============================================
    // RETURN
    // ============================================
    return {
        notificationsEnabled,
        darkModeEnabled,
        isLoading,
        toggleNotifications,
        toggleDarkMode,
        setNotificationsEnabled,
        setDarkModeEnabled,
    };
}

export default usePreferences;
