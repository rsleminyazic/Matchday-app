// MatchDay - Blocked Accounts Screen
// Manage blocked users with real Supabase data

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Image,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { fetchBlockedUsers, unblockUser, BlockedUserProfile } from '../../lib/moderation';

// ============ COLORS ============
const COLORS = {
    background: '#0A0A0A',
    card: '#1C1C1E',
    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E93',
    border: '#38383A',
    backArrow: '#C7C7CC',
    unblockButton: '#2C2C2E',
    unblockText: '#FF3B30',
};

// ============ BACK ICON ============
const BackIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path d="M15 18l-6-6 6-6" stroke={COLORS.backArrow} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

// ============ AVATAR HELPER ============
const avatarColorFromId = (id: string): string => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#30D158'];
    let hash = 0;
    for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
};

// ============ BLOCKED USER ITEM ============
interface BlockedUserItemProps {
    user: BlockedUserProfile;
    onUnblock: (user: BlockedUserProfile) => void;
}

const BlockedUserItem = ({ user, onUnblock }: BlockedUserItemProps) => {
    const displayName = user.full_name || user.username || 'User';
    const handleName = user.username ? `@${user.username}` : user.id.substring(0, 8);

    return (
        <View style={styles.userItem}>
            {user.avatar_url ? (
                <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
            ) : (
                <View style={[styles.avatar, { backgroundColor: avatarColorFromId(user.id) }]}>
                    <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
                </View>
            )}
            <View style={styles.userInfo}>
                <Text style={styles.userName}>{displayName}</Text>
                <Text style={styles.userUsername}>{handleName}</Text>
            </View>
            <TouchableOpacity style={styles.unblockButton} onPress={() => onUnblock(user)}>
                <Text style={styles.unblockText}>Engeli Kaldır</Text>
            </TouchableOpacity>
        </View>
    );
};

// ============ EMPTY STATE ============
const EmptyState = () => (
    <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>🚫</Text>
        <Text style={styles.emptyTitle}>Engellenen Kişi Yok</Text>
        <Text style={styles.emptySubtitle}>
            Engellediğiniz kullanıcılar burada görünecek.
        </Text>
    </View>
);

// ============ MAIN COMPONENT ============
export default function BlockedAccountsScreen() {
    const [blockedUsers, setBlockedUsers] = useState<BlockedUserProfile[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadBlockedUsers();
    }, []);

    const loadBlockedUsers = async () => {
        setLoading(true);
        const users = await fetchBlockedUsers();
        setBlockedUsers(users);
        setLoading(false);
    };

    const handleUnblock = (user: BlockedUserProfile) => {
        const displayName = user.full_name || user.username || 'User';
        Alert.alert(
            'Engeli Kaldır',
            `${displayName} kullanıcısının engelini kaldırmak istediğinize emin misiniz?`,
            [
                { text: 'İptal', style: 'cancel' },
                {
                    text: 'Engeli Kaldır',
                    onPress: async () => {
                        // Optimistic: remove from list
                        setBlockedUsers(prev => prev.filter(u => u.id !== user.id));
                        const success = await unblockUser(user.id);
                        if (!success) {
                            // Revert on failure
                            setBlockedUsers(prev => [...prev, user]);
                            Alert.alert('Hata', 'Engel kaldırılamadı, lütfen tekrar deneyin.');
                        }
                    },
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <BackIcon />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Engellenen Hesaplar</Text>
                <View style={{ width: 32 }} />
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.textSecondary} />
                </View>
            ) : (
                <FlatList
                    data={blockedUsers}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <BlockedUserItem user={item} onUnblock={handleUnblock} />
                    )}
                    ListEmptyComponent={EmptyState}
                    contentContainerStyle={styles.listContent}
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
        paddingVertical: 16,
    },
    backButton: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    listContent: {
        paddingHorizontal: 16,
        flexGrow: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    userItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.border,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textPrimary,
        marginBottom: 2,
    },
    userUsername: {
        fontSize: 14,
        color: COLORS.textSecondary,
    },
    unblockButton: {
        backgroundColor: COLORS.unblockButton,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    unblockText: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.unblockText,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 80,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: 16,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.textPrimary,
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 15,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
});
