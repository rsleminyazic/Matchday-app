// MatchDay - Profile Screen
// Twitter-style Profile with Sticky Tabs & SectionList Architecture

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    TouchableOpacity,
    Dimensions,
    Platform,
    SectionList,
    SectionListData,
    FlatList,
    RefreshControl,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import Svg, { Path, Circle as SvgCircle } from 'react-native-svg';
import { useMatchStore } from '../../stores/matchStore';
import { useFeedStore } from '../../stores/feedStore';
import { SocialFeedCard, CommentHistoryCard } from '../../components/feed';
import { useAuth } from '../../providers/AuthProvider';
import { useSocial } from '../../hooks/useSocial';
import { fetchUserReplies, DbComment } from '../../lib/comments';
import { BADGE_DEF, getBadgeById, BadgeDef } from '../../lib/badges';
import { Avatar } from '../../components/shared/Avatar';

const { width } = Dimensions.get('window');

// ============ COLORS ============
const COLORS = {
    background: '#121212',
    card: '#1E1E1E',
    cardLight: '#2A2A2A',
    accent: '#30D158', // Green accent for tabs
    accentPink: '#E91E8C', // Pink/Magenta for icons
    accentLight: 'rgba(233, 30, 140, 0.15)',
    textWhite: '#FFFFFF',
    textGray: '#8E8E93',
    textMuted: '#6E6E73',
    border: 'rgba(255,255,255,0.08)',
    borderLight: 'rgba(255,255,255,0.12)',
    tabIndicator: '#30D158',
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

const SettingsIcon = () => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
            d="M12 15a3 3 0 100-6 3 3 0 000 6z"
            stroke={COLORS.textGray}
            strokeWidth={1.5}
        />
        <Path
            d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
            stroke={COLORS.textGray}
            strokeWidth={1.5}
        />
    </Svg>
);

const UsersIcon = () => (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
        <Path
            d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"
            stroke={COLORS.accent}
            strokeWidth={1.5}
            strokeLinecap="round"
        />
    </Svg>
);

const UserPlusIcon = () => (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
        <Path
            d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 11a4 4 0 100-8 4 4 0 000 8zM20 8v6M23 11h-6"
            stroke={COLORS.accent}
            strokeWidth={1.5}
            strokeLinecap="round"
        />
    </Svg>
);

const EyeIcon = () => (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
            d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
            stroke={COLORS.accent}
            strokeWidth={1.5}
        />
        <SvgCircle cx={12} cy={12} r={3} stroke={COLORS.accent} strokeWidth={1.5} />
    </Svg>
);

const StarIcon = () => (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
            fill={COLORS.accent}
            stroke={COLORS.accent}
            strokeWidth={1.5}
        />
    </Svg>
);

const TrophyIcon = () => (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
            d="M6 9H4.5a2.5 2.5 0 010-5H6M18 9h1.5a2.5 2.5 0 000-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22M18 2H6v7a6 6 0 1012 0V2z"
            stroke={COLORS.accent}
            strokeWidth={1.5}
            fill="none"
        />
    </Svg>
);

const EditIcon = () => (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
        <Path
            d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
            stroke={COLORS.textGray}
            strokeWidth={1.5}
            strokeLinecap="round"
        />
        <Path
            d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
            stroke={COLORS.textGray}
            strokeWidth={1.5}
            strokeLinecap="round"
        />
    </Svg>
);

const BookmarkIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path
            d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2v16z"
            stroke={COLORS.textGray}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

const MessageIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path
            d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z"
            stroke={COLORS.textGray}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

// ============ TYPES ============
type TabType = 'reviews' | 'replies' | 'saved';

interface SectionData {
    title: TabType;
    data: any[];
}

