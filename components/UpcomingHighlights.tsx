// MatchDay - Haftanın Dev Maçları Component
// Premium carousel showcasing the biggest matches of the week

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    Dimensions,
    Modal,
    Platform,
    ImageBackground,
} from 'react-native';
import { getUpcomingMatches, FootballMatch } from '../services/apiFootball';
import Svg, { Path, Circle as SvgCircle, Defs, LinearGradient, Stop, Rect as SvgRect } from 'react-native-svg';

const { width } = Dimensions.get('window');
const CARD_WIDTH = 280;
const CARD_HEIGHT = 180;

// Stadium background
const stadiumBg = require('../assets/stadium-bg.jpg');

// ============ COLORS ============
const COLORS = {
    background: '#0D0D0D',
    card: '#1A1A1A',
    cardDark: '#141414',
    textWhite: '#FFFFFF',
    textGray: '#888888',
    textMuted: '#555555',
    border: 'rgba(255,255,255,0.12)',
    primary: '#4C7F49',
    accent: '#5AC8FA',
    gold: '#FFD700',
    modalBg: 'rgba(0,0,0,0.9)',
};

// ============ LEAGUE BADGE COLORS ============
const LEAGUE_COLORS: { [key: number]: string } = {
    2: '#0D1B3E',    // UCL - Dark Blue
    3: '#FF6B00',    // UEL - Orange
    39: '#3D195B',   // Premier League - Purple
    140: '#FF4500',  // La Liga - Orange/Red
    135: '#004D98',  // Serie A - Blue
    78: '#D20515',   // Bundesliga - Red
    61: '#091C3E',   // Ligue 1 - Dark Blue
    203: '#E30A17',  // Süper Lig - Red
};

// ============ BIG MATCH PRIORITY ============
// Higher score = bigger match (derbies, top teams, UCL etc)
const BIG_MATCH_LEAGUES = [2, 3, 39, 140, 135, 78]; // UCL, UEL, EPL, LaLiga, SerieA, Bundesliga
const DERBY_KEYWORDS = [
    'manchester', 'liverpool', 'arsenal', 'chelsea', 'tottenham',
    'real madrid', 'barcelona', 'atletico',
    'juventus', 'inter', 'milan', 'roma',
    'bayern', 'dortmund',
    'psg', 'marseille', 'lyon',
    'galatasaray', 'fenerbahce', 'besiktas'
];

// ============ CLOSE ICON ============
const CloseIcon = () => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
            d="M18 6L6 18M6 6l12 12"
            stroke="#fff"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

// ============ FIRE ICON ============
const FireIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path
            d="M12 2C12 2 8 6 8 10C8 14 12 18 12 22C12 22 16 18 16 14C16 10 12 6 12 2Z"
            fill="#FF6B35"
            stroke="#FF6B35"
            strokeWidth={1}
        />
        <Path
            d="M12 8C12 8 10 10 10 12C10 14 12 16 12 18C12 18 14 16 14 14C14 12 12 10 12 8Z"
            fill="#FFD700"
        />
    </Svg>
);

