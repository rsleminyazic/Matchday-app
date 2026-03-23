// MatchDay - Home Screen
// Complete layout with Highlights, Community Picks, and My Matches

import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    Dimensions,
    Platform,
    Modal,
    TextInput,
    ImageBackground,
    ActivityIndicator,
    FlatList,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle as SvgCircle, Rect } from 'react-native-svg';
import { useMatchStore, SavedMatch } from '../../stores/matchStore';
import { useFeedStore } from '../../stores/feedStore';
import UpcomingHighlights from '../../components/UpcomingHighlights';
import { router } from 'expo-router';
import { getFixturesByDate, FootballMatch } from '../../services/apiFootball';
import { useFeedLogic } from '../../hooks/useFeedLogic';
import { useAuth } from '../../providers/AuthProvider';
import { useNotificationStore } from '../../stores/notificationStore';
import { Avatar } from '../../components/shared/Avatar';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 60) / 2.3;

// Stadium background image
const stadiumBg = require('../../assets/stadium-bg.jpg');

// ============ COLORS ============
const COLORS = {
    primary: '#4C7F49',
    background: '#0D0D0D',
    card: '#1A1A1A',
    cardDark: '#1E1E1E',
    textWhite: '#FFFFFF',
    textGray: '#888888',
    border: 'rgba(255,255,255,0.08)',
};

// ============ ICONS ============

const BellIcon = () => (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
            d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"
            stroke="#888"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <Path
            d="M13.73 21a2 2 0 0 1-3.46 0"
            stroke="#888"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

const HeaderAvatar = ({ avatarUrl, name }: { avatarUrl?: string | null; name?: string }) => (
    <View style={styles.avatarCircle}>
        {avatarUrl ? (
            <Image
                source={{ uri: avatarUrl }}
                style={styles.avatarImage}
            />
        ) : (
            <Avatar name={name || 'User'} size={40} />
        )}
    </View>
);

const CalendarIcon = () => (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="4" width="18" height="18" rx="2" stroke="#888" strokeWidth={1.5} />
        <Path d="M16 2V6" stroke="#888" strokeWidth={1.5} strokeLinecap="round" />
        <Path d="M8 2V6" stroke="#888" strokeWidth={1.5} strokeLinecap="round" />
        <Path d="M3 10H21" stroke="#888" strokeWidth={1.5} />
    </Svg>
);

const EmptyIcon = () => (
    <Svg width={64} height={64} viewBox="0 0 24 24" fill="none">
        <SvgCircle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.15)" strokeWidth={1.5} />
        <Path d="M12 8V12L15 15" stroke="rgba(255,255,255,0.15)" strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
);

