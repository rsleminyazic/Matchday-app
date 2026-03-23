// MatchDay - Theme Store
// Zustand store for theme management with AsyncStorage persistence

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================
// TYPES
// ============================================

export type ThemeMode = 'dark' | 'light';

interface ThemeState {
    mode: ThemeMode;
    isHydrated: boolean;
    setTheme: (mode: ThemeMode) => void;
    toggleTheme: () => void;
    setHydrated: (hydrated: boolean) => void;
}

// ============================================
// STORE
// ============================================

export const useThemeStore = create<ThemeState>()(
    persist(
        (set, get) => ({
            // Default: Dark mode
            mode: 'dark',
            isHydrated: false,

            setTheme: (mode: ThemeMode) => set({ mode }),

            toggleTheme: () => {
                const current = get().mode;
                set({ mode: current === 'dark' ? 'light' : 'dark' });
            },

            setHydrated: (hydrated: boolean) => set({ isHydrated: hydrated }),
        }),
        {
            name: 'matchday-theme',
            storage: createJSONStorage(() => AsyncStorage),
            onRehydrateStorage: () => (state) => {
                state?.setHydrated(true);
            },
        }
    )
);

// ============================================
// SELECTORS
// ============================================

export const selectThemeMode = (state: ThemeState) => state.mode;
export const selectIsDark = (state: ThemeState) => state.mode === 'dark';
export const selectIsHydrated = (state: ThemeState) => state.isHydrated;
