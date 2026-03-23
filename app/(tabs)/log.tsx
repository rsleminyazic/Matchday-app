// MatchDay - Log Match Screen
// Live search with debounce + Today's Highlights - Dark Mode

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    FlatList,
    Platform,
    KeyboardAvoidingView,
    ActivityIndicator,
    Image,
    ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import Svg, { Path, Rect, Circle as SvgCircle } from 'react-native-svg';
import { useMatchStore } from '../../stores/matchStore';
import { useFeedStore } from '../../stores/feedStore';
import {
    searchTeams,
    getTodaysMatches,
    getRecentFinishedMatches,
    getTeamFixtures,
    getTeamRecentMatches,
    FootballTeam,
    FootballMatch
} from '../../services/apiFootball';
import Toast from 'react-native-toast-message';
import { useAuth } from '../../providers/AuthProvider';

// Stadium background image
const stadiumBg = require('../../assets/stadium-bg.jpg');

// ============ COLORS ============
const COLORS = {
    primary: '#4C7F49',
    background: '#121212',
    card: '#1E1E1E',
    cardLight: '#2A2A2A',
    textWhite: '#FFFFFF',
    textGray: '#888888',
    textDark: '#666666',
    border: 'rgba(255,255,255,0.08)',
    live: '#EF4444',
    today: '#3B82F6',
    finished: '#22C55E',
    scheduled: '#6B7280',
};

// ============ CONSTANTS ============
const FINISHED_STATUSES = ['FT', 'AET', 'PEN'];
const LIVE_STATUSES = ['1H', '2H', 'HT', 'ET', 'P', 'LIVE'];

// Helper to check if match is finished (ratable)
const isMatchFinished = (match: FootballMatch): boolean => {
    return FINISHED_STATUSES.includes(match.status);
};

// Get status badge color
const getStatusBadgeColor = (status: string): string => {
    if (FINISHED_STATUSES.includes(status)) return COLORS.finished;
    if (LIVE_STATUSES.includes(status)) return COLORS.live;
    return COLORS.scheduled;
};

// ============ ICONS ============

const BackIcon = () => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path d="M15 18L9 12L15 6" stroke="#FFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const SearchIcon = ({ color = '#888' }: { color?: string }) => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <SvgCircle cx="11" cy="11" r="7" stroke={color} strokeWidth={2} />
        <Path d="M20 20L16.5 16.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
);

const CalendarIcon = ({ color = '#888' }: { color?: string }) => (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="4" width="18" height="18" rx="2" stroke={color} strokeWidth={1.5} />
        <Path d="M16 2V6" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        <Path d="M8 2V6" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        <Path d="M3 10H21" stroke={color} strokeWidth={1.5} />
    </Svg>
);

const TVIcon = ({ color }: { color: string }) => (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="5" width="18" height="12" rx="1" stroke={color} strokeWidth={1.8} />
        <Path d="M7 20H17" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M12 17V20" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
);

const StadiumIcon = ({ color }: { color: string }) => (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path d="M3 21H21" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M5 21V11" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M19 21V11" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M5 11C5 11 8 8 12 8C16 8 19 11 19 11" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M8 21V15" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M12 21V14" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M16 21V15" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
);