const PencilIcon = () => (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
        <Path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" stroke="#888" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M18.5 2.50001C18.8978 2.10219 19.4374 1.87869 20 1.87869C20.5626 1.87869 21.1022 2.10219 21.5 2.50001C21.8978 2.89784 22.1213 3.4374 22.1213 4.00001C22.1213 4.56262 21.8978 5.10219 21.5 5.50001L12 15L8 16L9 12L18.5 2.50001Z" stroke="#888" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

// ============ STAR RATING ============
const StarRating = ({ rating, showText = true }: { rating: number; showText?: boolean }) => (
    <View style={styles.starRow}>
        {[1, 2, 3, 4, 5].map((star) => (
            <Svg key={star} width={14} height={14} viewBox="0 0 24 24">
                <Path
                    d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                    fill={star <= rating ? '#FFB800' : '#333'}
                    stroke={star <= rating ? '#FFB800' : '#444'}
                    strokeWidth={1}
                />
            </Svg>
        ))}
        {showText && <Text style={styles.ratingText}>{rating.toFixed(1)}/5.0</Text>}
    </View>
);

// ============ TEAM LOGO ============
const TeamLogo = ({ letter, color, size = 36, uri }: { letter: string; color: string; size?: number; uri?: string }) => {
    if (uri) {
        return (
            <Image
                source={{ uri }}
                style={[styles.teamLogoImage, { width: size, height: size, borderRadius: size / 2 }]}
                resizeMode="contain"
            />
        );
    }
    return (
        <View style={[styles.teamLogo, { backgroundColor: color, width: size, height: size, borderRadius: size / 2 }]}>
            <Text style={[styles.teamLogoText, { fontSize: size * 0.4 }]}>{letter}</Text>
        </View>
    );
};

// ============ INTERACTIVE STAR ICON ============
const InteractiveStarIcon = ({ filled, onPress }: { filled: boolean; onPress: () => void }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        <Svg width={32} height={32} viewBox="0 0 24 24">
            <Path
                d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                fill={filled ? '#FFB800' : '#333'}
                stroke={filled ? '#FFB800' : '#444'}
                strokeWidth={1.5}
                strokeLinejoin="round"
            />
        </Svg>
    </TouchableOpacity>
);

// ============ HIGHLIGHT CARD ============
const HighlightCard = ({ sport, team1, team2, date, color1, color2 }: {
    sport: string; team1: string; team2: string; date: string; color1: string; color2: string;
}) => (
    <TouchableOpacity style={styles.highlightCard} activeOpacity={0.8}>
        <View style={styles.highlightLogos}>
            <TeamLogo letter={team1[0]} color={color1} size={32} />
            <TeamLogo letter={team2[0]} color={color2} size={32} />
        </View>
        <Text style={styles.highlightSport}>{sport}:</Text>
        <Text style={styles.highlightMatch}>{team1} vs. {team2}</Text>
        <Text style={styles.highlightDate}>{date}</Text>
    </TouchableOpacity>
);

// ============ COMMUNITY CARD ============
interface CommunityCardProps {
    title: string;
    rating: number;
    description: string;
    avatarUrl?: string | null;
    userName?: string;
}

const CommunityCard = ({ title, rating, description, avatarUrl, userName }: CommunityCardProps) => (
    <TouchableOpacity style={styles.communityCard} activeOpacity={0.8}>
        <Avatar uri={avatarUrl} name={userName || 'User'} size={48} />
        <View style={styles.communityContent}>
            <Text style={styles.communityTitle}>{title}</Text>
            <StarRating rating={rating} />
            <Text style={styles.communityDesc} numberOfLines={2}>{description}</Text>
        </View>
    </TouchableOpacity>
);

// ============ SAVED MATCH CARD ============
const SavedMatchCard = ({ match, onEdit }: { match: SavedMatch; onEdit: (match: SavedMatch) => void }) => (
    <ImageBackground
        source={stadiumBg}
        style={styles.savedMatchCard}
        imageStyle={styles.savedMatchCardImage}
        resizeMode="cover"
    >
        <View style={styles.savedMatchOverlay}>
            {/* Header */}
            <View style={styles.savedMatchHeader}>
                <View style={styles.savedMatchLeague}>
                    <Text style={styles.savedMatchLeagueText}>{match.league}</Text>
                </View>
                <View style={styles.savedMatchHeaderRight}>
                    <StarRating rating={match.rating} showText={false} />
                    <TouchableOpacity style={styles.editButton} onPress={() => onEdit(match)} activeOpacity={0.7}>
                        <PencilIcon />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Teams */}
            <View style={styles.savedMatchTeams}>
                <View style={styles.savedMatchTeam}>
                    <TeamLogo letter={match.homeTeam[0]} color="#3B82F6" size={40} uri={match.logoHome} />
                    <Text style={styles.savedMatchTeamName} numberOfLines={1}>{match.homeTeam}</Text>
                </View>
                <View style={styles.savedMatchScore}>
                    <Text style={styles.savedMatchScoreText}>{match.scoreHome} - {match.scoreAway}</Text>
                </View>
                <View style={styles.savedMatchTeam}>
                    <TeamLogo letter={match.awayTeam[0]} color="#EF4444" size={40} uri={match.logoAway} />
                    <Text style={styles.savedMatchTeamName} numberOfLines={1}>{match.awayTeam}</Text>
                </View>
            </View>

            {/* Date & Context */}
            <View style={styles.savedMatchFooter}>
                <View style={styles.savedMatchDatePill}>
                    <CalendarIcon />
                    <Text style={styles.savedMatchDateText}>{match.fullDate}</Text>
                </View>
                <View style={styles.savedMatchContextPill}>
                    <Text style={styles.savedMatchContextText}>
                        {match.viewingContext === 'stadium' ? '🏟️ Stadium' : '📺 Screen'}
                    </Text>
                </View>
            </View>

            {/* Notes */}
            {match.notes ? (
                <Text style={styles.savedMatchNotes} numberOfLines={2}>"{match.notes}"</Text>
            ) : null}
        </View>
    </ImageBackground>
);

