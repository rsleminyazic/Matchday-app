// MatchDay - Theme Configuration
// Color palettes and React Native Paper MD3 themes

import { MD3DarkTheme, MD3LightTheme, MD3Theme } from 'react-native-paper';

// ============================================
// COLOR PALETTES
// ============================================

export const Colors = {
    dark: {
        // Base
        background: '#121212',
        surface: '#1E1E1E',
        surfaceVariant: '#2C2C2C',

        // Text
        text: '#FFFFFF',
        textSecondary: '#B3B3B3',
        textDisabled: '#666666',

        // Accent - Electric Blue
        primary: '#3D8BFF',
        primaryContainer: '#1A3A5C',
        secondary: '#00D1FF',
        secondaryContainer: '#004D5C',

        // Semantic
        error: '#FF5252',
        errorContainer: '#5C1A1A',
        success: '#4CAF50',
        warning: '#FFC107',

        // Sport colors
        football: '#4CAF50',
        basketball: '#FF9800',
        f1: '#E10600',
        tennis: '#CDDC39',
        volleyball: '#2196F3',

        // UI
        card: '#1E1E1E',
        cardElevated: '#252525',
        border: '#333333',
        divider: '#2C2C2C',
        backdrop: 'rgba(0, 0, 0, 0.7)',

        // Rating
        starFilled: '#FFD700',
        starEmpty: '#404040',
    },

    light: {
        // Base
        background: '#F5F5F5',
        surface: '#FFFFFF',
        surfaceVariant: '#E8E8E8',

        // Text - Dark Navy
        text: '#1A237E',
        textSecondary: '#5C6BC0',
        textDisabled: '#9E9E9E',

        // Accent - Deep Blue
        primary: '#1565C0',
        primaryContainer: '#BBDEFB',
        secondary: '#0288D1',
        secondaryContainer: '#B3E5FC',

        // Semantic
        error: '#D32F2F',
        errorContainer: '#FFCDD2',
        success: '#388E3C',
        warning: '#F57C00',

        // Sport colors
        football: '#388E3C',
        basketball: '#F57C00',
        f1: '#C62828',
        tennis: '#9E9D24',
        volleyball: '#1976D2',

        // UI
        card: '#FFFFFF',
        cardElevated: '#FFFFFF',
        border: '#E0E0E0',
        divider: '#EEEEEE',
        backdrop: 'rgba(0, 0, 0, 0.3)',

        // Rating
        starFilled: '#FFC107',
        starEmpty: '#E0E0E0',
    },
} as const;

// ============================================
// PAPER MD3 THEMES
// ============================================

export const DarkTheme: MD3Theme = {
    ...MD3DarkTheme,
    colors: {
        ...MD3DarkTheme.colors,
        primary: Colors.dark.primary,
        primaryContainer: Colors.dark.primaryContainer,
        secondary: Colors.dark.secondary,
        secondaryContainer: Colors.dark.secondaryContainer,
        background: Colors.dark.background,
        surface: Colors.dark.surface,
        surfaceVariant: Colors.dark.surfaceVariant,
        error: Colors.dark.error,
        errorContainer: Colors.dark.errorContainer,
        onPrimary: '#FFFFFF',
        onPrimaryContainer: '#FFFFFF',
        onSecondary: '#000000',
        onSecondaryContainer: '#FFFFFF',
        onBackground: Colors.dark.text,
        onSurface: Colors.dark.text,
        onSurfaceVariant: Colors.dark.textSecondary,
        onError: '#FFFFFF',
        onErrorContainer: '#FFFFFF',
        outline: Colors.dark.border,
        outlineVariant: Colors.dark.divider,
        inverseSurface: Colors.light.surface,
        inverseOnSurface: Colors.light.text,
        inversePrimary: Colors.light.primary,
        elevation: {
            level0: 'transparent',
            level1: Colors.dark.surface,
            level2: Colors.dark.cardElevated,
            level3: '#2A2A2A',
            level4: '#2E2E2E',
            level5: '#323232',
        },
    },
};

export const LightTheme: MD3Theme = {
    ...MD3LightTheme,
    colors: {
        ...MD3LightTheme.colors,
        primary: Colors.light.primary,
        primaryContainer: Colors.light.primaryContainer,
        secondary: Colors.light.secondary,
        secondaryContainer: Colors.light.secondaryContainer,
        background: Colors.light.background,
        surface: Colors.light.surface,
        surfaceVariant: Colors.light.surfaceVariant,
        error: Colors.light.error,
        errorContainer: Colors.light.errorContainer,
        onPrimary: '#FFFFFF',
        onPrimaryContainer: Colors.light.text,
        onSecondary: '#FFFFFF',
        onSecondaryContainer: Colors.light.text,
        onBackground: Colors.light.text,
        onSurface: Colors.light.text,
        onSurfaceVariant: Colors.light.textSecondary,
        onError: '#FFFFFF',
        onErrorContainer: Colors.light.text,
        outline: Colors.light.border,
        outlineVariant: Colors.light.divider,
        inverseSurface: Colors.dark.surface,
        inverseOnSurface: Colors.dark.text,
        inversePrimary: Colors.dark.primary,
        elevation: {
            level0: 'transparent',
            level1: Colors.light.surface,
            level2: Colors.light.cardElevated,
            level3: '#F0F0F0',
            level4: '#EBEBEB',
            level5: '#E6E6E6',
        },
    },
};

// ============================================
// SPACING & SIZING
// ============================================

export const Spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
} as const;

export const BorderRadius = {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    full: 9999,
} as const;