// ============ CLOCK ICON ============
const ClockIcon = () => (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
        <SvgCircle cx="12" cy="12" r="10" stroke={COLORS.accent} strokeWidth={2} />
        <Path
            d="M12 6v6l4 2"
            stroke={COLORS.accent}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

// ============ CALENDAR ICON ============
const CalendarIcon = () => (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
        <Path
            d="M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z"
            stroke={COLORS.textGray}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

// ============ TEAM LOGO ============
const TeamLogo = ({ uri, size = 48, glow = false }: { uri: string; size?: number; glow?: boolean }) => (
    <View style={[
        styles.logoContainer,
        { width: size, height: size },
        glow && styles.logoGlow
    ]}>
        {uri ? (
            <Image
                source={{ uri }}
                style={[styles.logoImage, { width: size, height: size }]}
                resizeMode="contain"
            />
        ) : (
            <View style={[styles.logoPlaceholder, { width: size, height: size }]}>
                <Text style={styles.logoPlaceholderText}>?</Text>
            </View>
        )}
    </View>
);

// ============ MATCH DETAIL MODAL ============
const MatchDetailModal = ({
    match,
    visible,
    onClose
}: {
    match: FootballMatch | null;
    visible: boolean;
    onClose: () => void;
}) => {
    if (!match) return null;

    const leagueColor = LEAGUE_COLORS[match.leagueId] || COLORS.card;

    const getDateInfo = () => {
        const now = new Date();
        const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        const tomorrowDate = new Date(now);
        tomorrowDate.setDate(tomorrowDate.getDate() + 1);
        const tomorrowLocal = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth() + 1).padStart(2, '0')}-${String(tomorrowDate.getDate()).padStart(2, '0')}`;

        if (match.rawDate === todayLocal) {
            return { label: 'Bugün', time: match.time };
        } else if (match.rawDate === tomorrowLocal) {
            return { label: 'Yarın', time: match.time };
        } else {
            return { label: match.fullDate, time: match.time };
        }
    };

    const dateInfo = getDateInfo();

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <TouchableOpacity
                    style={styles.modalBackground}
                    activeOpacity={1}
                    onPress={onClose}
                />

                <View style={styles.modalContent}>
                    <TouchableOpacity
                        style={styles.closeButton}
                        onPress={onClose}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <CloseIcon />
                    </TouchableOpacity>

                    <View style={[styles.modalLeagueBadge, { backgroundColor: leagueColor }]}>
                        <Text style={styles.modalLeagueText}>{match.league}</Text>
                    </View>

                    <View style={styles.modalTeamsContainer}>
                        <View style={styles.modalTeamColumn}>
                            <TeamLogo uri={match.logoHome} size={72} />
                            <Text style={styles.modalTeamName} numberOfLines={2}>
                                {match.homeTeam}
                            </Text>
                        </View>

                        <View style={styles.modalVsContainer}>
                            <Text style={styles.modalVsText}>VS</Text>
                        </View>

                        <View style={styles.modalTeamColumn}>
                            <TeamLogo uri={match.logoAway} size={72} />
                            <Text style={styles.modalTeamName} numberOfLines={2}>
                                {match.awayTeam}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.modalInfoRow}>
                        <View style={styles.modalInfoItem}>
                            <CalendarIcon />
                            <Text style={styles.modalInfoText}>{dateInfo.label}</Text>
                        </View>
                        <View style={styles.modalInfoItem}>
                            <ClockIcon />
                            <Text style={[styles.modalInfoText, { color: COLORS.accent }]}>
                                {dateInfo.time}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.statusBadge}>
                        <Text style={styles.statusText}>🔥 Dev Maç</Text>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

// ============ PREMIUM MATCH CARD ============
const PremiumMatchCard = ({
    match,
    onPress
}: {
    match: FootballMatch;
    onPress: (match: FootballMatch) => void;
}) => {
    const getDateLabel = () => {
        const now = new Date();
        const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        const tomorrowDate = new Date(now);
        tomorrowDate.setDate(tomorrowDate.getDate() + 1);
        const tomorrowLocal = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth() + 1).padStart(2, '0')}-${String(tomorrowDate.getDate()).padStart(2, '0')}`;

        if (match.rawDate === todayLocal) {
            return { day: 'Bugün', time: match.time };
        } else if (match.rawDate === tomorrowLocal) {
            return { day: 'Yarın', time: match.time };
        } else {
            return { day: match.date, time: match.time };
        }
    };

    const dateLabel = getDateLabel();
    const leagueColor = LEAGUE_COLORS[match.leagueId] || COLORS.primary;

    return (
        <TouchableOpacity
            style={styles.premiumCard}
            onPress={() => onPress(match)}
            activeOpacity={0.9}
        >
            <ImageBackground
                source={stadiumBg}
                style={styles.cardBackground}
                imageStyle={styles.cardBackgroundImage}
                resizeMode="cover"
            >
                {/* Dark Overlay */}
                <View style={styles.cardOverlay}>
                    {/* Top Row - League & Date */}
                    <View style={styles.cardTopRow}>
                        <View style={[styles.premiumLeagueBadge, { backgroundColor: leagueColor }]}>
                            <Text style={styles.premiumLeagueText} numberOfLines={1}>
                                {match.league}
                            </Text>
                        </View>
                        <View style={styles.dateTimeBadge}>
                            <Text style={styles.dateTimeText}>{dateLabel.day} • {dateLabel.time}</Text>
                        </View>
                    </View>

                    {/* Teams Section */}
                    <View style={styles.premiumTeamsContainer}>
                        {/* Home Team */}
                        <View style={styles.premiumTeamColumn}>
                            <TeamLogo uri={match.logoHome} size={56} glow />
                            <Text style={styles.premiumTeamName} numberOfLines={1}>
                                {match.homeTeam}
                            </Text>
                        </View>

                        {/* VS Badge */}
                        <View style={styles.vsBadge}>
                            <Text style={styles.vsText}>VS</Text>
                        </View>

                        {/* Away Team */}
                        <View style={styles.premiumTeamColumn}>
                            <TeamLogo uri={match.logoAway} size={56} glow />
                            <Text style={styles.premiumTeamName} numberOfLines={1}>
                                {match.awayTeam}
                            </Text>
                        </View>
                    </View>

                    {/* Bottom Glow Line */}
                    <View style={[styles.glowLine, { backgroundColor: leagueColor }]} />
                </View>
            </ImageBackground>
        </TouchableOpacity>
    );
};

