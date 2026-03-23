// MatchDay - Public User Profile Screen
// IDENTICAL layout to private profile.tsx

import React, { useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    TouchableOpacity,
    SectionList,
    SectionListData,
    ActivityIndicator,
    RefreshControl,
    Dimensions,
    Platform,
    FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import Svg, { Path, Circle as SvgCircle } from 'react-native-svg';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../providers/AuthProvider';
import { useSocial } from '../../../hooks/useSocial';
import * as Haptics from 'expo-haptics';
import { BADGE_DEF, getBadgeById, BadgeDef } from '../../../lib/badges';
import { Avatar } from '../../../components/shared/Avatar';

const { width } = Dimensions.get('window');

// ============ COLORS (matching profile.tsx exactly) ============
const COLORS = {
    background: '#121212',
    card: '#1E1E1E',
    cardLight: '#2A2A2A',
    accent: '#30D158',
    accentPink: '#E91E8C',
    accentLight: 'rgba(233, 30, 140, 0.15)',
    primary: '#4C7F49',
    textWhite: '#FFFFFF',
    textGray: '#8E8E93',
    textMuted: '#6E6E73',
    border: 'rgba(255,255,255,0.08)',
    borderLight: 'rgba(255,255,255,0.12)',
    tabIndicator: '#30D158',
};

// ============ TYPES ============
interface UserProfile {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
    bio: string | null;
    matches_watched_count: number;
    average_rating: number;
    badges: string[];
}

interface MatchLog {
    id: string;
    home_team: string;
    away_team: string;
    score_home: number | null;
    score_away: number | null;
    match_date: string;
    full_date: string;
    league: string;
    logo_home: string | null;
    logo_away: string | null;
    rating: number;
    notes: string | null;
    viewing_context: string;
}

type TabType = 'reviews' | 'replies' | 'saved';

// ============ ICONS (matching profile.tsx) ============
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
        <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke={COLORS.accent} strokeWidth={1.5} />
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
        <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke={COLORS.textGray} strokeWidth={1.5} strokeLinecap="round" />
        <Path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke={COLORS.textGray} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
);

const MessageIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z" stroke={COLORS.textGray} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const BookmarkIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2v16z" stroke={COLORS.textGray} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const CalendarIcon = () => (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
        <Path d="M19 4H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zM16 2v4M8 2v4M3 10h18" stroke={COLORS.textGray} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
);

