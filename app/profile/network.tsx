// MatchDay - Network Screen (Followers / Following)
// Real data from Supabase with follow/unfollow functionality

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { useSocial } from '../../hooks/useSocial';
import * as Haptics from 'expo-haptics';

// ============ COLORS ============
const COLORS = {
    background: '#121212',
    card: '#1E1E1E',
    cardLight: '#2A2A2A',
    accent: '#30D158',
    accentDark: '#28A745',
    textWhite: '#FFFFFF',
    textGray: '#8E8E93',
    textMuted: '#6E6E73',
    border: 'rgba(255,255,255,0.08)',
    inputBg: '#1C1C1E',
    primary: '#4C7F49',
};

// ============ TYPES ============
interface UserData {
    id: string;
    name: string;
    username: string;
    avatarUrl: string | null;
    avatarColor: string;
}

// Generate consistent color from string
const stringToColor = (str: string): string => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'];
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
};

// ============ ICONS ============
const BackIcon = () => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
            d="M19 12H5M12 19l-7-7 7-7"
            stroke={COLORS.textWhite}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

const SearchIcon = () => (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            stroke={COLORS.textMuted}
            strokeWidth={1.5}
            strokeLinecap="round"
        />
    </Svg>
);

// ============ AVATAR COMPONENT ============
const Avatar = ({ label, color, size = 48, uri }: { label: string; color: string; size?: number; uri?: string | null }) => {
    if (uri) {
        return (
            <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }]}>
                <View style={{ width: size, height: size, backgroundColor: color, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={[styles.avatarText, { fontSize: size * 0.4 }]}>{label}</Text>
                </View>
            </View>
        );
    }
    return (
        <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
            <Text style={[styles.avatarText, { fontSize: size * 0.4 }]}>{label}</Text>
        </View>
    );
};

// ============ USER LIST ITEM ============
interface UserListItemProps {
    user: UserData;
    isFollowing: boolean;
    isProcessing: boolean;
    onToggleFollow: () => void;
}

const UserListItem = ({ user, isFollowing, isProcessing, onToggleFollow }: UserListItemProps) => (
    <TouchableOpacity
        style={styles.userItem}
        onPress={() => router.push(`/profile/user/${user.id}` as any)}
        activeOpacity={0.7}
    >
        <Avatar
            label={user.name.charAt(0)}
            color={user.avatarColor}
            size={48}
            uri={user.avatarUrl}
        />
        <View style={styles.userInfo}>
            <Text style={styles.userName}>{user.name}</Text>
            <Text style={styles.userUsername}>@{user.username}</Text>
        </View>
        <TouchableOpacity
            style={[styles.followButton, isFollowing && styles.followingButton]}
            onPress={(e) => { e.stopPropagation(); onToggleFollow(); }}
            disabled={isProcessing}
            activeOpacity={0.8}
        >
            {isProcessing ? (
                <ActivityIndicator size="small" color={isFollowing ? COLORS.textGray : '#000'} />
            ) : (
                <Text style={[styles.followButtonText, isFollowing && styles.followingButtonText]}>
                    {isFollowing ? 'Following' : 'Follow'}
                </Text>
            )}
        </TouchableOpacity>
    </TouchableOpacity>
);