// ============ HELPER: Filter Big Matches ============
const filterBigMatches = (matches: FootballMatch[]): FootballMatch[] => {
    // Score each match based on importance
    const scoredMatches = matches.map(match => {
        let score = 0;

        // UCL/UEL matches get highest priority
        if (match.leagueId === 2) score += 100; // UCL
        if (match.leagueId === 3) score += 80;  // UEL

        // Top 5 leagues
        if (BIG_MATCH_LEAGUES.includes(match.leagueId)) score += 30;

        // Check for big teams
        const homeTeamLower = match.homeTeam.toLowerCase();
        const awayTeamLower = match.awayTeam.toLowerCase();

        DERBY_KEYWORDS.forEach(keyword => {
            if (homeTeamLower.includes(keyword)) score += 20;
            if (awayTeamLower.includes(keyword)) score += 20;
        });

        return { match, score };
    });

    // Sort by score and take top 7
    return scoredMatches
        .sort((a, b) => b.score - a.score)
        .slice(0, 7)
        .map(item => item.match);
};

// ============ MAIN COMPONENT ============
export default function UpcomingHighlights() {
    const [matches, setMatches] = useState<FootballMatch[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedMatch, setSelectedMatch] = useState<FootballMatch | null>(null);
    const [modalVisible, setModalVisible] = useState(false);

    useEffect(() => {
        loadBigMatches();
    }, []);

    const loadBigMatches = async () => {
        setLoading(true);
        setError(null);
        try {
            const upcoming = await getUpcomingMatches();
            // Filter to get only the biggest matches
            const bigMatches = filterBigMatches(upcoming);
            setMatches(bigMatches);
        } catch (err) {
            console.error('Error loading big matches:', err);
            setError('Maçlar yüklenemedi');
        } finally {
            setLoading(false);
        }
    };

    const handleCardPress = (match: FootballMatch) => {
        setSelectedMatch(match);
        setModalVisible(true);
    };

    const handleCloseModal = () => {
        setModalVisible(false);
        setSelectedMatch(null);
    };

    // Don't render section if no data and not loading
    if (!loading && matches.length === 0) {
        return null;
    }

    return (
        <View style={styles.container}>
            {/* Section Header - Premium Style */}
            <View style={styles.header}>
                <View style={styles.headerContent}>
                    <Text style={styles.sectionTitle}>🔥 Haftanın Dev Maçları</Text>
                    <Text style={styles.sectionSubtitle}>Büyük maçları kaçırma</Text>
                </View>
            </View>

            {/* Loading State */}
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color={COLORS.gold} />
                    <Text style={styles.loadingText}>Dev maçlar yükleniyor...</Text>
                </View>
            ) : (
                /* Premium Match Cards Carousel */
                <FlatList
                    data={matches}
                    keyExtractor={(item) => item.apiId}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    snapToInterval={CARD_WIDTH + 12}
                    decelerationRate="fast"
                    renderItem={({ item }) => (
                        <PremiumMatchCard match={item} onPress={handleCardPress} />
                    )}
                />
            )}

            {/* Match Detail Modal */}
            <MatchDetailModal
                match={selectedMatch}
                visible={modalVisible}
                onClose={handleCloseModal}
            />
        </View>
    );
}