// ============ STAT BOX (matching profile.tsx) ============
const StatBox = ({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) => (
    <View style={styles.statBox}>
        <View style={styles.statRow}>
            <View style={styles.statIconBg}>{icon}</View>
            <Text style={styles.statValue}>{value}</Text>
        </View>
        <Text style={styles.statLabel}>{label}</Text>
    </View>
);

// ============ MATCH CARD (Reviews) ============
const MatchCard = ({ match }: { match: MatchLog }) => (
    <View style={styles.matchCard}>
        <View style={styles.matchHeader}>
            <Text style={styles.matchLeague} numberOfLines={1}>{match.league}</Text>
            <View style={styles.matchRating}>
                <Text style={styles.matchRatingIcon}>⭐</Text>
                <Text style={styles.matchRatingText}>{match.rating}</Text>
            </View>
        </View>
        <View style={styles.matchTeams}>
            <View style={styles.matchTeam}>
                {match.logo_home && <Image source={{ uri: match.logo_home }} style={styles.matchLogo} />}
                <Text style={styles.matchTeamName} numberOfLines={1}>{match.home_team}</Text>
            </View>
            <Text style={styles.matchScore}>
                {match.score_home ?? '-'} - {match.score_away ?? '-'}
            </Text>
            <View style={styles.matchTeam}>
                {match.logo_away && <Image source={{ uri: match.logo_away }} style={styles.matchLogo} />}
                <Text style={styles.matchTeamName} numberOfLines={1}>{match.away_team}</Text>
            </View>
        </View>
        <View style={styles.matchFooter}>
            <CalendarIcon />
            <Text style={styles.matchDate}>{match.full_date}</Text>
            <Text style={styles.matchContext}>{match.viewing_context === 'stadium' ? '🏟️' : '📺'}</Text>
        </View>
        {match.notes && <Text style={styles.matchNotes} numberOfLines={2}>"{match.notes}"</Text>}
    </View>
);

// ============ EMPTY STATE ============
const EmptyState = ({ type }: { type: TabType }) => {
    const config = {
        reviews: { icon: <EditIcon />, text: 'No reviews yet', subtext: 'This user hasn\'t logged any matches' },
        replies: { icon: <MessageIcon />, text: 'No replies', subtext: 'This user\'s replies are private' },
        saved: { icon: <BookmarkIcon />, text: 'Private', subtext: 'Saved posts are not visible to others' },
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
export default function PublicUserProfileScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { user: currentUser } = useAuth();
    const { followUser, unfollowUser, checkIsFollowing, getSocialStats } = useSocial();

    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [matches, setMatches] = useState<MatchLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);
    const [followersCount, setFollowersCount] = useState(0);
    const [followingCount, setFollowingCount] = useState(0);
    const [activeTab, setActiveTab] = useState<TabType>('reviews');

    // ========== FETCH DATA ==========
    const fetchData = useCallback(async () => {
        if (!id) return;

        try {
            const { data: profileData } = await supabase.from('profiles').select('*').eq('id', id).single();
            if (profileData) setProfile(profileData);

            const { data: logsData } = await supabase.from('logs').select('*').eq('user_id', id).order('match_date', { ascending: false }).limit(20);
            setMatches(logsData || []);

            const following = await checkIsFollowing(id);
            setIsFollowing(following);

            const stats = await getSocialStats(id);
            setFollowersCount(stats.followersCount);
            setFollowingCount(stats.followingCount);
        } catch (error) {
            console.error('[PublicProfile] Fetch error:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [id, checkIsFollowing, getSocialStats]);

    // Refetch data whenever this screen is focused
    useFocusEffect(
        useCallback(() => {
            fetchData();
        }, [fetchData])
    );

    const onRefresh = useCallback(async () => { setRefreshing(true); await fetchData(); }, [fetchData]);

    // ========== FOLLOW/UNFOLLOW ==========
    const handleToggleFollow = async () => {
        if (!id || followLoading) return;
        setFollowLoading(true);
        const wasFollowing = isFollowing;
        setIsFollowing(!wasFollowing);
        setFollowersCount((prev) => wasFollowing ? prev - 1 : prev + 1);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        try {
            const result = wasFollowing ? await unfollowUser(id) : await followUser(id);
            if (!result.success) {
                setIsFollowing(wasFollowing);
                setFollowersCount((prev) => wasFollowing ? prev + 1 : prev - 1);
            }
        } catch {
            setIsFollowing(wasFollowing);
            setFollowersCount((prev) => wasFollowing ? prev + 1 : prev - 1);
        } finally {
            setFollowLoading(false);
        }
    };

    // Get tab data
    const getTabData = useCallback(() => {
        if (activeTab === 'reviews') return matches;
        return []; // Replies and Saved are private
    }, [activeTab, matches]);

    const sections = useMemo(() => [{ title: activeTab, data: getTabData() }], [activeTab, getTabData]);

    // ========== RENDER HEADER ==========
    const renderListHeader = () => (
        <View style={styles.headerContent}>
            {/* AVATAR SECTION */}
            <View style={styles.avatarSection}>
                <View style={styles.avatarRing}>
                    {profile?.avatar_url ? (
                        <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
                    ) : (
                        <View style={[styles.avatar, { justifyContent: 'center', alignItems: 'center' }]}>
                            <Avatar
                                name={profile?.full_name || profile?.username || 'User'}
                                size={88}
                            />
                        </View>
                    )}
                </View>
                <Text style={styles.displayName}>{profile?.full_name || profile?.username || 'Sports Fan'}</Text>
                {profile?.username && <Text style={styles.username}>@{profile.username}</Text>}
                {profile?.bio && <Text style={styles.bio}>{profile.bio}</Text>}

                {/* Follow Button */}
                {currentUser?.id !== id && (
                    <TouchableOpacity
                        style={[styles.followButton, isFollowing && styles.followingButton]}
                        onPress={handleToggleFollow}
                        disabled={followLoading}
                        activeOpacity={0.8}
                    >
                        {followLoading ? (
                            <ActivityIndicator size="small" color={isFollowing ? COLORS.textGray : '#000'} />
                        ) : (
                            <Text style={[styles.followButtonText, isFollowing && styles.followingButtonText]}>
                                {isFollowing ? 'Following' : 'Follow'}
                            </Text>
                        )}
                    </TouchableOpacity>
                )}

                {/* Follow Row */}
                <View style={styles.followRow}>
                    <TouchableOpacity style={styles.followItem} activeOpacity={0.7}>
                        <UsersIcon />
                        <Text style={styles.followNumber}>{followersCount}</Text>
                        <Text style={styles.followLabel}>FOLLOWERS</Text>
                    </TouchableOpacity>
                    <View style={styles.followDivider} />
                    <TouchableOpacity style={styles.followItem} activeOpacity={0.7}>
                        <UserPlusIcon />
                        <Text style={styles.followNumber}>{followingCount}</Text>
                        <Text style={styles.followLabel}>FOLLOWING</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* DASHBOARD CARD (3 boxes) */}
            <View style={styles.dashboardCard}>
                <Text style={styles.sectionTitle}>Dashboard</Text>
                <View style={styles.statsRow}>
                    <StatBox icon={<EyeIcon />} value={profile?.matches_watched_count ?? 0} label="Matches Watched" />
                    <StatBox icon={<StarIcon />} value={Number(profile?.average_rating ?? 0).toFixed(1)} label="Average Rating" />
                    <StatBox icon={<TrophyIcon />} value={(profile?.badges ?? []).length} label="Badges Unlocked" />
                </View>
            </View>

            {/* ROZETLER — Real Badges from Supabase */}
            <View style={styles.badgesSection}>
                <View style={styles.badgesHeader}>
                    <Text style={styles.badgesSectionTitle}>Rozetler</Text>
                </View>
                {(profile?.badges ?? []).length > 0 ? (
                    <FlatList
                        data={(profile?.badges ?? []).map(getBadgeById).filter((b): b is BadgeDef => b !== undefined)}
                        keyExtractor={(item) => item.id}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.badgesScrollContent}
                        renderItem={({ item }) => (
                            <View style={[styles.badgePill, { borderColor: item.color + '60' }]}>
                                <View style={[styles.badgePillIcon, { backgroundColor: item.color + '25' }]}>
                                    <Text style={styles.badgePillEmoji}>{item.icon}</Text>
                                </View>
                                <Text style={styles.badgePillName} numberOfLines={1}>{item.name}</Text>
                            </View>
                        )}
                    />
                ) : (
                    <Text style={styles.noBadgesText}>Henüz rozet kazanılmadı</Text>
                )}
            </View>
        </View>
    );

    // ========== RENDER SECTION HEADER (TAB BAR) ==========
    const renderSectionHeader = () => (
        <View style={styles.tabBarContainer}>
            <View style={styles.tabBar}>
                <TouchableOpacity
                    style={[styles.tabItem, activeTab === 'reviews' && styles.tabItemActive]}
                    onPress={() => setActiveTab('reviews')}
                    activeOpacity={0.7}
                >
                    <EditIcon />
                    <Text style={[styles.tabText, activeTab === 'reviews' && styles.tabTextActive]}>Reviews</Text>
                    {activeTab === 'reviews' && <View style={styles.tabIndicator} />}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.tabItem, activeTab === 'replies' && styles.tabItemActive]}
                    onPress={() => setActiveTab('replies')}
                    activeOpacity={0.7}
                >
                    <MessageIcon />
                    <Text style={[styles.tabText, activeTab === 'replies' && styles.tabTextActive]}>Replies</Text>
                    {activeTab === 'replies' && <View style={styles.tabIndicator} />}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.tabItem, activeTab === 'saved' && styles.tabItemActive]}
                    onPress={() => setActiveTab('saved')}
                    activeOpacity={0.7}
                >
                    <BookmarkIcon />
                    <Text style={[styles.tabText, activeTab === 'saved' && styles.tabTextActive]}>Saved</Text>
                    {activeTab === 'saved' && <View style={styles.tabIndicator} />}
                </TouchableOpacity>
            </View>
        </View>
    );

    // ========== RENDER ITEM ==========
    const renderItem = ({ item }: { item: any }) => {
        if (activeTab === 'reviews') {
            return <View style={styles.itemContainer}><MatchCard match={item} /></View>;
        }
        return null;
    };

    // ========== LOADING STATE ==========
    if (loading) {
        return (
            <View style={styles.container}>
                <SafeAreaView style={styles.safeArea} edges={['top']}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}><BackIcon /></TouchableOpacity>
                        <Text style={styles.headerTitle}>Profile</Text>
                        <View style={styles.headerSpacer} />
                    </View>
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={COLORS.accent} />
                        <Text style={styles.loadingText}>Loading profile...</Text>
                    </View>
                </SafeAreaView>
            </View>
        );
    }

    // ========== MAIN RENDER ==========
    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}><BackIcon /></TouchableOpacity>
                    <Text style={styles.headerTitle}>{profile?.username ? `@${profile.username}` : 'Profile'}</Text>
                    <View style={styles.headerSpacer} />
                </View>

                {/* SectionList with Sticky Tab Bar */}
                <SectionList
                    sections={sections}
                    keyExtractor={(item, index) => item.id || index.toString()}
                    ListHeaderComponent={renderListHeader}
                    renderSectionHeader={renderSectionHeader}
                    renderItem={renderItem}
                    stickySectionHeadersEnabled={true}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />}
                    ListEmptyComponent={() => <EmptyState type={activeTab} />}
                />
            </SafeAreaView>
        </View>
    );
}

