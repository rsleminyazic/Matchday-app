// MatchDay - About App Screen
// App information, version, and legal links

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
    ChevronLeft,
    ChevronRight,
    FileText,
    Shield,
    Star,
    Heart,
} from 'lucide-react-native';

// ============================================
// DESIGN TOKENS
// ============================================
const COLORS = {
    background: '#121212',
    card: '#1C1C1E',
    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E93',
    accent: '#0A84FF',
    accentGreen: '#30D158',
    border: '#38383A',
    backArrow: '#C7C7CC',
};

// ============================================
// LINK ROW COMPONENT
// ============================================
interface LinkRowProps {
    icon: React.ReactNode;
    label: string;
    onPress: () => void;
    isLast?: boolean;
}

const LinkRow = ({ icon, label, onPress, isLast }: LinkRowProps) => (
    <TouchableOpacity
        style={styles.linkRow}
        onPress={onPress}
        activeOpacity={0.6}
    >
        <View style={styles.linkLeft}>
            {icon}
            <Text style={styles.linkLabel}>{label}</Text>
        </View>
        <ChevronRight size={20} color={COLORS.textSecondary} />
        {!isLast && <View style={styles.linkDivider} />}
    </TouchableOpacity>
);

// ============================================
// MAIN COMPONENT
// ============================================
export default function AboutScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const handleOpenTerms = () => {
        Linking.openURL('https://matchday.app/terms');
    };

    const handleOpenPrivacy = () => {
        Linking.openURL('https://matchday.app/privacy');
    };

    const handleRateApp = () => {
        // Would open app store in production
        Linking.openURL('https://apps.apple.com');
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.headerButton}
                    onPress={() => router.back()}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <ChevronLeft size={28} color={COLORS.backArrow} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>About</Text>
                <View style={styles.headerButton} />
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* App Logo & Info */}
                <View style={styles.logoSection}>
                    <View style={styles.logoContainer}>
                        <Text style={styles.logoEmoji}>⚽</Text>
                    </View>
                    <Text style={styles.appName}>MatchDay</Text>
                    <Text style={styles.appTagline}>Track Your Sports Journey</Text>
                    <View style={styles.versionBadge}>
                        <Text style={styles.versionText}>Version 3.1.2</Text>
                    </View>
                </View>

                {/* Links Section */}
                <View style={styles.linksSection}>
                    <View style={styles.linksCard}>
                        <LinkRow
                            icon={<FileText size={20} color={COLORS.accent} />}
                            label="Terms of Service"
                            onPress={handleOpenTerms}
                        />
                        <LinkRow
                            icon={<Shield size={20} color={COLORS.accentGreen} />}
                            label="Privacy Policy"
                            onPress={handleOpenPrivacy}
                        />
                        <LinkRow
                            icon={<Star size={20} color="#FFD60A" />}
                            label="Rate the App"
                            onPress={handleRateApp}
                            isLast
                        />
                    </View>
                </View>

                {/* Credits */}
                <View style={styles.creditsSection}>
                    <View style={styles.madeWith}>
                        <Text style={styles.madeWithText}>Made with</Text>
                        <Heart size={16} color="#FF3B30" fill="#FF3B30" />
                        <Text style={styles.madeWithText}>for sports fans</Text>
                    </View>
                    <Text style={styles.copyrightText}>
                        © 2026 MatchDay. All rights reserved.
                    </Text>
                </View>

                {/* Tech Stack (Easter Egg) */}
                <View style={styles.techSection}>
                    <Text style={styles.techTitle}>Built With</Text>
                    <View style={styles.techRow}>
                        <View style={styles.techBadge}>
                            <Text style={styles.techBadgeText}>React Native</Text>
                        </View>
                        <View style={styles.techBadge}>
                            <Text style={styles.techBadgeText}>Expo</Text>
                        </View>
                        <View style={styles.techBadge}>
                            <Text style={styles.techBadgeText}>TypeScript</Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

// ============================================
// STYLES
// ============================================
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
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    headerButton: {
        width: 40,
        padding: 4,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
    },

    // Logo Section
    logoSection: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    logoContainer: {
        width: 100,
        height: 100,
        borderRadius: 24,
        backgroundColor: COLORS.card,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    logoEmoji: {
        fontSize: 48,
    },
    appName: {
        fontSize: 28,
        fontWeight: '700',
        color: COLORS.textPrimary,
        marginBottom: 4,
    },
    appTagline: {
        fontSize: 15,
        color: COLORS.textSecondary,
        marginBottom: 16,
    },
    versionBadge: {
        backgroundColor: COLORS.card,
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 20,
    },
    versionText: {
        fontSize: 13,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },

    // Links Section
    linksSection: {
        paddingHorizontal: 16,
    },
    linksCard: {
        backgroundColor: COLORS.card,
        borderRadius: 12,
        overflow: 'hidden',
    },
    linkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        position: 'relative',
    },
    linkLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    linkLabel: {
        fontSize: 16,
        color: COLORS.textPrimary,
    },
    linkDivider: {
        position: 'absolute',
        bottom: 0,
        left: 48,
        right: 0,
        height: 1,
        backgroundColor: COLORS.border,
    },

    // Credits Section
    creditsSection: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    madeWith: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    madeWithText: {
        fontSize: 14,
        color: COLORS.textSecondary,
    },
    copyrightText: {
        fontSize: 12,
        color: COLORS.textSecondary,
    },

    // Tech Section
    techSection: {
        alignItems: 'center',
        paddingHorizontal: 16,
    },
    techTitle: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginBottom: 12,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    techRow: {
        flexDirection: 'row',
        gap: 8,
    },
    techBadge: {
        backgroundColor: COLORS.card,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    techBadgeText: {
        fontSize: 12,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
});