const StarIcon = ({ filled, onPress }: { filled: boolean; onPress: () => void }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        <Svg width={36} height={36} viewBox="0 0 24 24">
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

// Team Logo
const TeamLogo = ({ uri, letter, color, size = 44 }: { uri?: string | null; letter: string; color: string; size?: number }) => {
    if (uri) {
        return (
            <Image
                source={{ uri }}
                style={[styles.teamLogo, { width: size, height: size, borderRadius: size / 2 }]}
                resizeMode="contain"
            />
        );
    }
    return (
        <View style={[styles.teamLogoPlaceholder, { backgroundColor: color, width: size, height: size, borderRadius: size / 2 }]}>
            <Text style={[styles.teamLogoText, { fontSize: size * 0.36 }]}>{letter}</Text>
        </View>
    );
};

// ============ TEAM ITEM COMPONENT ============
const TeamItem = ({ team, onSelect }: { team: FootballTeam; onSelect: (t: FootballTeam) => void }) => (
    <TouchableOpacity style={styles.teamItem} onPress={() => onSelect(team)} activeOpacity={0.7}>
        <TeamLogo uri={team.logo} letter={team.name[0]} color="#3B82F6" size={48} />
        <View style={styles.teamItemInfo}>
            <Text style={styles.teamItemName}>{team.name}</Text>
            {team.country && <Text style={styles.teamItemCountry}>{team.country}</Text>}
        </View>
    </TouchableOpacity>
);

// ============ TODAY'S MATCH ITEM ============
const TodaysMatchItem = ({ match, onSelect }: { match: FootballMatch; onSelect: (m: FootballMatch) => void }) => (
    <TouchableOpacity style={styles.todayMatchItem} onPress={() => onSelect(match)} activeOpacity={0.7}>
        {/* Badge Row */}
        <View style={styles.todayMatchBadgeRow}>
            <View style={[styles.matchBadge, { backgroundColor: getStatusBadgeColor(match.status) + '20' }]}>
                <Text style={[styles.matchBadgeText, { color: getStatusBadgeColor(match.status) }]}>
                    {match.statusDisplay || match.status}
                </Text>
            </View>
            {match.isLive && (
                <View style={[styles.matchBadge, styles.liveBadge]}>
                    <Text style={styles.matchBadgeText}>🔴 LIVE</Text>
                </View>
            )}
        </View>

        {/* Teams with Logos */}
        <View style={styles.todayMatchTeamsWithLogo}>
            <View style={styles.todayMatchTeamLogo}>
                <TeamLogo uri={match.logoHome} letter={match.homeTeam[0]} color="#3B82F6" size={36} />
                <Text style={styles.todayMatchTeamName} numberOfLines={1}>{match.homeTeam}</Text>
            </View>
            <View style={styles.todayMatchScoreContainer}>
                {match.scoreHome !== null ? (
                    <Text style={styles.todayMatchScore}>{match.scoreHome} - {match.scoreAway}</Text>
                ) : (
                    <Text style={styles.todayMatchTime}>{match.time || 'vs'}</Text>
                )}
            </View>
            <View style={styles.todayMatchTeamLogo}>
                <TeamLogo uri={match.logoAway} letter={match.awayTeam[0]} color="#EF4444" size={36} />
                <Text style={styles.todayMatchTeamName} numberOfLines={1}>{match.awayTeam}</Text>
            </View>
        </View>

        {/* League */}
        <Text style={styles.todayMatchLeague}>{match.league}</Text>
    </TouchableOpacity>
);

// ============ MATCH ITEM COMPONENT ============
const MatchItem = ({ match, onSelect }: { match: FootballMatch; onSelect: (m: FootballMatch) => void }) => (
    <TouchableOpacity style={styles.matchItem} onPress={() => onSelect(match)} activeOpacity={0.7}>
        <View style={styles.matchItemWithLogos}>
            <View style={styles.matchItemTeamWithLogo}>
                <TeamLogo uri={match.logoHome} letter={match.homeTeam[0]} color="#3B82F6" size={32} />
                <Text style={styles.matchItemTeamName} numberOfLines={1}>{match.homeTeam}</Text>
            </View>
            <View style={styles.matchItemScoreContainer}>
                <Text style={styles.matchItemScore}>
                    {match.scoreHome !== null ? `${match.scoreHome} - ${match.scoreAway}` : 'vs'}
                </Text>
                <View style={[styles.statusBadgeSmall, { backgroundColor: getStatusBadgeColor(match.status) + '20' }]}>
                    <Text style={[styles.statusBadgeSmallText, { color: getStatusBadgeColor(match.status) }]}>
                        {match.statusDisplay || match.status}
                    </Text>
                </View>
            </View>
            <View style={styles.matchItemTeamWithLogo}>
                <TeamLogo uri={match.logoAway} letter={match.awayTeam[0]} color="#EF4444" size={32} />
                <Text style={styles.matchItemTeamName} numberOfLines={1}>{match.awayTeam}</Text>
            </View>
        </View>
        <View style={styles.matchItemMeta}>
            <Text style={styles.matchItemLeague}>{match.league}</Text>
            <Text style={styles.matchItemDate}>{match.date}</Text>
        </View>
    </TouchableOpacity>
);

export default function LogMatchScreen() {
    const addMatch = useMatchStore((state) => state.addMatch);
    const isMatchLogged = useMatchStore((state) => state.isMatchLogged);
    const addFeedPost = useFeedStore((state) => state.addPost);

    // Get real profile data from AuthProvider
    const { user, profile } = useAuth();

    // Selected match state
    const [selectedMatch, setSelectedMatch] = useState<FootballMatch | null>(null);

    // Modal states
    const [modalVisible, setModalVisible] = useState(false);
    const [modalStep, setModalStep] = useState<'search' | 'team-matches'>('search');

    // Search state
    const [searchQuery, setSearchQuery] = useState('');
    const [teams, setTeams] = useState<FootballTeam[]>([]);
    const [selectedTeam, setSelectedTeam] = useState<FootballTeam | null>(null);
    const [isSearching, setIsSearching] = useState(false);

    // Today's highlights
    const [todaysMatches, setTodaysMatches] = useState<FootballMatch[]>([]);
    const [isLoadingHighlights, setIsLoadingHighlights] = useState(false);

    // Team matches (combined: today's + historical)
    const [teamMatches, setTeamMatches] = useState<FootballMatch[]>([]);
    const [todayMatchCount, setTodayMatchCount] = useState(0); // Track how many are from today
    const [isLoadingHistorical, setIsLoadingHistorical] = useState(false);
    const [matchSearchQuery, setMatchSearchQuery] = useState(''); // For filtering matches

    // Form state
    const [viewingContext, setViewingContext] = useState<'screen' | 'stadium'>('stadium');
    const [rating, setRating] = useState(0);
    const [notes, setNotes] = useState('');



    // Debounce timer ref
    const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Reset all states when screen gains focus
    useFocusEffect(
        useCallback(() => {
            setSearchQuery('');
            setTeams([]);
            setSelectedMatch(null);
            setSelectedTeam(null);
            setTeamMatches([]);
            setTodayMatchCount(0);
            setMatchSearchQuery('');
            setTodaysMatches([]);
            setRating(0);
            setNotes('');
            setViewingContext('stadium');
            setModalVisible(false);
            setModalStep('search');

        }, [])
    );

    // Load today's highlights when modal opens (with smart fallback)
    const loadTodaysHighlights = useCallback(async () => {
        setIsLoadingHighlights(true);
        try {
            let matches = await getTodaysMatches();

            // Smart fallback: if no matches today, get recent finished matches from last 3 days
            if (matches.length === 0) {
                matches = await getRecentFinishedMatches();
            }

            // Sort by newest first
            matches.sort((a, b) => {
                const dateA = new Date(a.fullDate).getTime();
                const dateB = new Date(b.fullDate).getTime();
                return dateB - dateA;
            });

            setTodaysMatches(matches);
        } catch (error) {
            console.error('Error loading highlights:', error);
        } finally {
            setIsLoadingHighlights(false);
        }
    }, []);

    // Debounced search effect
    useEffect(() => {
        if (searchQuery.trim().length < 2) {
            setTeams([]);
            return;
        }

        // Clear previous timer
        if (debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }

        // Set new timer (500ms debounce)
        debounceTimer.current = setTimeout(async () => {
            setIsSearching(true);
            try {
                const results = await searchTeams(searchQuery);
                setTeams(results);
            } catch (error) {
                console.error('Search error:', error);
                setTeams([]);
            } finally {
                setIsSearching(false);
            }
        }, 500);

        return () => {
            if (debounceTimer.current) {
                clearTimeout(debounceTimer.current);
            }
        };
    }, [searchQuery]);

    // Handle team selection -> show today's matches instantly, then load historical
    const handleTeamSelect = async (team: FootballTeam) => {
        setSelectedTeam(team);
        setModalStep('team-matches');
        setMatchSearchQuery('');

        // Step 1: Instantly filter today's matches
        const teamName = team.name.toLowerCase();
        const currentMatches = todaysMatches.filter(
            (match) =>
                match.homeTeam.toLowerCase().includes(teamName) ||
                match.awayTeam.toLowerCase().includes(teamName)
        );

        // Show today's matches immediately
        setTeamMatches(currentMatches);
        setTodayMatchCount(currentMatches.length);

        // Step 2: Fetch historical matches from BOTH current season (date range) and last season
        setIsLoadingHistorical(true);
        try {
            // Fetch current season (day-by-day last 14 days) AND last season (2024) in parallel
            const [currentSeasonMatches, lastSeasonMatches] = await Promise.all([
                getTeamRecentMatches(team.id, team.name),      // Current season via day-by-day
                getTeamFixtures(team.id, { season: 2024 })  // Last season (24/25)
            ]);

            // Combine all historical matches from both sources
            const allHistorical = [...currentSeasonMatches, ...lastSeasonMatches];

            // Sort by date (newest first)
            allHistorical.sort((a, b) => {
                const dateA = new Date(a.fullDate).getTime();
                const dateB = new Date(b.fullDate).getTime();
                return dateB - dateA;
            });

            // Filter out duplicates (if today's match is also in historical)
            const currentApiIds = new Set(currentMatches.map(m => m.apiId));
            const uniqueHistorical = allHistorical.filter(m => !currentApiIds.has(m.apiId));

            // Combine: today's matches first, then historical sorted by date
            const combined = [...currentMatches, ...uniqueHistorical];
            setTeamMatches(combined);
        } catch (error) {
            console.error('Error fetching historical:', error);
            // Keep today's matches even if historical fails
        } finally {
            setIsLoadingHistorical(false);
        }
    };

    // Handle match selection (from today's or team matches)
    const handleMatchSelect = (match: FootballMatch) => {
        setSelectedMatch(match);
        closeModal();
    };

    // Open modal
    const openModal = () => {
        setModalStep('search');
        setSearchQuery('');
        setTeams([]);
        setSelectedTeam(null);
        setTeamMatches([]);
        setModalVisible(true);
        loadTodaysHighlights();
    };

    // Close modal
    const closeModal = () => {
        setModalVisible(false);
        setModalStep('search');
        setSearchQuery('');
        setTeams([]);
        setSelectedTeam(null);
        setTodaysMatches([]);
        setTeamMatches([]);
    };

    // Go back in modal
    const handleModalBack = () => {
        if (modalStep === 'team-matches') {
            setModalStep('search');
            setTeamMatches([]);
            setSelectedTeam(null);
        } else {
            closeModal();
        }
    };

    // Save match
    const handleSave = async () => {
        if (!selectedMatch) return;

        // Check for duplicate match (local check)
        if (isMatchLogged(selectedMatch.apiId)) {
            Toast.show({ type: 'warning', text1: 'Maç Zaten Kayıtlı', text2: 'Bu maçı daha önce günlüğüne ekledin. Ana sayfadan düzenleyebilirsin.' });
            return;
        }

        // Add match to Supabase (async)
        const success = await addMatch({
            apiId: selectedMatch.apiId,
            homeTeam: selectedMatch.homeTeam,
            awayTeam: selectedMatch.awayTeam,
            scoreHome: selectedMatch.scoreHome || 0,
            scoreAway: selectedMatch.scoreAway || 0,
            date: selectedMatch.date,
            fullDate: selectedMatch.fullDate,
            league: selectedMatch.league,
            logoHome: selectedMatch.logoHome,
            logoAway: selectedMatch.logoAway,
            rating,
            notes,
            viewingContext,
        });

        if (success) {
            // Also add to feed for social sharing with REAL profile data
            addFeedPost({
                userId: user?.id || 'current_user',
                userName: profile?.full_name || profile?.username || 'Sports Fan',
                userAvatar: profile?.avatar_url || undefined,
                avatarColor: '#30D158',
                match: {
                    id: selectedMatch.apiId,
                    homeTeam: selectedMatch.homeTeam,
                    homeAcronym: selectedMatch.homeTeam.substring(0, 3).toUpperCase(),
                    awayTeam: selectedMatch.awayTeam,
                    awayAcronym: selectedMatch.awayTeam.substring(0, 3).toUpperCase(),
                    scoreHome: selectedMatch.scoreHome || 0,
                    scoreAway: selectedMatch.scoreAway || 0,
                    homeLogo: selectedMatch.logoHome || '',
                    awayLogo: selectedMatch.logoAway || '',
                    league: selectedMatch.league,
                },
                rating,
                review: notes || `Just watched ${selectedMatch.homeTeam} vs ${selectedMatch.awayTeam}! ${rating >= 4 ? '🔥' : rating >= 3 ? '👍' : '⚽'}`,
            });

            // Show success toast (renders over any screen from root layout)
            Toast.show({
                type: 'success',
                text1: 'Maç Kaydedildi! ✅',
                text2: 'Maç günlüğüne başarıyla eklendi.',
            });

            // Navigate to home screen after saving
            router.replace('/(tabs)');
        }
    };

    const getRatingLabel = () => {
        if (rating === 0) return 'Tap to rate';
        if (rating <= 2) return 'Could be better';
        if (rating <= 3) return 'Good match';
        if (rating <= 4) return 'Great experience!';
        return 'Amazing atmosphere!';
    };

    // Determine what to show in search mode
    const showHighlights = searchQuery.trim().length === 0;
    const showTeamResults = searchQuery.trim().length >= 2;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>


            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                {/* HEADER */}
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                        <BackIcon />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Record Your Experience</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* MATCH SELECTION CARD */}
                    {!selectedMatch ? (
                        <TouchableOpacity style={styles.selectMatchCard} onPress={openModal} activeOpacity={0.8}>
                            <SearchIcon color="#666" />
                            <Text style={styles.selectMatchText}>Search for a match...</Text>
                        </TouchableOpacity>
                    ) : (
                        <ImageBackground
                            source={stadiumBg}
                            style={styles.selectedMatchCard}
                            imageStyle={styles.selectedMatchCardImage}
                            resizeMode="cover"
                        >
                            <View style={styles.selectedMatchOverlay}>
                                <View style={styles.selectedMatchHeader}>
                                    <Text style={styles.selectedMatchLabel}>Selected Match</Text>
                                    <View style={styles.leagueBadge}>
                                        <Text style={styles.leagueBadgeText}>{selectedMatch.league}</Text>
                                    </View>
                                </View>

                                <View style={styles.matchDisplayRow}>
                                    <View style={styles.matchDisplayTeam}>
                                        <TeamLogo uri={selectedMatch.logoHome} letter={selectedMatch.homeTeam[0]} color="#3B82F6" size={50} />
                                        <Text style={styles.matchDisplayTeamName} numberOfLines={1}>{selectedMatch.homeTeam}</Text>
                                    </View>
                                    <Text style={styles.matchDisplayScore}>
                                        {selectedMatch.scoreHome !== null ? `${selectedMatch.scoreHome} - ${selectedMatch.scoreAway}` : 'vs'}
                                    </Text>
                                    <View style={styles.matchDisplayTeam}>
                                        <TeamLogo uri={selectedMatch.logoAway} letter={selectedMatch.awayTeam[0]} color="#EF4444" size={50} />
                                        <Text style={styles.matchDisplayTeamName} numberOfLines={1}>{selectedMatch.awayTeam}</Text>
                                    </View>
                                </View>

                                <View style={styles.datePill}>
                                    <CalendarIcon color="#888" />
                                    <Text style={styles.datePillText}>{selectedMatch.fullDate}</Text>
                                </View>

                                <TouchableOpacity style={styles.changeMatchButton} onPress={openModal}>
                                    <Text style={styles.changeMatchText}>Change Match</Text>
                                </TouchableOpacity>
                            </View>
                        </ImageBackground>
                    )}

                    {/* VIEWING CONTEXT */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Viewing Context</Text>
                        <View style={styles.pillToggle}>
                            <TouchableOpacity
                                style={[styles.pillOption, viewingContext === 'screen' && styles.pillOptionActive]}
                                onPress={() => setViewingContext('screen')}
                                activeOpacity={0.8}
                            >
                                <TVIcon color={viewingContext === 'screen' ? '#FFF' : '#888'} />
                                <Text style={[styles.pillOptionText, viewingContext === 'screen' && styles.pillOptionTextActive]}>
                                    On Screen
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.pillOption, viewingContext === 'stadium' && styles.pillOptionActive]}
                                onPress={() => setViewingContext('stadium')}
                                activeOpacity={0.8}
                            >
                                <StadiumIcon color={viewingContext === 'stadium' ? '#FFF' : '#888'} />
                                <Text style={[styles.pillOptionText, viewingContext === 'stadium' && styles.pillOptionTextActive]}>
                                    At Stadium
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* RATING SECTION - Conditional based on match status */}
                    {selectedMatch && !isMatchFinished(selectedMatch) ? (
                        /* Match not finished - show warning */
                        <View style={styles.matchNotFinishedCard}>
                            <Text style={styles.matchNotFinishedIcon}>⏳</Text>
                            <Text style={styles.matchNotFinishedText}>
                                You can rate this match after the final whistle.
                            </Text>
                            <Text style={styles.matchNotFinishedSubtext}>
                                Current Status: {selectedMatch.statusDisplay || selectedMatch.status}
                            </Text>
                        </View>
                    ) : (
                        /* Match finished - show rating and notes */
                        <>
                            {/* RATING */}
                            <View style={styles.card}>
                                <View style={styles.starsRow}>
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <StarIcon key={star} filled={star <= rating} onPress={() => setRating(star)} />
                                    ))}
                                </View>
                                <Text style={styles.ratingLabel}>
                                    {rating > 0 ? `${rating} Stars - ` : ''}{getRatingLabel()}
                                </Text>
                            </View>

                            {/* NOTES */}
                            <View style={styles.card}>
                                <TextInput
                                    style={styles.notesInput}
                                    placeholder="Write your personal thoughts about the experience (Optional)..."
                                    placeholderTextColor="#777"
                                    value={notes}
                                    onChangeText={setNotes}
                                    multiline
                                    numberOfLines={4}
                                    textAlignVertical="top"
                                />
                            </View>
                        </>
                    )}

                    {/* SAVE BUTTON */}
                    <TouchableOpacity
                        style={[
                            styles.saveButton,
                            (!selectedMatch || (selectedMatch && !isMatchFinished(selectedMatch))) && styles.saveButtonDisabled
                        ]}
                        onPress={handleSave}
                        activeOpacity={0.85}
                        disabled={!selectedMatch || (selectedMatch && !isMatchFinished(selectedMatch))}
                    >
                        <Text style={styles.saveButtonText}>
                            {selectedMatch && !isMatchFinished(selectedMatch)
                                ? 'Match Not Finished Yet'
                                : 'Save to Diary'}
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* SEARCH MODAL */}
            <Modal visible={modalVisible} animationType="slide" transparent={false} onRequestClose={handleModalBack}>
                <SafeAreaView style={styles.modalContainer} edges={['top']}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity onPress={handleModalBack}>
                            <BackIcon />
                        </TouchableOpacity>
                        <Text style={styles.modalTitle}>
                            {modalStep === 'search' ? 'Find Match' : `${selectedTeam?.name}`}
                        </Text>
                        <View style={{ width: 24 }} />
                    </View>

                    {modalStep === 'search' ? (
                        <>
                            {/* Search Bar */}
                            <View style={styles.searchBarContainer}>
                                <View style={styles.searchBar}>
                                    <SearchIcon />
                                    <TextInput
                                        style={styles.searchInput}
                                        placeholder="Search soccer teams..."
                                        placeholderTextColor="#666"
                                        value={searchQuery}
                                        onChangeText={setSearchQuery}
                                        autoFocus={false}
                                    />
                                    {isSearching && <ActivityIndicator size="small" color={COLORS.primary} />}
                                </View>
                            </View>

                            {/* Content */}
                            {showHighlights ? (
                                // Today's Highlights
                                isLoadingHighlights ? (
                                    <View style={styles.loadingContainer}>
                                        <ActivityIndicator size="large" color={COLORS.primary} />
                                        <Text style={styles.loadingText}>Loading today's matches...</Text>
                                    </View>
                                ) : (
                                    <FlatList
                                        data={todaysMatches}
                                        keyExtractor={(item) => item.apiId}
                                        renderItem={({ item }) => <TodaysMatchItem match={item} onSelect={handleMatchSelect} />}
                                        contentContainerStyle={styles.listContent}
                                        showsVerticalScrollIndicator={false}
                                        ListHeaderComponent={
                                            todaysMatches.length > 0 ? (
                                                <Text style={styles.listHeader}>🔥 Today's Top Matches</Text>
                                            ) : null
                                        }
                                        ListEmptyComponent={
                                            <View style={styles.emptyContainer}>
                                                <Text style={styles.emptyText}>No major matches today</Text>
                                                <Text style={styles.emptySubtext}>Search for a team to find past matches</Text>
                                            </View>
                                        }
                                    />
                                )
                            ) : showTeamResults ? (
                                // Team Search Results
                                <FlatList
                                    data={teams}
                                    keyExtractor={(item) => String(item.id)}
                                    renderItem={({ item }) => <TeamItem team={item} onSelect={handleTeamSelect} />}
                                    contentContainerStyle={styles.listContent}
                                    showsVerticalScrollIndicator={false}
                                    keyboardShouldPersistTaps="handled"
                                    ListEmptyComponent={
                                        !isSearching ? (
                                            <Text style={styles.emptyText}>No soccer teams found</Text>
                                        ) : null
                                    }
                                />
                            ) : null}
                        </>
                    ) : (
                        // Team Matches (today + historical with search)
                        <View style={{ flex: 1 }}>
                            {/* Search Input for Matches */}
                            <View style={styles.matchSearchContainer}>
                                <TextInput
                                    style={styles.matchSearchInput}
                                    placeholder="Search matches (opponent, league...)"
                                    placeholderTextColor={COLORS.textGray}
                                    value={matchSearchQuery}
                                    onChangeText={setMatchSearchQuery}
                                />
                            </View>

                            {/* Match List with Sections */}
                            <FlatList
                                data={
                                    matchSearchQuery.trim()
                                        ? teamMatches.filter(m =>
                                            m.homeTeam.toLowerCase().includes(matchSearchQuery.toLowerCase()) ||
                                            m.awayTeam.toLowerCase().includes(matchSearchQuery.toLowerCase()) ||
                                            m.league.toLowerCase().includes(matchSearchQuery.toLowerCase())
                                        )
                                        : teamMatches
                                }
                                keyExtractor={(item) => item.apiId}
                                renderItem={({ item, index }) => {
                                    const isToday = index < todayMatchCount;
                                    const isFirstHistorical = index === todayMatchCount && todayMatchCount > 0;

                                    return (
                                        <View>
                                            {/* Section Header for Historical */}
                                            {isFirstHistorical && (
                                                <View style={styles.sectionHeader}>
                                                    <Text style={styles.sectionHeaderText}>📜 Previous Matches</Text>
                                                    {isLoadingHistorical && (
                                                        <ActivityIndicator size="small" color={COLORS.primary} />
                                                    )}
                                                </View>
                                            )}
                                            <MatchItem
                                                match={item}
                                                onSelect={handleMatchSelect}
                                            />
                                        </View>
                                    );
                                }}
                                contentContainerStyle={styles.listContent}
                                showsVerticalScrollIndicator={false}
                                ListHeaderComponent={
                                    <>
                                        {/* Today's Matches Section Header */}
                                        {todayMatchCount > 0 && (
                                            <View style={[styles.sectionHeader, styles.todaySectionHeader]}>
                                                <Text style={[styles.sectionHeaderText, styles.todaySectionText]}>
                                                    🔴 Today's Match
                                                </Text>
                                            </View>
                                        )}
                                        {/* If no today matches but loading historical, show section */}
                                        {todayMatchCount === 0 && isLoadingHistorical && (
                                            <View style={styles.loadingContainer}>
                                                <ActivityIndicator size="small" color={COLORS.primary} />
                                                <Text style={styles.loadingText}>Loading matches...</Text>
                                            </View>
                                        )}
                                        {/* If no today matches and not loading, show Previous header */}
                                        {todayMatchCount === 0 && teamMatches.length > 0 && (
                                            <View style={styles.sectionHeader}>
                                                <Text style={styles.sectionHeaderText}>📜 Previous Matches</Text>
                                            </View>
                                        )}
                                    </>
                                }
                                ListEmptyComponent={
                                    isLoadingHistorical ? null : (
                                        <View style={styles.emptySeasonContainer}>
                                            <Text style={styles.emptySeasonIcon}>⚽</Text>
                                            <Text style={styles.emptySeasonTitle}>
                                                No matches found for {selectedTeam?.name}
                                            </Text>
                                            <Text style={styles.emptySeasonSubtext}>
                                                {matchSearchQuery.trim()
                                                    ? 'Try a different search term.'
                                                    : 'This team has no available match data.'}
                                            </Text>
                                            <TouchableOpacity
                                                style={styles.fallbackButton}
                                                onPress={() => {
                                                    setModalStep('search');
                                                    setSelectedTeam(null);
                                                }}
                                                activeOpacity={0.8}
                                            >
                                                <Text style={styles.fallbackButtonText}>
                                                    ← Back to Search
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    )
                                }
                                ListFooterComponent={
                                    isLoadingHistorical && teamMatches.length > 0 ? (
                                        <View style={styles.loadingFooter}>
                                            <ActivityIndicator size="small" color={COLORS.primary} />
                                            <Text style={styles.loadingFooterText}>Loading more matches...</Text>
                                        </View>
                                    ) : null
                                }
                            />
                        </View>
                    )}
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollView: { flex: 1 },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 120,
    },

    // HEADER
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 20,
    },
    backButton: { padding: 8 },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textWhite,
    },

    // SELECT MATCH
    selectMatchCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: 32,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderStyle: 'dashed',
    },
    selectMatchText: {
        color: COLORS.textDark,
        fontSize: 16,
    },

    // SELECTED MATCH CARD
    selectedMatchCard: {
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    selectedMatchCardImage: {
        borderRadius: 16,
    },
    selectedMatchOverlay: {
        backgroundColor: 'rgba(0,0,0,0.65)',
        padding: 16,
    },
    selectedMatchHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    selectedMatchLabel: {
        color: COLORS.textGray,
        fontSize: 13,
    },
    leagueBadge: {
        backgroundColor: 'rgba(76, 127, 73, 0.15)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    leagueBadgeText: {
        color: COLORS.primary,
        fontSize: 11,
        fontWeight: '600',
    },
    matchDisplayRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    matchDisplayTeam: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
    },
    matchDisplayTeamName: {
        color: COLORS.textWhite,
        fontSize: 12,
        fontWeight: '500',
        textAlign: 'center',
    },
    matchDisplayScore: {
        color: COLORS.textWhite,
        fontSize: 24,
        fontWeight: '700',
        paddingHorizontal: 12,
    },
    datePill: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        gap: 6,
        backgroundColor: COLORS.cardLight,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        marginTop: 4,
    },
    datePillText: {
        color: COLORS.textGray,
        fontSize: 13,
    },
    changeMatchButton: {
        marginTop: 14,
        alignItems: 'center',
    },
    changeMatchText: {
        color: COLORS.primary,
        fontSize: 14,
        fontWeight: '600',
    },

    // TEAM LOGO
    teamLogo: {
        backgroundColor: '#333',
    },
    teamLogoPlaceholder: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    teamLogoText: {
        color: '#FFF',
        fontWeight: '700',
    },

    // CARDS
    card: {
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },

    // SECTION
    section: {
        marginTop: 20,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 12,
    },

    // PILL TOGGLE
    pillToggle: {
        flexDirection: 'row',
        backgroundColor: COLORS.card,
        borderRadius: 30,
        padding: 4,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    pillOption: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
        borderRadius: 26,
    },
    pillOptionActive: {
        backgroundColor: COLORS.primary,
    },
    pillOptionText: {
        color: COLORS.textGray,
        fontSize: 14,
        fontWeight: '500',
    },
    pillOptionTextActive: {
        color: '#FFF',
    },

    // STARS
    starsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 12,
    },
    ratingLabel: {
        textAlign: 'center',
        color: COLORS.textGray,
        fontSize: 14,
    },

    // NOTES
    notesInput: {
        color: COLORS.textWhite,
        fontSize: 14,
        minHeight: 100,
        lineHeight: 22,
    },

    // SAVE BUTTON
    saveButton: {
        backgroundColor: COLORS.primary,
        borderRadius: 14,
        paddingVertical: 18,
        alignItems: 'center',
        marginTop: 8,
        ...Platform.select({
            ios: {
                shadowColor: COLORS.primary,
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.4,
                shadowRadius: 12,
            },
            android: { elevation: 8 },
        }),
    },
    saveButtonDisabled: {
        backgroundColor: '#333',
        shadowOpacity: 0,
    },
    saveButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },

    // MODAL
    modalContainer: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textWhite,
        flex: 1,
        textAlign: 'center',
    },

    // SEARCH
    searchBarContainer: {
        paddingHorizontal: 20,
        marginBottom: 16,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.card,
        borderRadius: 12,
        paddingHorizontal: 16,
        gap: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 14,
        color: COLORS.textWhite,
        fontSize: 15,
    },

    // LOADING
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: 100,
    },
    loadingText: {
        color: COLORS.textGray,
        marginTop: 12,
        fontSize: 14,
    },

    // LIST
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    listHeader: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 16,
    },
    emptyContainer: {
        alignItems: 'center',
        paddingTop: 60,
    },
    emptyText: {
        color: COLORS.textDark,
        textAlign: 'center',
        fontSize: 15,
    },
    emptySubtext: {
        color: COLORS.textDark,
        textAlign: 'center',
        fontSize: 13,
        marginTop: 8,
    },

    // TEAM ITEM
    teamItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.card,
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    teamItemInfo: {
        flex: 1,
        marginLeft: 14,
    },
    teamItemName: {
        color: COLORS.textWhite,
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    teamItemLeague: {
        color: COLORS.textGray,
        fontSize: 13,
    },
    teamItemCountry: {
        color: COLORS.textDark,
        fontSize: 12,
        marginTop: 2,
    },

    // TODAY'S MATCH ITEM
    todayMatchItem: {
        backgroundColor: COLORS.card,
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    matchBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        marginBottom: 10,
    },
    liveBadge: {
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
    },
    todayBadge: {
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
    },
    matchBadgeText: {
        color: COLORS.textWhite,
        fontSize: 10,
        fontWeight: '700',
    },
    todayMatchTeams: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    todayMatchTeamName: {
        flex: 1,
        color: COLORS.textWhite,
        fontSize: 14,
        fontWeight: '500',
    },
    todayMatchScoreContainer: {
        paddingHorizontal: 12,
    },
    todayMatchScore: {
        color: COLORS.textWhite,
        fontSize: 18,
        fontWeight: '700',
    },
    todayMatchTime: {
        color: COLORS.primary,
        fontSize: 14,
        fontWeight: '600',
    },
    todayMatchLeague: {
        color: COLORS.textGray,
        fontSize: 12,
    },

    // MATCH ITEM
    matchItem: {
        backgroundColor: COLORS.card,
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    matchItemTeams: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    matchItemTeamName: {
        flex: 1,
        color: COLORS.textWhite,
        fontSize: 14,
        fontWeight: '500',
    },
    matchItemScore: {
        color: COLORS.textWhite,
        fontSize: 18,
        fontWeight: '700',
        paddingHorizontal: 12,
    },
    matchItemMeta: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    matchItemLeague: {
        color: COLORS.primary,
        fontSize: 12,
        fontWeight: '500',
    },
    matchItemDate: {
        color: COLORS.textGray,
        fontSize: 12,
    },

    // TEAM LOGO VARIANTS
    todayMatchTeamsWithLogo: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    todayMatchTeamLogo: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
    },
    matchItemWithLogos: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    matchItemTeamWithLogo: {
        flex: 1,
        alignItems: 'center',
        gap: 4,
    },

    // STATUS BADGES
    todayMatchBadgeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    matchItemScoreContainer: {
        alignItems: 'center',
        gap: 4,
    },
    statusBadgeSmall: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    statusBadgeSmallText: {
        fontSize: 10,
        fontWeight: '600',
    },

    // MATCH NOT FINISHED WARNING
    matchNotFinishedCard: {
        backgroundColor: 'rgba(251, 191, 36, 0.1)',
        borderRadius: 16,
        padding: 24,
        marginBottom: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(251, 191, 36, 0.2)',
    },
    matchNotFinishedIcon: {
        fontSize: 40,
        marginBottom: 12,
    },
    matchNotFinishedText: {
        color: '#FBBF24',
        fontSize: 15,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 8,
    },
    matchNotFinishedSubtext: {
        color: COLORS.textGray,
        fontSize: 13,
        textAlign: 'center',
    },

    // SEASON PICKER
    seasonPickerContainer: {
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    seasonPickerScroll: {
        paddingHorizontal: 16,
        gap: 8,
    },
    seasonPill: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: COLORS.cardLight,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    seasonPillActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    seasonPillText: {
        color: COLORS.textGray,
        fontSize: 13,
        fontWeight: '500',
    },
    seasonPillTextActive: {
        color: COLORS.textWhite,
    },

    // EMPTY SEASON STATE
    emptySeasonContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingVertical: 60,
    },
    emptySeasonIcon: {
        fontSize: 48,
        marginBottom: 16,
    },
    emptySeasonTitle: {
        color: COLORS.textWhite,
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 8,
    },
    emptySeasonSubtext: {
        color: COLORS.textGray,
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 20,
    },
    fallbackButton: {
        backgroundColor: COLORS.primary,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 12,
        marginTop: 8,
    },
    fallbackButtonText: {
        color: COLORS.textWhite,
        fontSize: 14,
        fontWeight: '600',
    },

    // Match Search
    matchSearchContainer: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    matchSearchInput: {
        backgroundColor: COLORS.card,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 15,
        color: COLORS.textWhite,
        borderWidth: 1,
        borderColor: COLORS.border,
    },

    // Section Headers
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 4,
        paddingVertical: 12,
        marginTop: 8,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    sectionHeaderText: {
        color: COLORS.textGray,
        fontSize: 14,
        fontWeight: '600',
    },
    todaySectionHeader: {
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderRadius: 8,
        paddingHorizontal: 12,
        marginHorizontal: -4,
        borderBottomWidth: 0,
    },
    todaySectionText: {
        color: '#EF4444',
        fontWeight: '700',
    },

    // Loading Footer
    loadingFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 20,
    },
    loadingFooterText: {
        color: COLORS.textGray,
        fontSize: 13,
    },
});