// ============ STYLES ============
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    safeArea: { flex: 1 },

    // HEADER
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
    headerButton: { padding: 8 },
    headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.textWhite },
    headerSpacer: { width: 40 },

    // LOADING
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
    loadingText: { fontSize: 14, color: COLORS.textGray },

    // LIST
    listContent: { paddingBottom: 120 },
    headerContent: { paddingBottom: 8 },
    itemContainer: { marginHorizontal: 16, marginBottom: 8 },

    // AVATAR SECTION
    avatarSection: { alignItems: 'center', paddingVertical: 24 },
    avatarRing: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: COLORS.textGray, padding: 3, marginBottom: 14 },
    avatar: { width: '100%', height: '100%', borderRadius: 50 },
    displayName: { fontSize: 22, fontWeight: '700', color: COLORS.textWhite, marginBottom: 4 },
    username: { fontSize: 15, fontWeight: '400', color: COLORS.textGray, marginBottom: 8 },
    bio: { fontSize: 14, color: COLORS.textGray, textAlign: 'center', marginBottom: 16, paddingHorizontal: 32, lineHeight: 20 },
    followButton: { backgroundColor: COLORS.accent, paddingHorizontal: 32, paddingVertical: 12, borderRadius: 24, marginBottom: 20, minWidth: 120, alignItems: 'center' },
    followingButton: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: COLORS.textGray },
    followButtonText: { fontSize: 15, fontWeight: '600', color: '#000' },
    followingButtonText: { color: COLORS.textGray },
    followRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
    followItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    followNumber: { fontSize: 16, fontWeight: '700', color: COLORS.textWhite },
    followLabel: { fontSize: 10, color: COLORS.textMuted, fontWeight: '500', letterSpacing: 0.5 },
    followDivider: { width: 1, height: 20, backgroundColor: COLORS.borderLight },

    // DASHBOARD CARD
    dashboardCard: { backgroundColor: COLORS.card, marginHorizontal: 16, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: COLORS.border },
    sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textWhite, marginBottom: 16 },
    statsRow: { flexDirection: 'row', gap: 8 },
    statBox: { flex: 1, backgroundColor: COLORS.cardLight, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 10, borderWidth: 1, borderColor: COLORS.border },
    statRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
    statIconBg: { width: 28, height: 28, borderRadius: 8, backgroundColor: COLORS.accentLight, justifyContent: 'center', alignItems: 'center' },
    statValue: { fontSize: 20, fontWeight: '700', color: COLORS.textWhite },
    statLabel: { fontSize: 9, color: COLORS.textMuted, fontWeight: '500' },

    // TAB BAR
    tabBarContainer: { backgroundColor: COLORS.background, paddingTop: 16, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
    tabBar: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: COLORS.card, borderRadius: 12, padding: 4 },
    tabItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 8, position: 'relative' },
    tabItemActive: { backgroundColor: COLORS.cardLight },
    tabText: { fontSize: 12, fontWeight: '500', color: COLORS.textGray },
    tabTextActive: { color: COLORS.textWhite },
    tabIndicator: { position: 'absolute', bottom: 2, width: '40%', height: 2, backgroundColor: COLORS.tabIndicator, borderRadius: 1 },

    // MATCH CARD
    matchCard: { backgroundColor: COLORS.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border },
    matchHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    matchLeague: { fontSize: 12, color: COLORS.accent, fontWeight: '600', flex: 1 },
    matchRating: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    matchRatingIcon: { fontSize: 14 },
    matchRatingText: { fontSize: 14, fontWeight: '600', color: COLORS.accent },
    matchTeams: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
    matchTeam: { flex: 1, alignItems: 'center', gap: 6 },
    matchLogo: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.cardLight },
    matchTeamName: { fontSize: 11, color: COLORS.textWhite, fontWeight: '500', textAlign: 'center' },
    matchScore: { fontSize: 18, fontWeight: '700', color: COLORS.textWhite, paddingHorizontal: 12 },
    matchFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    matchDate: { fontSize: 12, color: COLORS.textGray },
    matchContext: { fontSize: 12 },
    matchNotes: { marginTop: 10, fontSize: 12, color: COLORS.textGray, fontStyle: 'italic', textAlign: 'center' },

    // EMPTY STATE
    emptyState: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 20 },
    emptyIconContainer: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.cardLight, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    emptyText: { fontSize: 16, fontWeight: '600', color: COLORS.textWhite, marginBottom: 8 },
    emptySubtext: { fontSize: 14, color: COLORS.textMuted, textAlign: 'center' },

    // BADGES
    badgesSection: { marginTop: 16, marginBottom: 8 },
    badgesHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 12 },
    badgesSectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textWhite },
    badgesScrollContent: { paddingHorizontal: 16, gap: 10 },
    noBadgesText: { fontSize: 13, color: COLORS.textMuted, paddingHorizontal: 16, fontStyle: 'italic' },
    badgePill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2C2C2E', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 12, gap: 8, borderWidth: 1 },
    badgePillIcon: { width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
    badgePillEmoji: { fontSize: 16 },
    badgePillName: { fontSize: 13, fontWeight: '600', color: COLORS.textWhite, maxWidth: 100 },
});
