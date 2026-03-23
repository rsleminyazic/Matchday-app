// MatchDay - User Search Screen
// Search for fans and follow them

import React, { useState, useCallback, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    FlatList,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { useSocial } from '../../hooks/useSocial';
import * as Haptics from 'expo-haptics';

const COLORS = {
    background: '#0D0D0D',
    textWhite: '#FFFFFF',
    textGray: '#888888',
    card: '#1A1A1A',
    primary: '#4C7F49',
    border: 'rgba(255,255,255,0.08)',
};

// ============ TYPES ============

interface UserProfile {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
}

// ============ DEBOUNCE HOOK ============

function useDebounce<T extends (...args: any[]) => any>(
    callback: T,
    delay: number
): (...args: Parameters<T>) => void {
    const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

    return useCallback(
        (...args: Parameters<T>) => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
            timeoutRef.current = setTimeout(() => {
                callback(...args);
            }, delay);
        },
        [callback, delay]
    );
}

// ============ ICONS ============

const SearchIcon = ({ size = 22, color = '#888' }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth={2} />
        <Path
            d="M21 21l-4.35-4.35"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
        />
    </Svg>
);

const CloseIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path
            d="M18 6L6 18M6 6l12 12"
            stroke="#888"
            strokeWidth={2}
            strokeLinecap="round"
        />
    </Svg>
);

const BackIcon = () => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
            d="M15 18l-6-6 6-6"
            stroke="#fff"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

const UsersIcon = () => (
    <Svg width={64} height={64} viewBox="0 0 24 24" fill="none">
        <Circle cx="9" cy="7" r="4" stroke="rgba(255,255,255,0.15)" strokeWidth={1.5} />
        <Path
            d="M2 21v-2a4 4 0 014-4h6a4 4 0 014 4v2"
            stroke="rgba(255,255,255,0.15)"
            strokeWidth={1.5}
            strokeLinecap="round"
        />
        <Path
            d="M16 3.13a4 4 0 010 7.75M21 21v-2a4 4 0 00-3-3.87"
            stroke="rgba(255,255,255,0.15)"
            strokeWidth={1.5}
            strokeLinecap="round"
        />
    </Svg>
);

// ============ USER CARD ============

interface UserCardProps {
    user: UserProfile;
    isFollowing: boolean;
    onToggleFollow: () => void;
    isProcessing: boolean;
}

const UserCard = ({ user, isFollowing, onToggleFollow, isProcessing }: UserCardProps) => {
    const handlePress = () => {
        // Navigate to user profile (future feature)
        router.push(`/profile/user/${user.id}` as any);
    };

    return (
        <TouchableOpacity
            style={styles.userCard}
            onPress={handlePress}
            activeOpacity={0.7}
        >
            {/* Avatar */}
            <View style={styles.avatarContainer}>
                {user.avatar_url ? (
                    <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
                ) : (
                    <View style={styles.avatarPlaceholder}>
                        <Text style={styles.avatarLetter}>
                            {(user.full_name?.[0] || user.username?.[0] || '?').toUpperCase()}
                        </Text>
                    </View>
                )}
            </View>

            {/* User Info */}
            <View style={styles.userInfo}>
                <Text style={styles.fullName} numberOfLines={1}>
                    {user.full_name || 'Unknown User'}
                </Text>
                {user.username && (
                    <Text style={styles.username} numberOfLines={1}>
                        @{user.username}
                    </Text>
                )}
            </View>

            {/* Follow Button */}
            <TouchableOpacity
                style={[
                    styles.followButton,
                    isFollowing && styles.followingButton,
                ]}
                onPress={(e) => {
                    e.stopPropagation();
                    onToggleFollow();
                }}
                disabled={isProcessing}
                activeOpacity={0.7}
            >
                {isProcessing ? (
                    <ActivityIndicator size="small" color={isFollowing ? COLORS.textGray : '#fff'} />
                ) : (
                    <Text style={[
                        styles.followButtonText,
                        isFollowing && styles.followingButtonText,
                    ]}>
                        {isFollowing ? 'Following' : 'Follow'}
                    </Text>
                )}
            </TouchableOpacity>
        </TouchableOpacity>
    );
};

// ============ MAIN SCREEN ============