// ============ MAIN SCREEN ============
export default function HomeScreen() {
    const matches = useMatchStore((state) => state.matches);
    const updateMatch = useMatchStore((state) => state.updateMatch);
    const removeMatch = useMatchStore((state) => state.removeMatch);
    const fetchLogs = useMatchStore((state) => state.fetchLogs);
    const isLoading = useMatchStore((state) => state.isLoading);
    const removePostByMatchId = useFeedStore((state) => state.removePostByMatchId);

    // Notifications
    const { user, profile } = useAuth();
    const unreadCount = useNotificationStore((s) => s.unreadCount);
    const loadUnreadCount = useNotificationStore((s) => s.loadUnreadCount);
    const subscribeToNotifications = useNotificationStore((s) => s.subscribeToNotifications);
    const unsubscribe = useNotificationStore((s) => s.unsubscribe);

    // Date filter state
    const [selectedDateFilter, setSelectedDateFilter] = useState<'yesterday' | 'today' | 'tomorrow'>('today');
    const [topMatches, setTopMatches] = useState<FootballMatch[]>([]);
    const [topMatchesLoading, setTopMatchesLoading] = useState(false);

    // Helper to get date string in YYYY-MM-DD format
    const getDateString = (offset: number): string => {
        const date = new Date();
        date.setDate(date.getDate() + offset);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    // Fetch logs from Supabase on mount
    useEffect(() => {
        fetchLogs();
    }, []);

    // Load unread count & subscribe to real-time notifications
    useEffect(() => {
        if (user?.id) {
            loadUnreadCount(user.id);
            subscribeToNotifications(user.id);
        }
        return () => {
            unsubscribe();
        };
    }, [user?.id]);

    // Fetch top matches when date filter changes
    useEffect(() => {
        // Create abort controller to cancel previous requests
        const abortController = new AbortController();
        let isCancelled = false;

        const fetchTopMatches = async () => {
            setTopMatchesLoading(true);
            try {
                let dateOffset = 0;
                if (selectedDateFilter === 'yesterday') dateOffset = -1;
                else if (selectedDateFilter === 'tomorrow') dateOffset = 1;

                const dateString = getDateString(dateOffset);
                const matches = await getFixturesByDate(dateString, abortController.signal);

                // Only update state if request wasn't cancelled
                if (!isCancelled) {
                    setTopMatches(matches);
                }
            } catch (error: any) {
                // Ignore abort errors
                if (error?.name === 'AbortError') {
                    console.log('Request cancelled - date filter changed');
                    return;
                }
                console.error('Error fetching top matches:', error);
                if (!isCancelled) {
                    setTopMatches([]);
                }
            } finally {
                if (!isCancelled) {
                    setTopMatchesLoading(false);
                }
            }
        };

        fetchTopMatches();

        // Cleanup: cancel request when filter changes or component unmounts
        return () => {
            isCancelled = true;
            abortController.abort();
        };
    }, [selectedDateFilter]);

    // Edit modal state
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editingMatch, setEditingMatch] = useState<SavedMatch | null>(null);
    const [editRating, setEditRating] = useState(0);
    const [editNotes, setEditNotes] = useState('');

    // Open edit modal
    const handleEdit = (match: SavedMatch) => {
        setEditingMatch(match);
        setEditRating(match.rating);
        setEditNotes(match.notes);
        setEditModalVisible(true);
    };

    // Save edit
    const handleSaveEdit = () => {
        if (editingMatch) {
            updateMatch(editingMatch.id, editRating, editNotes);
            setEditModalVisible(false);
            setEditingMatch(null);
        }
    };

    // Close edit modal
    const handleCloseEdit = () => {
        setEditModalVisible(false);
        setEditingMatch(null);
    };

    // Delete match with confirmation
    const handleDelete = () => {
        if (!editingMatch) return;

        Alert.alert(
            'Delete Log?',
            'Are you sure you want to remove this match from your diary? This cannot be undone.',
            [
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        // Remove from feedStore FIRST (uses apiId)
                        removePostByMatchId(editingMatch.apiId);
                        // Then remove from matchStore
                        await removeMatch(editingMatch.id);
                        setEditModalVisible(false);
                        setEditingMatch(null);
                        Alert.alert('Deleted', 'Match removed from your diary.');
                    },
                },
            ]
        );
    };
    // Feed data from Supabase
    const { feed, isLoading: feedLoading } = useFeedLogic();
    const communityPicks = feed.slice(0, 2);

    // Render a single top match card
    const renderTopMatchCard = (match: FootballMatch) => (
        <View key={match.apiId} style={styles.topMatchCard}>
            <View style={styles.topMatchHeader}>
                <Text style={styles.topMatchLeague} numberOfLines={1}>{match.league}</Text>
                <Text style={styles.topMatchTime}>{match.time || match.statusDisplay}</Text>
            </View>
            <View style={styles.topMatchTeams}>
                <View style={styles.topMatchTeam}>
                    <Image source={{ uri: match.logoHome }} style={styles.topMatchLogo} />
                    <Text style={styles.topMatchTeamName} numberOfLines={1}>{match.homeTeam}</Text>
                </View>
                <View style={styles.topMatchScoreContainer}>
                    {match.scoreHome !== null && match.scoreAway !== null ? (
                        <Text style={styles.topMatchScore}>{match.scoreHome} - {match.scoreAway}</Text>
                    ) : (
                        <Text style={styles.topMatchVs}>VS</Text>
                    )}
                </View>
                <View style={styles.topMatchTeam}>
                    <Image source={{ uri: match.logoAway }} style={styles.topMatchLogo} />
                    <Text style={styles.topMatchTeamName} numberOfLines={1}>{match.awayTeam}</Text>
                </View>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {/* ===== HEADER ===== */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>My Sports Diary</Text>
                    <View style={styles.headerRight}>
                        <TouchableOpacity style={styles.searchButton} onPress={() => router.push('/notifications' as any)}>
                            <BellIcon />
                            {unreadCount > 0 && (
                                <View style={styles.bellBadge} />
                            )}
                        </TouchableOpacity>
                        <HeaderAvatar avatarUrl={profile?.avatar_url} name={profile?.full_name || profile?.username || undefined} />
                    </View>
                </View>

                {/* ===== UPCOMING HIGHLIGHTS - LIVE FROM API ===== */}
                <UpcomingHighlights />

                {/* ===== TOP MATCHES WITH DATE FILTER ===== */}
                <View style={styles.topMatchesSection}>
                    <Text style={styles.sectionTitle}>Top Matches</Text>

                    {/* Date Filter Segment */}
                    <View style={styles.dateFilterContainer}>
                        <TouchableOpacity
                            style={[styles.dateFilterButton, selectedDateFilter === 'yesterday' && styles.dateFilterButtonActive]}
                            onPress={() => setSelectedDateFilter('yesterday')}
                        >
                            <Text style={[styles.dateFilterText, selectedDateFilter === 'yesterday' && styles.dateFilterTextActive]}>
                                Yesterday
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.dateFilterButton, selectedDateFilter === 'today' && styles.dateFilterButtonActive]}
                            onPress={() => setSelectedDateFilter('today')}
                        >
                            <Text style={[styles.dateFilterText, selectedDateFilter === 'today' && styles.dateFilterTextActive]}>
                                Today
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.dateFilterButton, selectedDateFilter === 'tomorrow' && styles.dateFilterButtonActive]}
                            onPress={() => setSelectedDateFilter('tomorrow')}
                        >
                            <Text style={[styles.dateFilterText, selectedDateFilter === 'tomorrow' && styles.dateFilterTextActive]}>
                                Tomorrow
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Top Matches List */}
                    {topMatchesLoading ? (
                        <View style={styles.topMatchesLoading}>
                            <ActivityIndicator size="small" color={COLORS.primary} />
                            <Text style={styles.topMatchesLoadingText}>Loading matches...</Text>
                        </View>
                    ) : topMatches.length === 0 ? (
                        <View style={styles.topMatchesEmpty}>
                            <Text style={styles.topMatchesEmptyText}>No matches scheduled</Text>
                        </View>
                    ) : (
                        topMatches.slice(0, 5).map(renderTopMatchCard)
                    )}
                </View>

                {/* ===== COMMUNITY PICKS ===== */}
                <TouchableOpacity
                    style={styles.sectionHeader}
                    onPress={() => router.push('/feed')}
                    activeOpacity={0.7}
                >
                    <Text style={styles.sectionTitle}>Community Picks</Text>
                    <View style={styles.seeAllButton}>
                        <Text style={styles.seeAllText}>See All</Text>
                        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                            <Path d="M9 18l6-6-6-6" stroke="#888" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                        </Svg>
                    </View>
                </TouchableOpacity>
                {feedLoading && communityPicks.length === 0 ? (
                    <View style={styles.communityLoading}>
                        <ActivityIndicator size="small" color={COLORS.primary} />
                        <Text style={styles.topMatchesLoadingText}>Loading feed...</Text>
                    </View>
                ) : communityPicks.length === 0 ? (
                    <View style={styles.feedEmptyState}>
                        <Text style={styles.feedEmptyTitle}>Your feed is empty!</Text>
                        <Text style={styles.feedEmptySubtitle}>
                            Follow people or log a match to see posts here.
                        </Text>
                        <View style={styles.feedEmptyButtons}>
                            <TouchableOpacity
                                style={styles.feedEmptyButton}
                                onPress={() => router.push('/search')}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.feedEmptyButtonText}>Find People</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.feedEmptyButton, styles.feedEmptyButtonPrimary]}
                                onPress={() => router.push('/(tabs)/log')}
                                activeOpacity={0.7}
                            >
                                <Text style={[styles.feedEmptyButtonText, styles.feedEmptyButtonTextPrimary]}>Log a Match</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ) : (
                    communityPicks.map((post) => (
                        <TouchableOpacity
                            key={post.id}
                            onPress={() => router.push('/feed')}
                            activeOpacity={0.85}
                        >
                            <CommunityCard
                                title={`${post.match.homeTeam} vs ${post.match.awayTeam}`}
                                rating={post.rating}
                                description={post.review || 'No review yet'}
                                avatarUrl={post.userAvatar}
                                userName={post.userName}
                            />
                        </TouchableOpacity>
                    ))
                )}

                {/* ===== MY MATCHES ===== */}
                <Text style={styles.sectionTitle}>My Matches</Text>

                {isLoading ? (
                    <View style={styles.emptyState}>
                        <ActivityIndicator size="large" color="#4C7F49" />
                        <Text style={styles.emptySubtitle}>Maçlarınız yükleniyor...</Text>
                    </View>
                ) : matches.length === 0 ? (
                    <View style={styles.emptyState}>
                        <EmptyIcon />
                        <Text style={styles.emptyTitle}>No matches yet</Text>
                        <Text style={styles.emptySubtitle}>
                            Start your journey.{'\n'}Log your first match.
                        </Text>
                    </View>
                ) : (
                    matches.map((match) => (
                        <SavedMatchCard key={match.id} match={match} onEdit={handleEdit} />
                    ))
                )}

            </ScrollView>

            {/* ===== EDIT MODAL ===== */}
            <Modal
                visible={editModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={handleCloseEdit}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.editModalContainer}>
                        <Text style={styles.editModalTitle}>Edit Match</Text>

                        {editingMatch && (
                            <Text style={styles.editModalSubtitle}>
                                {editingMatch.homeTeam} vs {editingMatch.awayTeam}
                            </Text>
                        )}

                        {/* Rating */}
                        <Text style={styles.editModalLabel}>Rating</Text>
                        <View style={styles.editStarsRow}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <InteractiveStarIcon
                                    key={star}
                                    filled={star <= editRating}
                                    onPress={() => setEditRating(star)}
                                />
                            ))}
                        </View>

                        {/* Notes */}
                        <Text style={styles.editModalLabel}>Notes</Text>
                        <TextInput
                            style={styles.editNotesInput}
                            placeholder="Your thoughts about this match..."
                            placeholderTextColor="#666"
                            value={editNotes}
                            onChangeText={setEditNotes}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                        />

                        {/* Buttons */}
                        <View style={styles.editModalButtons}>
                            <TouchableOpacity style={styles.cancelButton} onPress={handleCloseEdit}>
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.updateButton} onPress={handleSaveEdit}>
                                <Text style={styles.updateButtonText}>Update</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Delete Button */}
                        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
                            <Text style={styles.deleteButtonText}>Delete Log</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollContent: {
        paddingBottom: 120,
    },

    // HEADER
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: COLORS.textWhite,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    searchButton: {
        padding: 8,
        position: 'relative',
    },
    bellBadge: {
        position: 'absolute',
        top: 6,
        right: 6,
        width: 9,
        height: 9,
        borderRadius: 5,
        backgroundColor: '#FF453A',
        borderWidth: 1.5,
        borderColor: '#0D0D0D',
    },
    avatarCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#333',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
    },

    // SECTION TITLE
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginLeft: 20,
        marginTop: 24,
        marginBottom: 16,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginTop: 24,
        marginBottom: 12,
    },
    seeAllButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    seeAllText: {
        fontSize: 14,
        color: COLORS.textGray,
    },

    // HIGHLIGHT CARDS
    highlightsScroll: {
        paddingLeft: 20,
        paddingRight: 8,
    },
    highlightCard: {
        width: CARD_WIDTH,
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: 14,
        marginRight: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    highlightLogos: {
        flexDirection: 'row',
        marginBottom: 10,
        gap: 6,
    },
    highlightSport: {
        fontSize: 12,
        color: COLORS.textGray,
        marginBottom: 2,
    },
    highlightMatch: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 4,
    },
    highlightDate: {
        fontSize: 12,
        color: '#666',
    },

    // TEAM LOGO
    teamLogo: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    teamLogoText: {
        color: '#FFF',
        fontWeight: '700',
    },
    teamLogoImage: {
        backgroundColor: '#2A2A2A',
    },

    // COMMUNITY CARDS
    communityCard: {
        flexDirection: 'row',
        backgroundColor: COLORS.card,
        marginHorizontal: 20,
        marginBottom: 12,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    communityAvatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#333',
    },
    communityContent: {
        flex: 1,
        marginLeft: 14,
    },
    communityTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 4,
    },
    starRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
        gap: 2,
    },
    ratingText: {
        fontSize: 11,
        color: COLORS.textGray,
        marginLeft: 6,
    },
    communityDesc: {
        fontSize: 13,
        color: '#AAA',
        lineHeight: 18,
    },

    // EMPTY STATE
    emptyState: {
        backgroundColor: COLORS.card,
        marginHorizontal: 20,
        borderRadius: 16,
        padding: 40,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginTop: 16,
    },
    emptySubtitle: {
        fontSize: 14,
        color: COLORS.textGray,
        textAlign: 'center',
        marginTop: 8,
        lineHeight: 20,
    },

    // SAVED MATCH CARD
    savedMatchCard: {
        marginHorizontal: 20,
        marginBottom: 12,
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    savedMatchCardImage: {
        borderRadius: 16,
    },
    savedMatchOverlay: {
        backgroundColor: 'rgba(0,0,0,0.65)',
        padding: 16,
    },
    savedMatchHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    savedMatchLeague: {
        backgroundColor: 'rgba(76, 127, 73, 0.15)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    savedMatchLeagueText: {
        color: COLORS.primary,
        fontSize: 11,
        fontWeight: '600',
    },
    savedMatchTeams: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    savedMatchTeam: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
    },
    savedMatchTeamName: {
        color: COLORS.textWhite,
        fontSize: 12,
        fontWeight: '500',
        textAlign: 'center',
    },
    savedMatchScore: {
        paddingHorizontal: 12,
    },
    savedMatchScoreText: {
        color: COLORS.textWhite,
        fontSize: 24,
        fontWeight: '700',
    },
    savedMatchFooter: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 10,
    },
    savedMatchDatePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#2A2A2A',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    savedMatchDateText: {
        color: COLORS.textGray,
        fontSize: 12,
    },
    savedMatchContextPill: {
        backgroundColor: '#2A2A2A',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    savedMatchContextText: {
        color: COLORS.textGray,
        fontSize: 12,
    },
    savedMatchNotes: {
        marginTop: 12,
        color: COLORS.textGray,
        fontSize: 13,
        fontStyle: 'italic',
        textAlign: 'center',
    },

    // EDIT BUTTON & MODAL
    savedMatchHeaderRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    editButton: {
        padding: 6,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 8,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    editModalContainer: {
        backgroundColor: COLORS.card,
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 400,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    editModalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.textWhite,
        textAlign: 'center',
        marginBottom: 4,
    },
    editModalSubtitle: {
        fontSize: 14,
        color: COLORS.textGray,
        textAlign: 'center',
        marginBottom: 20,
    },
    editModalLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 10,
    },
    editStarsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 20,
    },
    editNotesInput: {
        backgroundColor: '#2A2A2A',
        borderRadius: 12,
        padding: 14,
        color: COLORS.textWhite,
        fontSize: 14,
        minHeight: 80,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    editModalButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    cancelButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: '#2A2A2A',
        alignItems: 'center',
    },
    cancelButtonText: {
        color: COLORS.textGray,
        fontSize: 15,
        fontWeight: '600',
    },
    updateButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
    },
    updateButtonText: {
        color: '#FFF',
        fontSize: 15,
        fontWeight: '600',
    },

    // TOP MATCHES SECTION
    topMatchesSection: {
        marginTop: 16,
        paddingHorizontal: 20,
    },
    dateFilterContainer: {
        flexDirection: 'row',
        backgroundColor: COLORS.card,
        borderRadius: 12,
        padding: 4,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    dateFilterButton: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 8,
    },
    dateFilterButtonActive: {
        backgroundColor: COLORS.primary,
    },
    dateFilterText: {
        fontSize: 13,
        fontWeight: '500',
        color: COLORS.textGray,
    },
    dateFilterTextActive: {
        color: COLORS.textWhite,
        fontWeight: '600',
    },
    topMatchesLoading: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 30,
        gap: 10,
    },
    topMatchesLoadingText: {
        color: COLORS.textGray,
        fontSize: 14,
    },
    topMatchesEmpty: {
        alignItems: 'center',
        paddingVertical: 30,
        backgroundColor: COLORS.card,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    topMatchesEmptyText: {
        color: COLORS.textGray,
        fontSize: 14,
    },
    topMatchCard: {
        backgroundColor: COLORS.card,
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    topMatchHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    topMatchLeague: {
        fontSize: 12,
        color: COLORS.primary,
        fontWeight: '600',
        flex: 1,
    },
    topMatchTime: {
        fontSize: 12,
        color: COLORS.textGray,
        fontWeight: '500',
    },
    topMatchTeams: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    topMatchTeam: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
    },
    topMatchLogo: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#2A2A2A',
    },
    topMatchTeamName: {
        fontSize: 11,
        color: COLORS.textWhite,
        fontWeight: '500',
        textAlign: 'center',
    },
    topMatchScoreContainer: {
        paddingHorizontal: 12,
    },
    topMatchScore: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textWhite,
    },
    topMatchVs: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textGray,
    },
    deleteButton: {
        marginTop: 16,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderWidth: 1,
        borderColor: '#EF4444',
        alignItems: 'center' as const,
    },
    deleteButtonText: {
        color: '#EF4444',
        fontSize: 15,
        fontWeight: '600' as const,
    },

    // COMMUNITY / FEED EMPTY STATE
    communityLoading: {
        alignItems: 'center' as const,
        paddingVertical: 24,
        marginHorizontal: 20,
    },
    feedEmptyState: {
        backgroundColor: COLORS.card,
        marginHorizontal: 20,
        borderRadius: 16,
        padding: 28,
        alignItems: 'center' as const,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    feedEmptyTitle: {
        fontSize: 17,
        fontWeight: '600' as const,
        color: COLORS.textWhite,
        marginBottom: 6,
    },
    feedEmptySubtitle: {
        fontSize: 13,
        color: COLORS.textGray,
        textAlign: 'center' as const,
        lineHeight: 18,
        marginBottom: 16,
    },
    feedEmptyButtons: {
        flexDirection: 'row' as const,
        gap: 12,
    },
    feedEmptyButton: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.15)',
    },
    feedEmptyButtonPrimary: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    feedEmptyButtonText: {
        fontSize: 13,
        fontWeight: '600' as const,
        color: COLORS.textGray,
    },
    feedEmptyButtonTextPrimary: {
        color: COLORS.textWhite,
    },
});
