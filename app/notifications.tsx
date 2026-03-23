// MatchDay - Notifications Screen
// Lists all notifications with sender avatar, description, and time ago

import React, { useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Image,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { useAuth } from '../providers/AuthProvider';
import { useNotificationStore } from '../stores/notificationStore';
import { DbNotification } from '../lib/notifications';

// ============ COLORS ============
const COLORS = {
    background: '#0D0D0D',
    card: '#1A1A1A',
    cardUnread: '#1E2A1E',
    textWhite: '#FFFFFF',
    textGray: '#888888',
    textMuted: '#555555',
    accent: '#4C7F49',
    border: 'rgba(255,255,255,0.08)',
    like: '#FF453A',
    follow: '#5E5CE6',
    comment: '#30D158',
};

// ============ ICONS ============
const BackIcon = () => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
            d="M19 12H5M12 19l-7-7 7-7"
            stroke="#fff"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

// ============ HELPERS ============
const formatTimeAgo = (dateStr: string): string => {
    const now = Date.now();
    const then = new Date(dateStr).getTime();
    const diff = now - then;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return `${Math.floor(days / 7)}w ago`;
};

const getNotificationText = (type: string): string => {
    switch (type) {
        case 'post_like':
            return 'liked your post';
        case 'post_comment':
            return 'commented on your post';
        case 'comment_like':
            return 'liked your comment';
        case 'follow':
            return 'started following you';
        case 'comment_reply':
            return 'replied to your comment';
        default:
            return 'interacted with you';
    }
};

const getNotificationIcon = (type: string): string => {
    switch (type) {
        case 'post_like':
        case 'comment_like':
            return '❤️';
        case 'post_comment':
        case 'comment_reply':
            return '💬';
        case 'follow':
            return '👤';
        default:
            return '🔔';
    }
};

const getAccentColor = (type: string): string => {
    switch (type) {
        case 'post_like':
        case 'comment_like':
            return COLORS.like;
        case 'post_comment':
        case 'comment_reply':
            return COLORS.comment;
        case 'follow':
            return COLORS.follow;
        default:
            return COLORS.accent;
    }
};

// ============ NOTIFICATION ITEM ============
const NotificationItem = ({ item, onPress }: { item: DbNotification; onPress: () => void }) => {
    const senderName = item.sender?.username || item.sender?.full_name || 'Someone';
    const avatarUrl = item.sender?.avatar_url;
    const initial = senderName.charAt(0).toUpperCase();
    const accentColor = getAccentColor(item.type);

    return (
        <TouchableOpacity
            style={[
                styles.notificationCard,
                !item.is_read && styles.notificationCardUnread,
            ]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            {/* Avatar */}
            <View style={styles.avatarContainer}>
                {avatarUrl ? (
                    <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                ) : (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: accentColor }]}>
                        <Text style={styles.avatarInitial}>{initial}</Text>
                    </View>
                )}
                {/* Type badge */}
                <View style={[styles.typeBadge, { backgroundColor: accentColor }]}>
                    <Text style={styles.typeBadgeText}>{getNotificationIcon(item.type)}</Text>
                </View>
            </View>

            {/* Content */}
            <View style={styles.contentContainer}>
                <Text style={styles.notificationText} numberOfLines={2}>
                    <Text style={styles.senderName}>{senderName}</Text>
                    {' '}{getNotificationText(item.type)}
                </Text>
                <Text style={styles.timeText}>{formatTimeAgo(item.created_at)}</Text>
            </View>

            {/* Unread dot */}
            {!item.is_read && <View style={styles.unreadDot} />}
        </TouchableOpacity>
    );
};

// ============ EMPTY STATE ============
const EmptyState = () => (
    <View style={styles.emptyState}>
        <Text style={styles.emptyIcon}>🔔</Text>
        <Text style={styles.emptyTitle}>No notifications yet</Text>
        <Text style={styles.emptySubtitle}>
            When someone likes your post, comments, or follows you, you'll see it here.
        </Text>
    </View>
);

// ============ MAIN SCREEN ============
export default function NotificationsScreen() {
    const { user } = useAuth();
    const notifications = useNotificationStore((s) => s.notifications);
    const isLoading = useNotificationStore((s) => s.isLoading);
    const loadNotifications = useNotificationStore((s) => s.loadNotifications);
    const markAllRead = useNotificationStore((s) => s.markAllRead);

    // Load notifications and mark as read on mount
    useEffect(() => {
        if (user?.id) {
            loadNotifications(user.id);
            // Mark all as read after a short delay (user sees the unread state first)
            const timer = setTimeout(() => {
                markAllRead(user.id);
            }, 1500);
            return () => clearTimeout(timer);
        }
    }, [user?.id]);

    const handleNotificationPress = (item: DbNotification) => {
        if (item.type === 'follow') {
            router.push(`/profile/user/${item.sender_id}` as any);
        } else if (item.post_id) {
            // post_like, post_comment, comment_like, comment_reply all navigate to the post
            router.push(`/feed/${item.post_id}` as any);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.back()}
                    activeOpacity={0.7}
                >
                    <BackIcon />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Notifications</Text>
                <View style={styles.headerSpacer} />
            </View>

            {/* Content */}
            {isLoading && notifications.length === 0 ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.accent} />
                    <Text style={styles.loadingText}>Loading notifications...</Text>
                </View>
            ) : (
                <FlatList
                    data={notifications}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <NotificationItem
                            item={item}
                            onPress={() => handleNotificationPress(item)}
                        />
                    )}
                    ListEmptyComponent={<EmptyState />}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </SafeAreaView>
    );
}

// ============ STYLES ============
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    backButton: {
        padding: 4,
        width: 40,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textWhite,
    },
    headerSpacer: {
        width: 40,
    },
    listContent: {
        paddingVertical: 8,
        paddingBottom: 100,
    },
    notificationCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    notificationCardUnread: {
        backgroundColor: COLORS.cardUnread,
    },
    avatarContainer: {
        position: 'relative',
        marginRight: 14,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#333',
    },
    avatarPlaceholder: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarInitial: {
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
    },
    typeBadge: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 20,
        height: 20,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: COLORS.background,
    },
    typeBadgeText: {
        fontSize: 10,
    },
    contentContainer: {
        flex: 1,
        marginRight: 8,
    },
    notificationText: {
        fontSize: 14,
        color: COLORS.textGray,
        lineHeight: 20,
    },
    senderName: {
        fontWeight: '700',
        color: COLORS.textWhite,
    },
    timeText: {
        fontSize: 12,
        color: COLORS.textMuted,
        marginTop: 4,
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.accent,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 14,
        color: COLORS.textGray,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 100,
        paddingHorizontal: 40,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: 16,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 14,
        color: COLORS.textGray,
        textAlign: 'center',
        lineHeight: 20,
    },
});