// ============ STAT BOX (Compact) ============
const StatBox = ({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) => (
    <View style={styles.statBox}>
        <View style={styles.statRow}>
            <View style={styles.statIconBg}>{icon}</View>
            <Text style={styles.statValue}>{value}</Text>
        </View>
        <Text style={styles.statLabel}>{label}</Text>
    </View>
);

// ============ BADGE PILL (Real Supabase Data) ============
const BadgePill = ({ badge }: { badge: BadgeDef }) => (
    <View style={[styles.badgePill, { borderColor: badge.color + '60' }]}>
        <View style={[styles.badgePillIcon, { backgroundColor: badge.color + '25' }]}>
            <Text style={styles.badgePillEmoji}>{badge.icon}</Text>
        </View>
        <Text style={styles.badgePillName} numberOfLines={1}>{badge.name}</Text>
    </View>
);

// ============ EMPTY STATE ============
const EmptyState = ({ type }: { type: TabType }) => {
    const config = {
        reviews: { icon: <EditIcon />, text: 'No reviews yet', subtext: 'Log a match to share your experience' },
        replies: { icon: <MessageIcon />, text: 'No replies yet', subtext: 'Join discussions to see your replies here' },
        saved: { icon: <BookmarkIcon />, text: 'No saved posts', subtext: 'Bookmark posts to see them here' },
    };

    const { icon, text, subtext } = config[type];

    return (
        <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>{icon}</View>
            <Text style={styles.emptyText}>{text}</Text>
            <Text style={styles.emptySubtext}>{subtext}</Text>
        </View>
    );
};

// ============ MAIN SCREEN ============
export default function ProfileScreen() {
    const matches = useMatchStore((state) => state.matches);
    const posts = useFeedStore((state) => state.posts);
    const toggleLike = useFeedStore((state) => state.toggleLike);
    const toggleSave = useFeedStore((state) => state.toggleSave);
    const initializeInteractions = useFeedStore((state) => state.initializeInteractions);
    const savedLogIds = useFeedStore((state) => state.savedLogIds);

    // Auth context for real profile data
    const { user, profile, loading: authLoading, refreshProfile } = useAuth();
    const [refreshing, setRefreshing] = useState(false);

    // Real replies state
    const [replies, setReplies] = useState<DbComment[]>([]);
    const [repliesLoading, setRepliesLoading] = useState(false);

    // Social stats hook
    const { stats: socialStats, loading: socialLoading, refreshStats } = useSocial();

    const [activeTab, setActiveTab] = useState<TabType>('reviews');

    // Refetch profile, social stats, interactions, and replies whenever the tab is focused
    useFocusEffect(
        useCallback(() => {
            if (user?.id) {
                refreshProfile();
                refreshStats();
                initializeInteractions();

                // Fetch user replies from Supabase
                setRepliesLoading(true);
                fetchUserReplies(user.id)
                    .then(data => setReplies(data))
                    .catch(() => setReplies([]))
                    .finally(() => setRepliesLoading(false));
            }
        }, [user?.id, refreshProfile, refreshStats, initializeInteractions])
    );

    // Calculate stats from real data or profile
    const totalMatches = profile?.matches_watched_count || matches.length;
    const averageRating = profile?.average_rating?.toFixed(1) ||
        (matches.length > 0
            ? (matches.reduce((acc, m) => acc + m.rating, 0) / matches.length).toFixed(1)
            : '0.0');
    const userBadges: BadgeDef[] = (profile?.badges ?? []).map(getBadgeById).filter((b): b is BadgeDef => b !== undefined);

    // Pull-to-refresh handler
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await Promise.all([refreshProfile(), refreshStats()]);
        setRefreshing(false);
    }, [refreshProfile, refreshStats]);

    // Filter data based on active tab - use real user ID
    const userReviews = useMemo(() =>
        posts.filter(p => p.userId === user?.id),
        [posts, user?.id]
    );

    // Saved posts - use store's savedLogIds Set for Supabase-backed state
    const savedPosts = useMemo(() =>
        posts.filter(p => p.saved || savedLogIds.has(p.match.id)),
        [posts, savedLogIds]
    );

    // Map DB replies to the shape the UI expects
    const userReplies = useMemo(() =>
        replies.map(reply => ({
            id: reply.id,
            logId: reply.log_id,
            matchName: reply.logs
                ? `${reply.logs.home_team} vs ${reply.logs.away_team}`
                : 'Unknown Match',
            commentText: reply.content,
            timestamp: new Date(reply.created_at).getTime(),
        })),
        [replies]
    );

    // Get current tab data
    const getTabData = useCallback(() => {
        switch (activeTab) {
            case 'reviews':
                return userReviews;
            case 'replies':
                return userReplies;
            case 'saved':
                return savedPosts;
            default:
                return [];
        }
    }, [activeTab, userReviews, savedPosts, userReplies]);

    // Sections for SectionList
    const sections: SectionData[] = useMemo(() => [{
        title: activeTab,
        data: getTabData(),
    }], [activeTab, getTabData]);

    // ============ RENDER HEADER ============
    const renderListHeader = () => (
        <View style={styles.headerContent}>
            {/* AVATAR SECTION */}
            <View style={styles.avatarSection}>
                <View style={styles.avatarRing}>
                    {profile?.avatar_url ? (
                        <Image
                            source={{ uri: profile.avatar_url }}
                            style={styles.avatar}
                        />
                    ) : (
                        <View style={[styles.avatar, { justifyContent: 'center', alignItems: 'center' }]}>
                            <Avatar
                                name={profile?.full_name || profile?.username || 'User'}
                                size={88}
                            />
                        </View>
                    )}
                </View>
                <Text style={styles.displayName}>
                    {profile?.full_name || profile?.username || 'Sports Fan'}
                </Text>
                {profile?.username && (
                    <Text style={styles.username}>@{profile.username}</Text>
                )}
                {profile?.bio && (
                    <Text style={styles.bio}>{profile.bio}</Text>
                )}
                <View style={styles.followRow}>
                    <TouchableOpacity
                        style={styles.followItem}
                        activeOpacity={0.7}
                        onPress={() => router.push('/profile/network?type=followers' as any)}
                    >
                        <UsersIcon />
                        <Text style={styles.followNumber}>
                            {socialLoading ? '...' : socialStats.followersCount}
                        </Text>
                        <Text style={styles.followLabel}>FOLLOWERS</Text>
                    </TouchableOpacity>
                    <View style={styles.followDivider} />
                    <TouchableOpacity
                        style={styles.followItem}
                        activeOpacity={0.7}
                        onPress={() => router.push('/profile/network?type=following' as any)}
                    >
                        <UserPlusIcon />
                        <Text style={styles.followNumber}>
                            {socialLoading ? '...' : socialStats.followingCount}
                        </Text>
                        <Text style={styles.followLabel}>FOLLOWING</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* DASHBOARD CARD */}
            <View style={styles.dashboardCard}>
                <Text style={styles.sectionTitle}>Dashboard</Text>
                <View style={styles.statsRow}>
                    <StatBox
                        icon={<EyeIcon />}
                        value={profile?.matches_watched_count ?? 0}
                        label="Matches Watched"
                    />
                    <StatBox
                        icon={<StarIcon />}
                        value={Number(profile?.average_rating ?? 0).toFixed(1)}
                        label="Average Rating"
                    />
                    <StatBox
                        icon={<TrophyIcon />}
                        value={userBadges.length}
                        label="Badges Unlocked"
                    />
                </View>
            </View>

            {/* ROZETLER — Real Badges from Supabase */}
            <View style={styles.badgesSection}>
                <View style={styles.badgesHeader}>
                    <Text style={styles.badgesSectionTitle}>Rozetler</Text>
                </View>
                {userBadges.length > 0 ? (
                    <FlatList
                        data={userBadges}
                        keyExtractor={(item) => item.id}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.badgesScrollContent}
                        renderItem={({ item }) => <BadgePill badge={item} />}
                    />
                ) : (
                    <Text style={styles.noBadgesText}>Henüz rozet kazanılmadı</Text>
                )}
            </View>
        </View>
    );

    // ============ RENDER SECTION HEADER (STICKY TABS) ============
    const renderSectionHeader = ({ section }: { section: SectionListData<any> }) => (
        <View style={styles.tabBarContainer}>
            <View style={styles.tabBar}>
                <TouchableOpacity
                    style={[styles.tabItem, activeTab === 'reviews' && styles.tabItemActive]}
                    onPress={() => setActiveTab('reviews')}
                    activeOpacity={0.7}
                >
                    <EditIcon />
                    <Text style={[styles.tabText, activeTab === 'reviews' && styles.tabTextActive]}>
                        Reviews
                    </Text>
                    {activeTab === 'reviews' && <View style={styles.tabIndicator} />}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.tabItem, activeTab === 'replies' && styles.tabItemActive]}
                    onPress={() => setActiveTab('replies')}
                    activeOpacity={0.7}
                >
                    <MessageIcon />
                    <Text style={[styles.tabText, activeTab === 'replies' && styles.tabTextActive]}>
                        Replies
                    </Text>
                    {activeTab === 'replies' && <View style={styles.tabIndicator} />}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.tabItem, activeTab === 'saved' && styles.tabItemActive]}
                    onPress={() => setActiveTab('saved')}
                    activeOpacity={0.7}
                >
                    <BookmarkIcon />
                    <Text style={[styles.tabText, activeTab === 'saved' && styles.tabTextActive]}>
                        Saved
                    </Text>
                    {activeTab === 'saved' && <View style={styles.tabIndicator} />}
                </TouchableOpacity>
            </View>
        </View>
    );

    // ============ RENDER ITEM ============
    const renderItem = useCallback(({ item, index }: { item: any; index: number }) => {
        if (activeTab === 'replies') {
            return (
                <View style={styles.itemContainer}>
                    <CommentHistoryCard
                        matchName={item.matchName}
                        commentText={item.commentText}
                        timestamp={item.timestamp}
                        onPress={() => router.push(`/feed/${item.logId}` as any)}
                    />
                </View>
            );
        }

        // Reviews & Saved both use SocialFeedCard
        return (
            <View style={styles.itemContainer}>
                <SocialFeedCard
                    post={item}
                    onLike={toggleLike}
                    onSave={toggleSave}
                />
            </View>
        );
    }, [activeTab, toggleLike, toggleSave]);

    // ============ RENDER EMPTY ============
    const renderEmpty = () => (
        <EmptyState type={activeTab} />
    );

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* HEADER */}
                <View style={styles.header}>
                    <View style={styles.headerButton} />
                    <Text style={styles.headerTitle}>Profile</Text>
                    <TouchableOpacity
                        style={styles.headerButton}
                        onPress={() => router.push('/profile/settings' as any)}
                    >
                        <SettingsIcon />
                    </TouchableOpacity>
                </View>

                {/* SECTION LIST */}
                <SectionList
                    sections={sections}
                    keyExtractor={(item, index) => item.id || `item-${index}`}
                    ListHeaderComponent={renderListHeader}
                    renderSectionHeader={renderSectionHeader}
                    renderItem={renderItem}
                    ListEmptyComponent={renderEmpty}
                    stickySectionHeadersEnabled={true}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    removeClippedSubviews={true}
                    initialNumToRender={5}
                    maxToRenderPerBatch={5}
                    windowSize={5}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={COLORS.accent}
                            colors={[COLORS.accent]}
                        />
                    }
                />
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
    headerButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.textWhite,
    },

    // LIST
    listContent: {
        paddingBottom: 120,
    },
    headerContent: {
        paddingBottom: 8,
    },

    // AVATAR SECTION
    avatarSection: {
        alignItems: 'center',
        paddingVertical: 24,
    },
    avatarRing: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 3,
        borderColor: COLORS.textGray,
        padding: 3,
        marginBottom: 14,
    },
    avatar: {
        width: '100%',
        height: '100%',
        borderRadius: 50,
    },
    displayName: {
        fontSize: 22,
        fontWeight: '700',
        color: COLORS.textWhite,
        marginBottom: 4,
    },
    username: {
        fontSize: 15,
        fontWeight: '400',
        color: COLORS.textGray,
        marginBottom: 8,
    },
    bio: {
        fontSize: 14,
        color: COLORS.textGray,
        textAlign: 'center',
        marginBottom: 16,
        paddingHorizontal: 32,
        lineHeight: 20,
    },
    followRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
    },
    followItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    followNumber: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.textWhite,
    },
    followLabel: {
        fontSize: 10,
        color: COLORS.textMuted,
        fontWeight: '500',
        letterSpacing: 0.5,
    },
    followDivider: {
        width: 1,
        height: 20,
        backgroundColor: COLORS.borderLight,
    },

    // DASHBOARD CARD
    dashboardCard: {
        backgroundColor: COLORS.card,
        marginHorizontal: 16,
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 16,
    },

    // BADGES SECTION (Horizontal)
    badgesSection: {
        marginTop: 16,
        marginBottom: 8,
    },
    badgesHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        marginBottom: 12,
    },
    badgesSectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    badgesScrollContent: {
        paddingHorizontal: 16,
        gap: 10,
    },
    noBadgesText: {
        fontSize: 13,
        color: COLORS.textMuted,
        paddingHorizontal: 16,
        fontStyle: 'italic',
    },
    badgePill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2C2C2E',
        borderRadius: 20,
        paddingVertical: 8,
        paddingHorizontal: 12,
        gap: 8,
        borderWidth: 1,
    },
    badgePillIcon: {
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
    },
    badgePillEmoji: {
        fontSize: 16,
    },
    badgePillName: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.textWhite,
        maxWidth: 100,
    },
    statsRow: {
        flexDirection: 'row',
        gap: 8,
    },
    statBox: {
        flex: 1,
        backgroundColor: COLORS.cardLight,
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    statRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 4,
    },
    statIconBg: {
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: COLORS.accentLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    statValue: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.textWhite,
    },
    statLabel: {
        fontSize: 9,
        color: COLORS.textMuted,
        fontWeight: '500',
    },

    // TAB BAR (Sticky)
    tabBarContainer: {
        backgroundColor: COLORS.background,
        paddingTop: 16,
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    tabBar: {
        flexDirection: 'row',
        marginHorizontal: 16,
        backgroundColor: COLORS.card,
        borderRadius: 12,
        padding: 4,
    },
    tabItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        borderRadius: 10,
        position: 'relative',
    },
    tabItemActive: {
        backgroundColor: COLORS.cardLight,
    },
    tabText: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.textGray,
    },
    tabTextActive: {
        color: COLORS.textWhite,
    },
    tabIndicator: {
        position: 'absolute',
        bottom: 2,
        left: '25%',
        right: '25%',
        height: 2,
        backgroundColor: COLORS.tabIndicator,
        borderRadius: 1,
    },

    // CONTENT ITEMS
    itemContainer: {
        paddingHorizontal: 16,
        paddingTop: 12,
    },

    // EMPTY STATE
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        paddingHorizontal: 40,
    },
    emptyIconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: COLORS.cardLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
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
        textAlign: 'center',
        lineHeight: 18,
    },
});
