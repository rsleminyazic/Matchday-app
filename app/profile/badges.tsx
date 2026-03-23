// MatchDay - All Badges Screen
// Grid view of all available achievements and badges

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Platform,
    Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

const { width } = Dimensions.get('window');

// ============ COLORS ============
const COLORS = {
    background: '#121212',
    card: '#1E1E1E',
    cardLight: '#2A2A2A',
    accent: '#30D158',
    textWhite: '#FFFFFF',
    textGray: '#8E8E93',
    textMuted: '#6E6E73',
    border: 'rgba(255,255,255,0.08)',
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

// ============ BADGE DATA ============
const BADGES = [
    { id: '1', name: 'Stadium Goer', icon: '🏟️', color: '#4CAF50', active: true, description: 'Attended a live match' },
    { id: '2', name: 'Basketball Fan', icon: '🏀', color: '#FF9800', active: true, description: 'Logged a basketball game' },
    { id: '3', name: '10 Match Streak', icon: '🔟', color: '#2196F3', active: true, description: 'Logged 10 matches in a row' },
    { id: '4', name: 'Soccer Expert', icon: '⚽', color: '#00BCD4', active: true, description: 'Logged 50+ soccer matches' },
    { id: '5', name: 'Team Unlocked', icon: '🏆', color: '#9C27B0', active: true, description: 'Follow your first team' },
    { id: '6', name: 'Connected Teams', icon: '👥', color: '#673AB7', active: true, description: 'Connected 5+ teams' },
    { id: '7', name: 'Rank Badges', icon: '🎖️', color: '#FFC107', active: true, description: 'Earned a community rank' },
    { id: '8', name: 'Soccer Team', icon: '⚽', color: '#F44336', active: true, description: 'Follow a soccer team' },
    { id: '9', name: 'Verified Fan', icon: '✅', color: '#009688', active: true, description: 'Verified your account' },
    { id: '10', name: 'Rising Star', icon: '⭐', color: '#FF5722', active: true, description: 'Top 10% engagement' },
    { id: '11', name: 'Loyal Supporter', icon: '💖', color: '#E91E63', active: true, description: '1 year on MatchDay' },
    { id: '12', name: 'Champion', icon: '🔒', color: '#607D8B', active: false, description: 'Win a prediction contest' },
    { id: '13', name: 'Night Owl', icon: '🦉', color: '#37474F', active: false, description: 'Log 5 late-night matches' },
    { id: '14', name: 'Globe Trotter', icon: '🌍', color: '#795548', active: false, description: 'Log matches from 10 countries' },
    { id: '15', name: 'Hat Trick', icon: '🎩', color: '#8BC34A', active: false, description: 'Predict 3 correct scores' },
];

const BADGE_SIZE = (width - 48 - 24) / 3; // 3 columns with gaps

// ============ BADGE CARD ============
const BadgeCard = ({ badge }: { badge: typeof BADGES[0] }) => (
    <View style={[styles.badgeCard, !badge.active && styles.badgeCardLocked]}>
        <View style={[
            styles.badgeIconContainer,
            { backgroundColor: badge.active ? badge.color : COLORS.cardLight },
            !badge.active && styles.badgeIconLocked
        ]}>
            <Text style={styles.badgeIcon}>{badge.icon}</Text>
        </View>
        <Text style={[styles.badgeName, !badge.active && styles.badgeNameLocked]} numberOfLines={2}>
            {badge.name}
        </Text>
        <Text style={styles.badgeDescription} numberOfLines={2}>
            {badge.description}
        </Text>
        {!badge.active && (
            <View style={styles.lockedOverlay}>
                <Text style={styles.lockedText}>🔒</Text>
            </View>
        )}
    </View>
);

// ============ MAIN SCREEN ============
export default function BadgesScreen() {
    const unlockedCount = BADGES.filter(b => b.active).length;

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* HEADER */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <BackIcon />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>All Badges</Text>
                    <View style={styles.headerSpacer} />
                </View>

                {/* PROGRESS BANNER */}
                <View style={styles.progressBanner}>
                    <Text style={styles.progressText}>
                        <Text style={styles.progressCount}>{unlockedCount}</Text>
                        /{BADGES.length} Unlocked
                    </Text>
                    <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${(unlockedCount / BADGES.length) * 100}%` }]} />
                    </View>
                </View>

                {/* BADGES GRID */}
                <FlatList
                    data={BADGES}
                    keyExtractor={(item) => item.id}
                    numColumns={3}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.gridContent}
                    columnWrapperStyle={styles.gridRow}
                    renderItem={({ item }) => <BadgeCard badge={item} />}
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
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    headerSpacer: {
        width: 40,
    },

    // PROGRESS BANNER
    progressBanner: {
        backgroundColor: COLORS.card,
        marginHorizontal: 16,
        marginTop: 16,
        marginBottom: 8,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    progressText: {
        fontSize: 14,
        color: COLORS.textGray,
        marginBottom: 10,
    },
    progressCount: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.accent,
    },
    progressBar: {
        height: 6,
        backgroundColor: COLORS.cardLight,
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: COLORS.accent,
        borderRadius: 3,
    },

    // GRID
    gridContent: {
        padding: 16,
        paddingBottom: 100,
    },
    gridRow: {
        gap: 12,
        marginBottom: 12,
    },

    // BADGE CARD
    badgeCard: {
        width: BADGE_SIZE,
        backgroundColor: COLORS.card,
        borderRadius: 14,
        padding: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
        position: 'relative',
    },
    badgeCardLocked: {
        opacity: 0.6,
    },
    badgeIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.15,
                shadowRadius: 4,
            },
            android: {
                elevation: 3,
            },
        }),
    },
    badgeIconLocked: {
        borderWidth: 2,
        borderColor: COLORS.textMuted,
        borderStyle: 'dashed',
    },
    badgeIcon: {
        fontSize: 22,
    },
    badgeName: {
        fontSize: 11,
        fontWeight: '600',
        color: COLORS.textWhite,
        textAlign: 'center',
        marginBottom: 4,
        lineHeight: 14,
    },
    badgeNameLocked: {
        color: COLORS.textMuted,
    },
    badgeDescription: {
        fontSize: 9,
        color: COLORS.textMuted,
        textAlign: 'center',
        lineHeight: 12,
    },
    lockedOverlay: {
        position: 'absolute',
        top: 8,
        right: 8,
    },
    lockedText: {
        fontSize: 12,
    },
});