// ============ STYLES ============
const styles = StyleSheet.create({
    container: {
        marginBottom: 16,
    },
    header: {
        paddingHorizontal: 20,
        marginBottom: 16,
    },
    headerContent: {
        gap: 2,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.textWhite,
        letterSpacing: 0.3,
    },
    sectionSubtitle: {
        fontSize: 13,
        color: COLORS.textGray,
        fontWeight: '400',
    },
    loadingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        gap: 10,
    },
    loadingText: {
        color: COLORS.textGray,
        fontSize: 14,
    },
    listContent: {
        paddingLeft: 20,
        paddingRight: 8,
    },

    // Premium Card Styles
    premiumCard: {
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        borderRadius: 20,
        marginRight: 12,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.4,
                shadowRadius: 12,
            },
            android: {
                elevation: 10,
            },
        }),
    },
    cardBackground: {
        flex: 1,
    },
    cardBackgroundImage: {
        borderRadius: 20,
    },
    cardOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        padding: 14,
        justifyContent: 'space-between',
    },
    cardTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    premiumLeagueBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        maxWidth: 140,
    },
    premiumLeagueText: {
        fontSize: 11,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    dateTimeBadge: {
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    dateTimeText: {
        fontSize: 11,
        fontWeight: '500',
        color: COLORS.textWhite,
    },
    premiumTeamsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 4,
    },
    premiumTeamColumn: {
        flex: 1,
        alignItems: 'center',
        gap: 8,
    },
    premiumTeamName: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.textWhite,
        textAlign: 'center',
        textShadowColor: 'rgba(0,0,0,0.8)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    vsBadge: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    vsText: {
        fontSize: 14,
        fontWeight: '800',
        color: COLORS.textWhite,
    },
    glowLine: {
        height: 3,
        borderRadius: 2,
        marginTop: 8,
    },

    // Logo Styles
    logoContainer: {
        borderRadius: 28,
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    logoGlow: {
        ...Platform.select({
            ios: {
                shadowColor: '#fff',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
            },
            android: {
                elevation: 4,
            },
        }),
    },
    logoImage: {
        borderRadius: 28,
    },
    logoPlaceholder: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#333',
        borderRadius: 28,
    },
    logoPlaceholderText: {
        color: '#666',
        fontSize: 16,
        fontWeight: '600',
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBackground: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: COLORS.modalBg,
    },
    modalContent: {
        width: width - 48,
        backgroundColor: COLORS.card,
        borderRadius: 24,
        padding: 24,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.4,
                shadowRadius: 16,
            },
            android: {
                elevation: 16,
            },
        }),
    },
    closeButton: {
        position: 'absolute',
        top: 16,
        right: 16,
        zIndex: 10,
        padding: 4,
    },
    modalLeagueBadge: {
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 12,
        marginBottom: 24,
    },
    modalLeagueText: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    modalTeamsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 24,
    },
    modalTeamColumn: {
        flex: 1,
        alignItems: 'center',
        gap: 10,
    },
    modalTeamName: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textWhite,
        textAlign: 'center',
    },
    modalVsContainer: {
        paddingHorizontal: 16,
    },
    modalVsText: {
        fontSize: 16,
        fontWeight: '800',
        color: COLORS.textMuted,
    },
    modalInfoRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 32,
        marginBottom: 20,
    },
    modalInfoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    modalInfoText: {
        fontSize: 14,
        fontWeight: '500',
        color: COLORS.textGray,
    },
    statusBadge: {
        backgroundColor: 'rgba(255, 107, 53, 0.2)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    statusText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#FF6B35',
    },
});
