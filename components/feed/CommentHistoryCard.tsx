// MatchDay - Comment History Card Component
// Used in Profile "Replies" tab to display user's comment history

import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const COLORS = {
    background: '#1C1C1E',
    cardBorder: 'rgba(255,255,255,0.08)',
    textWhite: '#FFFFFF',
    textGray: '#8E8E93',
    textMuted: '#636366',
    accent: '#30D158',
};

export interface CommentHistoryCardProps {
    matchName: string;
    commentText: string;
    timestamp: number;
    onPress?: () => void;
}

// Helper to format timestamp
const formatTimeAgo = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
};

const CommentHistoryCardInner = ({ matchName, commentText, timestamp, onPress }: CommentHistoryCardProps) => {
    return (
        <TouchableOpacity
            style={styles.card}
            onPress={onPress}
            activeOpacity={0.8}
            disabled={!onPress}
        >
            {/* Header - "Replied to [Match Name]" */}
            <View style={styles.header}>
                <Text style={styles.repliedToLabel}>Replied to</Text>
                <Text style={styles.matchName} numberOfLines={1}>{matchName}</Text>
            </View>

            {/* Comment Text */}
            <Text style={styles.commentText} numberOfLines={3}>
                "{commentText}"
            </Text>

            {/* Timestamp */}
            <Text style={styles.timestamp}>{formatTimeAgo(timestamp)}</Text>
        </TouchableOpacity>
    );
};

// Custom comparator: only re-render when displayed content changes
export const CommentHistoryCard = memo(CommentHistoryCardInner, (prev, next) => {
    return prev.matchName === next.matchName &&
        prev.commentText === next.commentText &&
        prev.timestamp === next.timestamp;
});

CommentHistoryCard.displayName = 'CommentHistoryCard';

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.background,
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 10,
    },
    repliedToLabel: {
        fontSize: 12,
        color: COLORS.textMuted,
        fontWeight: '500',
    },
    matchName: {
        fontSize: 12,
        color: COLORS.accent,
        fontWeight: '600',
        flex: 1,
    },
    commentText: {
        fontSize: 14,
        color: COLORS.textWhite,
        lineHeight: 20,
        fontStyle: 'italic',
        marginBottom: 10,
    },
    timestamp: {
        fontSize: 11,
        color: COLORS.textMuted,
    },
});

export default CommentHistoryCard;
