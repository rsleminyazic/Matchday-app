// MatchDay - Avatar Component
// Unified avatar with image support and hash-based initial fallback
// Provides consistent, per-user colors derived from the user's name

import React, { memo, useMemo } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

// Premium color palette for avatar backgrounds
const AVATAR_COLORS = [
    '#E91E63', // Pink
    '#9C27B0', // Purple
    '#673AB7', // Deep Purple
    '#3F51B5', // Indigo
    '#2196F3', // Blue
    '#00BCD4', // Cyan
    '#009688', // Teal
    '#4CAF50', // Green
    '#FF9800', // Orange
    '#FF5722', // Deep Orange
    '#795548', // Brown
    '#607D8B', // Blue Grey
    '#F44336', // Red
    '#00ACC1', // Dark Cyan
    '#5C6BC0', // Indigo Light
    '#8D6E63', // Brown Light
];

/**
 * Generate a consistent color based on a string hash.
 * Same name always produces the same color.
 */
function stringToColor(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
        hash = hash & hash; // Convert to 32-bit integer
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

/**
 * Extract up to 2 initials from a full name.
 * "John Doe" -> "JD", "John" -> "J", "" -> "?"
 */
function getInitials(name: string): string {
    if (!name || !name.trim()) return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface AvatarProps {
    /** Remote image URI. If provided and valid, the image is displayed. */
    uri?: string | null;
    /** Full name used to generate initials and consistent background color. */
    name?: string;
    /** Explicit single-character label (overrides name-based initials). */
    label?: string;
    /** Explicit background color (overrides hash-based color). */
    color?: string;
    /** Diameter of the avatar circle. Default: 36 */
    size?: number;
}

export const Avatar = memo(({ uri, name, label, color, size = 36 }: AvatarProps) => {
    const displayName = name || '';
    const initials = label || getInitials(displayName);
    const bgColor = color || stringToColor(displayName || 'User');

    const containerStyle = useMemo(() => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bgColor,
    }), [size, bgColor]);

    if (uri) {
        return (
            <Image
                source={{ uri }}
                style={[styles.image, containerStyle]}
                resizeMode="cover"
            />
        );
    }

    return (
        <View style={[styles.container, containerStyle]}>
            <Text style={[styles.label, { fontSize: size * 0.38 }]}>
                {initials}
            </Text>
        </View>
    );
});

Avatar.displayName = 'Avatar';

// Re-export utilities for use in other components
export { stringToColor, getInitials };

const styles = StyleSheet.create({
    container: {
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
    },
    image: {
        overflow: 'hidden',
    },
    label: {
        color: '#FFFFFF',
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});
