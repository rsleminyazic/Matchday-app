// MatchDay - Twitter-Style Smart Search
// Typing → user autocomplete, Enter → post/match search
// Tab bar hides when search is focused

import React, { useState, useCallback, useEffect, useMemo, useRef, memo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    FlatList,
    TouchableOpacity,
    Image,
    ImageBackground,
    ActivityIndicator,
    Keyboard,
    Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { useSocial } from '../../hooks/useSocial';
import { useDebounce } from '../../hooks/useDebounce';
import { useSearchActive } from '../../providers/SearchActiveProvider';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

const HISTORY_KEY = '@search_history';
const MAX_HISTORY = 15;

const COLORS = {
    background: '#0D0D0D',
    textWhite: '#FFFFFF',
    textGray: '#888888',
    textMuted: '#555555',
    card: '#1A1A1A',
    cardHover: '#222222',
    primary: '#4C7F49',
    accent: '#30D158',
    border: 'rgba(255,255,255,0.08)',
    borderFocused: 'rgba(76,127,73,0.6)',
    starFilled: '#F5C518',
    starEmpty: '#3A3A3A',
};

// ============ TYPES ============

interface UserProfile {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
}

interface PostResult {
    id: string;
    user_id: string;
    home_team: string;
    away_team: string;
    score_home: number | null;
    score_away: number | null;
    league: string | null;
    logo_home: string | null;
    logo_away: string | null;
    rating: number;
    notes: string | null;
    created_at: string;
    profiles?: {
        id: string;
        username: string | null;
        full_name: string | null;
        avatar_url: string | null;
    };
}

interface HistoryItem {
    id: string;
    type: 'keyword' | 'user';
    text: string;
    userProfile?: UserProfile;
}

// ============ ICONS ============

const SearchIcon = ({ size = 22, color = '#888' }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth={2} />
        <Path d="M21 21l-4.35-4.35" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
);

const BackArrowIcon = () => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path d="M19 12H5M5 12l6-6M5 12l6 6" stroke={COLORS.textWhite} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const CloseIcon = ({ size = 18, color = '#888' }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M18 6L6 18M6 6l12 12" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
);

const ClockIcon = ({ color = '#555' }: { color?: string }) => (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={1.8} />
        <Path d="M12 7v5l3 3" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const EmptySearchIcon = () => (
    <Svg width={56} height={56} viewBox="0 0 24 24" fill="none">
        <Circle cx="11" cy="11" r="7" stroke="rgba(255,255,255,0.12)" strokeWidth={1.5} />
        <Path d="M21 21l-4.35-4.35" stroke="rgba(255,255,255,0.12)" strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
);

const StarIcon = ({ filled }: { filled: boolean }) => (
    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
        <Path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
            fill={filled ? COLORS.starFilled : COLORS.starEmpty}
            stroke={filled ? COLORS.starFilled : COLORS.starEmpty}
            strokeWidth={0.5}
        />
    </Svg>
);

// ============ HELPERS ============

const formatTimeAgo = (dateStr: string): string => {
    const now = Date.now();
    const diff = now - new Date(dateStr).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
};

const makeAcronym = (name: string): string =>
    name.replace(/[^A-Za-z ]/g, '').substring(0, 3).toUpperCase();

// ============ POST RESULT CARD ============

const stadiumBg = require('../../assets/stadium-bg.jpg');

const PostResultCard = memo(({ post }: { post: PostResult }) => {
    const authorName = post.profiles?.username || post.profiles?.full_name || 'User';

    return (
        <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push(`/feed/${post.id}` as any)}
        >
            <ImageBackground
                source={stadiumBg}
                style={styles.postCard}
                imageStyle={styles.postCardImage}
                resizeMode="cover"
            >
                <View style={styles.postCardOverlay}>
                    {/* Author & time */}
                    <View style={styles.postMeta}>
                        <Text style={styles.postAuthor}>{authorName}</Text>
                        <Text style={styles.postTime}>{formatTimeAgo(post.created_at)}</Text>
                    </View>

                    {/* Teams & Score */}
                    <View style={styles.postTeamsRow}>
                        <View style={styles.postTeamCol}>
                            {post.logo_home ? (
                                <Image source={{ uri: post.logo_home }} style={styles.postLogo} />
                            ) : (
                                <View style={[styles.postLogo, styles.postLogoPlaceholder]}>
                                    <Text style={styles.postLogoText}>{makeAcronym(post.home_team)}</Text>
                                </View>
                            )}
                            <Text style={styles.postTeamName} numberOfLines={1}>{makeAcronym(post.home_team)}</Text>
                        </View>

                        <View style={styles.postScoreCol}>
                            <Text style={styles.postScore}>
                                {post.score_home ?? '?'} - {post.score_away ?? '?'}
                            </Text>
                            {post.league && (
                                <Text style={styles.postLeague} numberOfLines={1}>{post.league}</Text>
                            )}
                        </View>

                        <View style={styles.postTeamCol}>
                            {post.logo_away ? (
                                <Image source={{ uri: post.logo_away }} style={styles.postLogo} />
                            ) : (
                                <View style={[styles.postLogo, styles.postLogoPlaceholder]}>
                                    <Text style={styles.postLogoText}>{makeAcronym(post.away_team)}</Text>
                                </View>
                            )}
                            <Text style={styles.postTeamName} numberOfLines={1}>{makeAcronym(post.away_team)}</Text>
                        </View>
                    </View>

                    {/* Rating */}
                    <View style={styles.postRatingRow}>
                        {[1, 2, 3, 4, 5].map(i => (
                            <StarIcon key={i} filled={i <= post.rating} />
                        ))}
                    </View>

                    {/* Review excerpt */}
                    {post.notes ? (
                        <Text style={styles.postNotes} numberOfLines={2}>{post.notes}</Text>
                    ) : null}
                </View>
            </ImageBackground>
        </TouchableOpacity>
    );
});
PostResultCard.displayName = 'PostResultCard';

// Stable separator component — extracted to prevent inline re-creation
const PostItemSeparator = memo(() => <View style={{ height: 12 }} />);
PostItemSeparator.displayName = 'PostItemSeparator';

// ============ USER SUGGESTION ROW ============

interface UserSuggestionProps {
    user: UserProfile;
    isFollowing: boolean;
    onToggleFollow: () => void;
    isProcessing: boolean;
}

const UserSuggestion = memo(({ user, isFollowing, onToggleFollow, isProcessing, onProfileVisit }: UserSuggestionProps & { onProfileVisit?: (u: UserProfile) => void }) => (
    <TouchableOpacity
        style={styles.userRow}
        onPress={() => {
            onProfileVisit?.(user);
            router.push(`/profile/user/${user.id}` as any);
        }}
        activeOpacity={0.7}
    >
        <View style={styles.userRowLeft}>
            {user.avatar_url ? (
                <Image source={{ uri: user.avatar_url }} style={styles.userAvatar} />
            ) : (
                <View style={styles.userAvatarPlaceholder}>
                    <Text style={styles.userAvatarLetter}>
                        {(user.full_name?.[0] || user.username?.[0] || '?').toUpperCase()}
                    </Text>
                </View>
            )}
            <View style={styles.userTextCol}>
                <Text style={styles.userDisplayName} numberOfLines={1}>
                    {user.full_name || 'Unknown User'}
                </Text>
                {user.username && (
                    <Text style={styles.userHandle} numberOfLines={1}>@{user.username}</Text>
                )}
            </View>
        </View>

        <TouchableOpacity
            style={[styles.followBtn, isFollowing && styles.followBtnActive]}
            onPress={(e) => { e.stopPropagation(); onToggleFollow(); }}
            disabled={isProcessing}
            activeOpacity={0.7}
        >
            {isProcessing ? (
                <ActivityIndicator size="small" color={isFollowing ? COLORS.textGray : '#fff'} />
            ) : (
                <Text style={[styles.followBtnText, isFollowing && styles.followBtnTextActive]}>
                    {isFollowing ? 'Following' : 'Follow'}
                </Text>
            )}
        </TouchableOpacity>
    </TouchableOpacity>
));
UserSuggestion.displayName = 'UserSuggestion';

// ============ MAIN SCREEN ============

export default function SearchScreen() {
    const { user } = useAuth();
    const { followUser, unfollowUser, checkIsFollowing } = useSocial();
    const { isSearchActive, setSearchActive } = useSearchActive();
    const inputRef = useRef<TextInput>(null);

    // State
    const [query, setQuery] = useState('');
    const [hasSubmitted, setHasSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [usersLoading, setUsersLoading] = useState(false);

    // Results
    const [suggestedUsers, setSuggestedUsers] = useState<UserProfile[]>([]);
    const [postResults, setPostResults] = useState<PostResult[]>([]);
    const [followStates, setFollowStates] = useState<Record<string, boolean>>({});
    const [processingUsers, setProcessingUsers] = useState<Set<string>>(new Set());

    // Search history
    const [recentSearches, setRecentSearches] = useState<HistoryItem[]>([]);

    // Debounce for autocomplete (300ms — snappy)
    const debouncedQuery = useDebounce(query, 300);

    // Load history on mount
    useEffect(() => {
        AsyncStorage.getItem(HISTORY_KEY).then(raw => {
            if (raw) {
                try { setRecentSearches(JSON.parse(raw)); } catch { }
            }
        });
    }, []);

    const saveHistory = useCallback((items: HistoryItem[]) => {
        setRecentSearches(items);
        AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(items)).catch(() => { });
    }, []);

    const addToHistory = useCallback((item: Omit<HistoryItem, 'id'>) => {
        setRecentSearches(prev => {
            // Remove duplicate
            const filtered = prev.filter(h =>
                !(h.type === item.type && h.text.toLowerCase() === item.text.toLowerCase())
            );
            const newItem: HistoryItem = { ...item, id: Date.now().toString() };
            const updated = [newItem, ...filtered].slice(0, MAX_HISTORY);
            AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated)).catch(() => { });
            return updated;
        });
    }, []);

    const removeFromHistory = useCallback((id: string) => {
        setRecentSearches(prev => {
            const updated = prev.filter(h => h.id !== id);
            AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated)).catch(() => { });
            return updated;
        });
    }, []);

    const clearHistory = useCallback(() => {
        setRecentSearches([]);
        AsyncStorage.removeItem(HISTORY_KEY).catch(() => { });
    }, []);

    // ========== USER AUTOCOMPLETE ==========

    useEffect(() => {
        // Only autocomplete while user is typing (not after pressing Enter)
        if (hasSubmitted) return;

        const cleanQuery = debouncedQuery.replace(/^@/, '').trim();
        if (cleanQuery.length < 1) {
            setSuggestedUsers([]);
            return;
        }

        let cancelled = false;
        const fetchUsers = async () => {
            setUsersLoading(true);
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('id, username, full_name, avatar_url')
                    .neq('id', user?.id || '')
                    .or(`username.ilike.%${cleanQuery}%,full_name.ilike.%${cleanQuery}%`)
                    .limit(8);

                if (cancelled) return;
                if (error) {
                    console.error('[Search] User autocomplete error:', error);
                    setSuggestedUsers([]);
                    return;
                }

                setSuggestedUsers(data || []);

                // Check follow status
                if (data && data.length > 0) {
                    const states: Record<string, boolean> = {};
                    await Promise.all(
                        data.map(async (u) => {
                            states[u.id] = await checkIsFollowing(u.id);
                        })
                    );
                    if (!cancelled) setFollowStates(prev => ({ ...prev, ...states }));
                }
            } catch (error) {
                if (!cancelled) setSuggestedUsers([]);
            } finally {
                if (!cancelled) setUsersLoading(false);
            }
        };

        fetchUsers();
        return () => { cancelled = true; };
    }, [debouncedQuery, hasSubmitted, user?.id]);

    // ========== POST SEARCH (on submit) ==========

    const handleSubmit = useCallback(async () => {
        const trimmed = query.replace(/^@/, '').trim();
        if (trimmed.length < 2) return;

        console.log('[Search] handleSubmit fired, query:', trimmed);

        // Save to history
        addToHistory({ type: 'keyword', text: trimmed });

        setHasSubmitted(true);
        setSuggestedUsers([]);
        setLoading(true);
        Keyboard.dismiss();

        try {
            // Use ilike filters — PostgREST .or() string format
            const orFilter = `home_team.ilike.%${trimmed}%,away_team.ilike.%${trimmed}%,notes.ilike.%${trimmed}%`;
            console.log('[Search] or filter:', orFilter);

            const { data: logs, error } = await supabase
                .from('logs')
                .select('*')
                .or(orFilter)
                .order('created_at', { ascending: false })
                .limit(20);

            console.log('[Search] Supabase response — error:', error, '| rows:', logs?.length ?? 0);

            if (error) {
                console.error('[Search] Post search error:', error);

                // Fallback: try separate ilike queries if .or() fails
                console.log('[Search] Trying fallback with separate ilike...');
                const { data: fallbackLogs, error: fallbackError } = await supabase
                    .from('logs')
                    .select('*')
                    .ilike('home_team', `%${trimmed}%`)
                    .order('created_at', { ascending: false })
                    .limit(20);

                console.log('[Search] Fallback response — error:', fallbackError, '| rows:', fallbackLogs?.length ?? 0);

                if (fallbackError || !fallbackLogs || fallbackLogs.length === 0) {
                    setPostResults([]);
                    return;
                }

                // Use fallback results
                const fallbackUserIds = [...new Set(fallbackLogs.map((l: any) => l.user_id))];
                const { data: fbProfiles } = await supabase
                    .from('profiles')
                    .select('id, username, full_name, avatar_url')
                    .in('id', fallbackUserIds);

                const fbProfileMap = new Map<string, PostResult['profiles']>();
                fbProfiles?.forEach(p => fbProfileMap.set(p.id, p));

                setPostResults(fallbackLogs.map((log: any) => ({
                    ...log,
                    profiles: fbProfileMap.get(log.user_id) || undefined,
                })));
                return;
            }

            if (!logs || logs.length === 0) {
                console.log('[Search] No posts found for query:', trimmed);
                setPostResults([]);
                return;
            }

            // Merge profiles
            const userIds = [...new Set(logs.map((l: any) => l.user_id))];
            const { data: profiles } = await supabase
                .from('profiles')
                .select('id, username, full_name, avatar_url')
                .in('id', userIds);

            const profileMap = new Map<string, PostResult['profiles']>();
            profiles?.forEach(p => profileMap.set(p.id, p));

            const results = logs.map((log: any) => ({
                ...log,
                profiles: profileMap.get(log.user_id) || undefined,
            }));

            console.log('[Search] Setting', results.length, 'post results');
            setPostResults(results);
        } catch (error) {
            console.error('[Search] Post search exception:', error);
            setPostResults([]);
        } finally {
            setLoading(false);
        }
    }, [query]);

    // ========== ACTIONS ==========

    const handleFocus = useCallback(() => {
        setSearchActive(true);
    }, [setSearchActive]);

    const handleBack = useCallback(() => {
        setSearchActive(false);
        setQuery('');
        setHasSubmitted(false);
        setSuggestedUsers([]);
        setPostResults([]);
        Keyboard.dismiss();
    }, [setSearchActive]);

    const handleQueryChange = useCallback((text: string) => {
        setQuery(text);
        // If user starts typing again after submit, switch back to autocomplete mode
        setHasSubmitted(prev => {
            if (prev) {
                setPostResults([]);
                return false;
            }
            return prev;
        });
    }, []);

    const handleClearInput = useCallback(() => {
        setQuery('');
        setHasSubmitted(false);
        setSuggestedUsers([]);
        setPostResults([]);
        inputRef.current?.focus();
    }, []);

    const handleToggleFollow = useCallback(async (targetId: string) => {
        setProcessingUsers((prev) => new Set(prev).add(targetId));
        const wasFollowing = followStates[targetId];
        setFollowStates((prev) => ({ ...prev, [targetId]: !wasFollowing }));
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        try {
            const result = wasFollowing
                ? await unfollowUser(targetId)
                : await followUser(targetId);

            if (!result.success) {
                setFollowStates((prev) => ({ ...prev, [targetId]: wasFollowing }));
            }
        } catch (error) {
            setFollowStates((prev) => ({ ...prev, [targetId]: wasFollowing }));
        } finally {
            setProcessingUsers((prev) => {
                const newSet = new Set(prev);
                newSet.delete(targetId);
                return newSet;
            });
        }
    }, [followStates, followUser, unfollowUser]);

    // ========== HISTORY ACTIONS ==========

    const handleHistoryKeywordTap = useCallback((text: string) => {
        setQuery(text);
        setHasSubmitted(true);
        setSuggestedUsers([]);
        setLoading(true);
        Keyboard.dismiss();

        // Re-run the post search
        const doSearch = async () => {
            try {
                const orFilter = `home_team.ilike.%${text}%,away_team.ilike.%${text}%,notes.ilike.%${text}%`;
                const { data: logs, error } = await supabase
                    .from('logs')
                    .select('*')
                    .or(orFilter)
                    .order('created_at', { ascending: false })
                    .limit(20);

                if (error || !logs || logs.length === 0) {
                    setPostResults(logs && !error ? [] : []);
                    // fallback
                    if (error) {
                        const { data: fb } = await supabase.from('logs').select('*').ilike('home_team', `%${text}%`).limit(20);
                        if (fb && fb.length > 0) {
                            const uids = [...new Set(fb.map((l: any) => l.user_id))];
                            const { data: p } = await supabase.from('profiles').select('id, username, full_name, avatar_url').in('id', uids);
                            const pm = new Map<string, PostResult['profiles']>();
                            p?.forEach(x => pm.set(x.id, x));
                            setPostResults(fb.map((l: any) => ({ ...l, profiles: pm.get(l.user_id) })));
                        }
                    }
                    setLoading(false);
                    return;
                }

                const userIds = [...new Set(logs.map((l: any) => l.user_id))];
                const { data: profiles } = await supabase.from('profiles').select('id, username, full_name, avatar_url').in('id', userIds);
                const profileMap = new Map<string, PostResult['profiles']>();
                profiles?.forEach(p => profileMap.set(p.id, p));
                setPostResults(logs.map((l: any) => ({ ...l, profiles: profileMap.get(l.user_id) })));
            } catch (e) {
                console.error('[Search] History search error:', e);
                setPostResults([]);
            } finally {
                setLoading(false);
            }
        };
        doSearch();
    }, []);

    const handleHistoryUserTap = useCallback((item: HistoryItem) => {
        if (item.userProfile) {
            router.push(`/profile/user/${item.userProfile.id}` as any);
        }
    }, []);

    // ========== RENDER DECISION ==========

    const showRecentHistory = isSearchActive && !hasSubmitted && query.trim().length === 0;
    const showUserSuggestions = isSearchActive && !hasSubmitted && query.trim().length > 0;
    const showPostResults = hasSubmitted;
    const showIdleState = !isSearchActive && !showPostResults;

    // ========== RENDER ==========

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Search Header */}
            <View style={styles.searchHeader}>
                {isSearchActive && (
                    <TouchableOpacity
                        onPress={handleBack}
                        style={styles.backButton}
                        activeOpacity={0.7}
                    >
                        <BackArrowIcon />
                    </TouchableOpacity>
                )}

                <View style={[
                    styles.searchInputWrapper,
                    isSearchActive && styles.searchInputWrapperFocused,
                ]}>
                    <SearchIcon size={18} color={isSearchActive ? COLORS.accent : '#555'} />
                    <TextInput
                        ref={inputRef}
                        style={styles.searchInput}
                        placeholder="Search matches or @username..."
                        placeholderTextColor="#555"
                        value={query}
                        onChangeText={handleQueryChange}
                        onFocus={handleFocus}
                        onSubmitEditing={handleSubmit}
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="search"
                    />
                    {query.length > 0 && (
                        <TouchableOpacity onPress={handleClearInput} style={styles.clearButton}>
                            <CloseIcon />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Live search mode label */}
            {isSearchActive && query.trim().length > 0 && !hasSubmitted && (
                <View style={styles.modeLabel}>
                    <Text style={styles.modeLabelText}>
                        {usersLoading ? 'Searching people...' : `People${suggestedUsers.length > 0 ? ` · ${suggestedUsers.length}` : ''}`}
                    </Text>
                    <Text style={styles.modeLabelHint}>Press enter to search posts</Text>
                </View>
            )}

            {/* ---- USER SUGGESTIONS ---- */}
            {showUserSuggestions && (
                <FlatList
                    data={suggestedUsers}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <UserSuggestion
                            user={item}
                            isFollowing={followStates[item.id] || false}
                            onToggleFollow={() => handleToggleFollow(item.id)}
                            isProcessing={processingUsers.has(item.id)}
                            onProfileVisit={(u) => addToHistory({ type: 'user', text: u.username || u.full_name || 'User', userProfile: u })}
                        />
                    )}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    removeClippedSubviews={true}
                    initialNumToRender={5}
                    maxToRenderPerBatch={5}
                    windowSize={5}
                    ListEmptyComponent={
                        usersLoading ? (
                            <View style={styles.miniLoader}>
                                <ActivityIndicator color={COLORS.accent} size="small" />
                            </View>
                        ) : query.replace(/^@/, '').trim().length >= 1 ? (
                            <View style={styles.miniEmpty}>
                                <Text style={styles.miniEmptyText}>No users found</Text>
                            </View>
                        ) : null
                    }
                />
            )}

            {/* ---- POST RESULTS (after submit) ---- */}
            {showPostResults && (
                <>
                    <View style={styles.modeLabel}>
                        <Text style={styles.modeLabelText}>
                            {loading ? 'Searching posts...' : `Posts${postResults.length > 0 ? ` · ${postResults.length}` : ''}`}
                        </Text>
                    </View>
                    {loading ? (
                        <View style={styles.emptyState}>
                            <ActivityIndicator size="large" color={COLORS.accent} />
                        </View>
                    ) : (
                        <FlatList
                            data={postResults}
                            keyExtractor={(item) => item.id}
                            renderItem={({ item }) => <PostResultCard post={item} />}
                            contentContainerStyle={styles.listContent}
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            ItemSeparatorComponent={PostItemSeparator}
                            removeClippedSubviews={true}
                            initialNumToRender={5}
                            maxToRenderPerBatch={5}
                            windowSize={5}
                            ListEmptyComponent={
                                <View style={styles.emptyState}>
                                    <EmptySearchIcon />
                                    <Text style={styles.emptyTitle}>No posts found</Text>
                                    <Text style={styles.emptyText}>No matches or reviews found for "{query.replace(/^@/, '').trim()}"</Text>
                                </View>
                            }
                        />
                    )}
                </>
            )}

            {/* ---- RECENT HISTORY (focused, empty query) ---- */}
            {showRecentHistory && (
                recentSearches.length > 0 ? (
                    <View style={styles.historyContainer}>
                        <View style={styles.historyHeader}>
                            <Text style={styles.historyTitle}>Recent</Text>
                            <TouchableOpacity onPress={clearHistory} activeOpacity={0.7}>
                                <Text style={styles.historyClear}>Clear all</Text>
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={recentSearches}
                            keyExtractor={(item) => item.id}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={styles.historyRow}
                                    onPress={() => {
                                        if (item.type === 'keyword') {
                                            handleHistoryKeywordTap(item.text);
                                        } else {
                                            handleHistoryUserTap(item);
                                        }
                                    }}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.historyRowLeft}>
                                        {item.type === 'keyword' ? (
                                            <View style={styles.historyIconWrap}>
                                                <SearchIcon size={16} color={COLORS.textGray} />
                                            </View>
                                        ) : (
                                            item.userProfile?.avatar_url ? (
                                                <Image source={{ uri: item.userProfile.avatar_url }} style={styles.historyAvatar} />
                                            ) : (
                                                <View style={styles.historyAvatarPlaceholder}>
                                                    <Text style={styles.historyAvatarLetter}>
                                                        {(item.text[0] || '?').toUpperCase()}
                                                    </Text>
                                                </View>
                                            )
                                        )}
                                        <View style={styles.historyTextCol}>
                                            <Text style={styles.historyText} numberOfLines={1}>{item.text}</Text>
                                            {item.type === 'user' && (
                                                <Text style={styles.historySubtext}>User</Text>
                                            )}
                                        </View>
                                    </View>
                                    <TouchableOpacity
                                        onPress={(e) => { e.stopPropagation(); removeFromHistory(item.id); }}
                                        style={styles.historyRemoveBtn}
                                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                    >
                                        <CloseIcon size={14} color={COLORS.textMuted} />
                                    </TouchableOpacity>
                                </TouchableOpacity>
                            )}
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            removeClippedSubviews={true}
                            initialNumToRender={10}
                            maxToRenderPerBatch={5}
                            windowSize={5}
                        />
                    </View>
                ) : (
                    <View style={styles.emptyState}>
                        <ClockIcon color="rgba(255,255,255,0.12)" />
                        <Text style={styles.emptyTitle}>No recent searches</Text>
                        <Text style={styles.emptyText}>Try searching for a team, match, or a fan!</Text>
                    </View>
                )
            )}

            {/* ---- IDLE STATE (not focused) ---- */}
            {showIdleState && (
                <View style={styles.emptyState}>
                    <EmptySearchIcon />
                    <Text style={styles.emptyTitle}>Discover MatchDay</Text>
                    <Text style={styles.emptyText}>
                        Search teams & reviews, or type{' '}
                        <Text style={styles.emptyHighlight}>@username</Text>
                    </Text>

                    <View style={styles.tipRow}>
                        <TouchableOpacity
                            style={styles.tipPill}
                            onPress={() => {
                                setQuery('@');
                                setSearchActive(true);
                                inputRef.current?.focus();
                            }}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.tipText}>@  Find fans</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.tipPill}
                            onPress={() => {
                                setQuery('Arsenal');
                                setSearchActive(true);
                                inputRef.current?.focus();
                            }}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.tipText}>⚽  Teams</Text>
                        </TouchableOpacity>
                    </View>
                </View>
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

    // Search header
    searchHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 10,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    searchInputWrapper: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.card,
        borderRadius: 22,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
        height: 44,
    },
    searchInputWrapperFocused: {
        borderColor: COLORS.borderFocused,
        backgroundColor: '#151515',
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        color: COLORS.textWhite,
        marginLeft: 8,
        height: '100%',
    },
    clearButton: {
        padding: 4,
    },

    // Mode label bar
    modeLabel: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 8,
    },
    modeLabelText: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.textGray,
    },
    modeLabelHint: {
        fontSize: 11,
        color: COLORS.textMuted,
    },

    // Lists
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 100,
        flexGrow: 1,
    },

    // Loader / mini empty
    miniLoader: {
        paddingVertical: 24,
        alignItems: 'center',
    },
    miniEmpty: {
        paddingVertical: 24,
        alignItems: 'center',
    },
    miniEmptyText: {
        fontSize: 14,
        color: COLORS.textMuted,
    },

    // Empty / idle state
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
        gap: 10,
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
        lineHeight: 20,
    },
    emptyHighlight: {
        color: COLORS.accent,
        fontWeight: '600',
    },
    tipRow: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 16,
    },
    tipPill: {
        backgroundColor: COLORS.card,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    tipText: {
        fontSize: 13,
        color: COLORS.textGray,
        fontWeight: '500',
    },

    // User suggestion row
    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 4,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.border,
    },
    userRowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 12,
    },
    userAvatar: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: '#2A2A2A',
    },
    userAvatarPlaceholder: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    userAvatarLetter: {
        fontSize: 17,
        fontWeight: '700',
        color: '#fff',
    },
    userTextCol: {
        marginLeft: 12,
        flex: 1,
    },
    userDisplayName: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    userHandle: {
        fontSize: 13,
        color: COLORS.textGray,
        marginTop: 1,
    },
    followBtn: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 18,
        minWidth: 80,
        alignItems: 'center',
    },
    followBtnActive: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: COLORS.textGray,
    },
    followBtnText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#fff',
    },
    followBtnTextActive: {
        color: COLORS.textGray,
    },

    // Post result card
    postCard: {
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    postCardImage: {
        borderRadius: 14,
    },
    postCardOverlay: {
        backgroundColor: 'rgba(0,0,0,0.72)',
        padding: 14,
    },
    postMeta: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    postAuthor: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    postTime: {
        fontSize: 11,
        color: COLORS.textGray,
    },
    postTeamsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    postTeamCol: {
        alignItems: 'center',
        width: 60,
        gap: 4,
    },
    postLogo: {
        width: 36,
        height: 36,
        borderRadius: 18,
    },
    postLogoPlaceholder: {
        backgroundColor: '#333',
        justifyContent: 'center',
        alignItems: 'center',
    },
    postLogoText: {
        fontSize: 10,
        fontWeight: '700',
        color: COLORS.textGray,
    },
    postTeamName: {
        fontSize: 11,
        fontWeight: '600',
        color: COLORS.textGray,
    },
    postScoreCol: {
        alignItems: 'center',
        flex: 1,
    },
    postScore: {
        fontSize: 24,
        fontWeight: '700',
        color: COLORS.textWhite,
        letterSpacing: 1,
    },
    postLeague: {
        fontSize: 10,
        color: COLORS.textMuted,
        marginTop: 2,
    },
    postRatingRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 2,
        marginBottom: 6,
    },
    postNotes: {
        fontSize: 13,
        color: COLORS.textGray,
        lineHeight: 18,
        marginTop: 4,
    },

    // History
    historyContainer: {
        flex: 1,
        paddingHorizontal: 16,
    },
    historyHeader: {
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        alignItems: 'center' as const,
        paddingVertical: 12,
        paddingHorizontal: 4,
    },
    historyTitle: {
        fontSize: 16,
        fontWeight: '700' as const,
        color: COLORS.textWhite,
    },
    historyClear: {
        fontSize: 13,
        fontWeight: '600' as const,
        color: COLORS.accent,
    },
    historyRow: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        justifyContent: 'space-between' as const,
        paddingVertical: 11,
        paddingHorizontal: 4,
    },
    historyRowLeft: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        flex: 1,
        marginRight: 12,
    },
    historyIconWrap: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: COLORS.card,
        justifyContent: 'center' as const,
        alignItems: 'center' as const,
    },
    historyAvatar: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: '#2A2A2A',
    },
    historyAvatarPlaceholder: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: COLORS.primary,
        justifyContent: 'center' as const,
        alignItems: 'center' as const,
    },
    historyAvatarLetter: {
        fontSize: 14,
        fontWeight: '700' as const,
        color: '#fff',
    },
    historyTextCol: {
        marginLeft: 12,
        flex: 1,
    },
    historyText: {
        fontSize: 15,
        color: COLORS.textWhite,
    },
    historySubtext: {
        fontSize: 12,
        color: COLORS.textGray,
        marginTop: 1,
    },
    historyRemoveBtn: {
        padding: 6,
    },
});