// ============ MAIN SCREEN ============
export default function NetworkScreen() {
    const { type } = useLocalSearchParams<{ type: 'followers' | 'following' }>();
    const isFollowers = type === 'followers';

    const { user } = useAuth();
    const { followUser, unfollowUser, checkIsFollowing } = useSocial();

    const [searchQuery, setSearchQuery] = useState('');
    const [users, setUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);
    const [followStates, setFollowStates] = useState<Record<string, boolean>>({});
    const [processingUsers, setProcessingUsers] = useState<Set<string>>(new Set());

    // ========== FETCH DATA FROM SUPABASE ==========
    useEffect(() => {
        if (!user?.id) return;

        const fetchData = async () => {
            setLoading(true);
            try {
                if (isFollowers) {
                    // Fetch users who follow ME
                    // relationships.follower_id is the person following
                    // relationships.following_id is ME
                    const { data, error } = await supabase
                        .from('relationships')
                        .select(`
                            id,
                            follower_id,
                            profiles!relationships_follower_id_fkey (
                                id,
                                username,
                                full_name,
                                avatar_url
                            )
                        `)
                        .eq('following_id', user.id);

                    if (error) {
                        console.error('[Network] Followers fetch error:', error);
                        setUsers([]);
                        return;
                    }

                    // Map to UserData format
                    const mappedUsers: UserData[] = (data || [])
                        .filter((r: any) => r.profiles)
                        .map((r: any) => ({
                            id: r.profiles.id,
                            name: r.profiles.full_name || r.profiles.username || 'Unknown',
                            username: r.profiles.username || 'user',
                            avatarUrl: r.profiles.avatar_url,
                            avatarColor: stringToColor(r.profiles.id),
                        }));

                    setUsers(mappedUsers);

                    // Check if I follow each of my followers
                    const states: Record<string, boolean> = {};
                    await Promise.all(
                        mappedUsers.map(async (u) => {
                            states[u.id] = await checkIsFollowing(u.id);
                        })
                    );
                    setFollowStates(states);

                } else {
                    // Fetch users I am FOLLOWING
                    // relationships.follower_id is ME
                    // relationships.following_id is the person I follow
                    const { data, error } = await supabase
                        .from('relationships')
                        .select(`
                            id,
                            following_id,
                            profiles!relationships_following_id_fkey (
                                id,
                                username,
                                full_name,
                                avatar_url
                            )
                        `)
                        .eq('follower_id', user.id);

                    if (error) {
                        console.error('[Network] Following fetch error:', error);
                        setUsers([]);
                        return;
                    }

                    // Map to UserData format
                    const mappedUsers: UserData[] = (data || [])
                        .filter((r: any) => r.profiles)
                        .map((r: any) => ({
                            id: r.profiles.id,
                            name: r.profiles.full_name || r.profiles.username || 'Unknown',
                            username: r.profiles.username || 'user',
                            avatarUrl: r.profiles.avatar_url,
                            avatarColor: stringToColor(r.profiles.id),
                        }));

                    setUsers(mappedUsers);

                    // All users in "Following" list are being followed by me
                    const states: Record<string, boolean> = {};
                    mappedUsers.forEach((u) => {
                        states[u.id] = true;
                    });
                    setFollowStates(states);
                }
            } catch (error) {
                console.error('[Network] Fetch error:', error);
                setUsers([]);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [user?.id, isFollowers, checkIsFollowing]);

    // ========== FILTER USERS ==========
    const filteredUsers = useMemo(() => {
        if (!searchQuery.trim()) return users;
        const query = searchQuery.toLowerCase();
        return users.filter(
            u => u.name.toLowerCase().includes(query) || u.username.toLowerCase().includes(query)
        );
    }, [users, searchQuery]);

    // ========== TOGGLE FOLLOW ==========
    const handleToggleFollow = useCallback(async (targetId: string) => {
        setProcessingUsers((prev) => new Set(prev).add(targetId));

        const wasFollowing = followStates[targetId];
        // Optimistic UI update
        setFollowStates((prev) => ({ ...prev, [targetId]: !wasFollowing }));

        // If unfollowing from "Following" list, remove from list immediately
        if (!isFollowers && wasFollowing) {
            setUsers((prev) => prev.filter((u) => u.id !== targetId));
        }

        // Haptic feedback
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        try {
            const result = wasFollowing
                ? await unfollowUser(targetId)
                : await followUser(targetId);

            if (!result.success) {
                // Revert on error
                setFollowStates((prev) => ({ ...prev, [targetId]: wasFollowing }));
                if (!isFollowers && wasFollowing) {
                    // Re-fetch if we incorrectly removed
                    // For simplicity, just log error - user can refresh
                    console.error('[Network] Follow action failed:', result.error);
                }
            }
        } catch (error) {
            setFollowStates((prev) => ({ ...prev, [targetId]: wasFollowing }));
            console.error('[Network] Follow toggle error:', error);
        } finally {
            setProcessingUsers((prev) => {
                const newSet = new Set(prev);
                newSet.delete(targetId);
                return newSet;
            });
        }
    }, [followStates, isFollowers, followUser, unfollowUser]);

    const title = isFollowers ? 'Followers' : 'Following';
    const count = users.length;

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* HEADER */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <BackIcon />
                    </TouchableOpacity>
                    <View style={styles.headerCenter}>
                        <Text style={styles.headerTitle}>{title}</Text>
                        <Text style={styles.headerCount}>{loading ? '...' : `${count} people`}</Text>
                    </View>
                    <View style={styles.headerSpacer} />
                </View>

                {/* SEARCH BAR */}
                <View style={styles.searchContainer}>
                    <View style={styles.searchBar}>
                        <SearchIcon />
                        <TextInput
                            style={styles.searchInput}
                            placeholder={`Search ${title.toLowerCase()}...`}
                            placeholderTextColor={COLORS.textMuted}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    </View>
                </View>

                {/* USER LIST */}
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={COLORS.primary} />
                        <Text style={styles.loadingText}>Loading...</Text>
                    </View>
                ) : (
                    <FlatList
                        data={filteredUsers}
                        keyExtractor={(item) => item.id}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.listContent}
                        keyboardDismissMode="on-drag"
                        renderItem={({ item }) => (
                            <UserListItem
                                user={item}
                                isFollowing={followStates[item.id] || false}
                                isProcessing={processingUsers.has(item.id)}
                                onToggleFollow={() => handleToggleFollow(item.id)}
                            />
                        )}
                        ListEmptyComponent={() => (
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>
                                    {searchQuery ? 'No users found' : isFollowers ? 'No followers yet' : 'Not following anyone'}
                                </Text>
                                <Text style={styles.emptySubtext}>
                                    {searchQuery ? 'Try a different search term' : isFollowers ? 'Share your profile to get followers!' : 'Search for fans to follow!'}
                                </Text>
                            </View>
                        )}
                    />
                )}
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    safeArea: {
        flex: 1,
    },

    // HEADER
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    backButton: {
        padding: 8,
    },
    headerCenter: {
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    headerCount: {
        fontSize: 12,
        color: COLORS.textMuted,
        marginTop: 2,
    },
    headerSpacer: {
        width: 40,
    },

    // SEARCH
    searchContainer: {
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.inputBg,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        gap: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        color: COLORS.textWhite,
    },

    // LOADING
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

    // LIST
    listContent: {
        paddingBottom: 100,
        flexGrow: 1,
    },

    // USER ITEM
    userItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    avatar: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: COLORS.textWhite,
        fontWeight: '600',
    },
    userInfo: {
        flex: 1,
        marginLeft: 12,
    },
    userName: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    userUsername: {
        fontSize: 13,
        color: COLORS.textGray,
        marginTop: 1,
    },

    // FOLLOW BUTTON
    followButton: {
        paddingHorizontal: 18,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: COLORS.accent,
        minWidth: 90,
        alignItems: 'center',
    },
    followingButton: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: COLORS.textGray,
    },
    followButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#000',
    },
    followingButtonText: {
        color: COLORS.textWhite,
    },

    // EMPTY STATE
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 8,
    },
    emptySubtext: {
        fontSize: 13,
        color: COLORS.textMuted,
    },
});
