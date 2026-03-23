// MatchDay - useAppTheme Hook
// Theme access with React Native Paper integration

import { useMemo } from 'react';
import { useThemeStore, selectIsDark } from '../stores/themeStore';
import { DarkTheme, LightTheme, Colors } from '../constants/theme';

export const useAppTheme = () => {
    const mode = useThemeStore((state) => state.mode);
    const isDark = useThemeStore(selectIsDark);
    const toggleTheme = useThemeStore((state) => state.toggleTheme);
    const setTheme = useThemeStore((state) => state.setTheme);

    const paperTheme = useMemo(() => (isDark ? DarkTheme : LightTheme), [isDark]);
    const colors = useMemo(() => (isDark ? Colors.dark : Colors.light), [isDark]);

    return {
        paperTheme,
        mode,
        isDark,
        colors,
        toggleTheme,
        setTheme,
    };
};

export const useThemeColors = () => {
    const isDark = useThemeStore(selectIsDark);
    return isDark ? Colors.dark : Colors.light;
};