export default function UserSearchScreen() {
    const { user } = useAuth();
    const { followUser, unfollowUser, checkIsFollowing } = useSocial();

    const [query, setQuery] = useState('');
    const [results, setResults] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    // Track follow states for each user
    const [followStates, setFollowStates] = useState<Record<string, boolean>>({});
    const [processingUsers, setProcessingUsers] = useState<Set<string>>(new Set());

    // Search for users in Supabase
    const performSearch = useCallback(async (searchQuery: string) => {
        if (searchQuery.trim().length < 2) {
            setResults([]);
            setHasSearched(false);
            return;
        }

        setLoading(true);
        setHasSearched(true);

        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, username, full_name, avatar_url')
                .neq('id', user?.id || '')
                .or(`username.ilike.%${searchQuery}%,full_name.ilike.%${searchQuery}%`)
                .limit(20);

            if (error) {
                console.error('[UserSearch] Error:', error);
                setResults([]);
                return;
            }

            setResults(data || []);

            // Check follow status for each user
            if (data && data.length > 0) {
                const states: Record<string, boolean> = {};
                await Promise.all(
                    data.map(async (u) => {
                        states[u.id] = await checkIsFollowing(u.id);
                    })
                );
                setFollowStates(states);
            }
        } catch (error) {
            console.error('[UserSearch] Error:', error);
            setResults([]);
        } finally {
            setLoading(false);
        }
    }, [user?.id, checkIsFollowing]);

    // Debounced search (500ms)
    const debouncedSearch = useDebounce(performSearch, 500);

    // Handle text input change
    const handleQueryChange = (text: string) => {
        setQuery(text);
        debouncedSearch(text);
    };

    // Clear search
    const handleClear = () => {
        setQuery('');
        setResults([]);
        setHasSearched(false);
        Keyboard.dismiss();
    };

    // Toggle follow/unfollow
    const handleToggleFollow = async (targetId: string) => {
        // Add to processing set
        setProcessingUsers((prev) => new Set(prev).add(targetId));

        // Optimistic UI update
        const wasFollowing = followStates[targetId];
        setFollowStates((prev) => ({ ...prev, [targetId]: !wasFollowing }));

        // Haptic feedback
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        try {
            let result;
            if (wasFollowing) {
                result = await unfollowUser(targetId);
            } else {
                result = await followUser(targetId);
            }

            // Revert on error
            if (!result.success) {
                setFollowStates((prev) => ({ ...prev, [targetId]: wasFollowing }));
                console.error('[UserSearch] Follow action failed:', result.error);
            }
        } catch (error) {
            // Revert on error
            setFollowStates((prev) => ({ ...prev, [targetId]: wasFollowing }));
            console.error('[UserSearch] Follow action error:', error);
        } finally {
            setProcessingUsers((prev) => {
                const newSet = new Set(prev);
                newSet.delete(targetId);
                return newSet;
            });
        }
    };

    // Render empty state
    const renderEmptyState = () => {
        if (loading) {
            return (
                <View style={styles.emptyState}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.emptyText}>Searching fans...</Text>
                </View>
            );
        }

        if (hasSearched && results.length === 0) {
            return (
                <View style={styles.emptyState}>
                    <UsersIcon />
                    <Text style={styles.emptyTitle}>No users found</Text>
                    <Text style={styles.emptyText}>Try a different name or username</Text>
                </View>
            );
        }

        return (
            <View style={styles.emptyState}>
                <UsersIcon />
                <Text style={styles.emptyTitle}>Find fans to follow</Text>
                <Text style={styles.emptyText}>Search by name or username</Text>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <BackIcon />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Find Fans</Text>
                <View style={styles.headerSpacer} />
            </View>

            {/* Search Input */}
            <View style={styles.searchContainer}>
                <View style={styles.searchInputWrapper}>
                    <SearchIcon size={20} color="#666" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search fans..."
                        placeholderTextColor="#666"
                        value={query}
                        onChangeText={handleQueryChange}
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="search"
                    />
                    {query.length > 0 && (
                        <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
                            <CloseIcon />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Results */}
            <FlatList
                data={results}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <UserCard
                        user={item}
                        isFollowing={followStates[item.id] || false}
                        onToggleFollow={() => handleToggleFollow(item.id)}
                        isProcessing={processingUsers.has(item.id)}
                    />
                )}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={renderEmptyState}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            />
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
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        flex: 1,
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.textWhite,
        textAlign: 'center',
    },
    headerSpacer: {
        width: 32,
    },
    searchContainer: {
        paddingHorizontal: 20,
        marginBottom: 16,
    },
    searchInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.card,
        borderRadius: 12,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    searchInput: {
        flex: 1,
        height: 48,
        fontSize: 16,
        color: COLORS.textWhite,
        marginLeft: 10,
    },
    clearButton: {
        padding: 4,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 100,
        flexGrow: 1,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
        gap: 12,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginTop: 8,
    },
    emptyText: {
        fontSize: 14,
        color: COLORS.textGray,
        textAlign: 'center',
    },

    // User Card
    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.card,
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    avatarContainer: {
        marginRight: 14,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#2A2A2A',
    },
    avatarPlaceholder: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarLetter: {
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
    },
    userInfo: {
        flex: 1,
        marginRight: 12,
    },
    fullName: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 2,
    },
    username: {
        fontSize: 14,
        color: COLORS.textGray,
    },
    followButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 20,
        minWidth: 90,
        alignItems: 'center',
    },
    followingButton: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: COLORS.textGray,
    },
    followButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
    },
    followingButtonText: {
        color: COLORS.textGray,
    },
});
