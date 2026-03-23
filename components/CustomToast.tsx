// MatchDay - Custom Toast Configuration
// Dark-theme toast config for react-native-toast-message

import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import Toast, { BaseToast, BaseToastProps } from 'react-native-toast-message';
import Svg, { Path, Circle as SvgCircle } from 'react-native-svg';

// ============ COLORS ============
const COLORS = {
    background: '#2C2C2E',
    border: 'rgba(255,255,255,0.1)',
    textWhite: '#FFFFFF',
    textGray: '#A0A0A5',
    success: '#34C759',
    info: '#5AC8FA',
    error: '#FF3B30',
    warning: '#FF9500',
};

// ============ TOAST CONFIG ============
export const toastConfig = {
    success: (props: BaseToastProps) => (
        <BaseToast
            {...props}
            style={[styles.toast, { borderLeftColor: COLORS.success }]}
            contentContainerStyle={styles.contentContainer}
            text1Style={styles.title}
            text2Style={styles.message}
            text1NumberOfLines={1}
            text2NumberOfLines={2}
        />
    ),
    info: (props: BaseToastProps) => (
        <BaseToast
            {...props}
            style={[styles.toast, { borderLeftColor: COLORS.info }]}
            contentContainerStyle={styles.contentContainer}
            text1Style={styles.title}
            text2Style={styles.message}
            text1NumberOfLines={1}
            text2NumberOfLines={2}
        />
    ),
    error: (props: BaseToastProps) => (
        <BaseToast
            {...props}
            style={[styles.toast, { borderLeftColor: COLORS.error }]}
            contentContainerStyle={styles.contentContainer}
            text1Style={styles.title}
            text2Style={styles.message}
            text1NumberOfLines={1}
            text2NumberOfLines={2}
        />
    ),
    warning: (props: BaseToastProps) => (
        <BaseToast
            {...props}
            style={[styles.toast, { borderLeftColor: COLORS.warning }]}
            contentContainerStyle={styles.contentContainer}
            text1Style={styles.title}
            text2Style={styles.message}
            text1NumberOfLines={1}
            text2NumberOfLines={2}
        />
    ),
};

// ============ APP TOAST WRAPPER ============
// Place this at the bottom of the root layout
export function AppToast() {
    return <Toast config={toastConfig} topOffset={54} visibilityTime={3000} />;
}

// ============ STYLES ============
const styles = StyleSheet.create({
    toast: {
        backgroundColor: COLORS.background,
        borderRadius: 14,
        borderLeftWidth: 4,
        borderWidth: 1,
        borderColor: COLORS.border,
        height: undefined,
        paddingVertical: 14,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    contentContainer: {
        paddingHorizontal: 15,
    },
    title: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    message: {
        fontSize: 13,
        color: COLORS.textGray,
        marginTop: 2,
    },
});
