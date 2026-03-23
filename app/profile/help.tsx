// MatchDay - Help Center Screen
// FAQ with expandable accordion and contact support

import React, { useState } from 'react';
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
    ChevronDown,
    ChevronUp,
    Mail,
    MessageCircle,
    HelpCircle,
} from 'lucide-react-native';

// ============================================
// DESIGN TOKENS
// ============================================
const COLORS = {
    background: '#121212',
    card: '#1C1C1E',
    cardLight: '#2C2C2E',
    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E93',
    accent: '#0A84FF',
    accentGreen: '#30D158',
    border: '#38383A',
    backArrow: '#C7C7CC',
};

// ============================================
// FAQ DATA
// ============================================
const FAQ_DATA = [
    {
        id: '1',
        question: 'How do I log a match?',
        answer: 'Tap the "+" button in the bottom navigation bar, search for a team or match, select it, and fill in your experience details including rating, photos, and notes.',
    },
    {
        id: '2',
        question: 'How do I change my avatar?',
        answer: 'Go to Settings → Edit Profile, then tap on your profile picture or "Change Photo" to select a new image from your gallery.',
    },
    {
        id: '3',
        question: 'How do I follow other users?',
        answer: 'Visit a user\'s profile and tap the "Follow" button. You can also find users through the Explore tab or by viewing followers/following lists.',
    },
    {
        id: '4',
        question: 'How are badges earned?',
        answer: 'Badges are earned by completing various activities like logging matches, reaching milestones, following teams, and engaging with the community.',
    },
    {
        id: '5',
        question: 'Can I edit or delete a match log?',
        answer: 'Yes! Go to your Profile → Reviews tab, find the match you want to edit, tap on it, and use the edit or delete options in the menu.',
    },
    {
        id: '6',
        question: 'How do I enable/disable notifications?',
        answer: 'Navigate to Settings → Notifications toggle to control app notifications. You can also manage system notifications in your device settings.',
    },
    {
        id: '7',
        question: 'Is my data secure?',
        answer: 'Yes, we use industry-standard encryption and security practices to protect your data. See our Privacy Policy for more details.',
    },
];

// ============================================
// ACCORDION ITEM COMPONENT
// ============================================
interface AccordionItemProps {
    question: string;
    answer: string;
    isExpanded: boolean;
    onToggle: () => void;
}

const AccordionItem = ({ question, answer, isExpanded, onToggle }: AccordionItemProps) => (
    <View style={styles.accordionItem}>
        <TouchableOpacity
            style={styles.accordionHeader}
            onPress={onToggle}
            activeOpacity={0.7}
        >
            <Text style={styles.questionText}>{question}</Text>
            {isExpanded ? (
                <ChevronUp size={20} color={COLORS.accent} />
            ) : (
                <ChevronDown size={20} color={COLORS.textSecondary} />
            )}
        </TouchableOpacity>
        {isExpanded && (
            <View style={styles.accordionContent}>
                <Text style={styles.answerText}>{answer}</Text>
            </View>
        )}
    </View>
);

// ============================================
// MAIN COMPONENT
// ============================================
export default function HelpCenterScreen() {
    const router = useRouter();
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const insets = useSafeAreaInsets();

    const handleToggle = (id: string) => {
        setExpandedId(expandedId === id ? null : id);
    };

    const handleContactSupport = () => {
        Linking.openURL('mailto:support@matchday.app?subject=MatchDay Support Request');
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
                <Text style={styles.headerTitle}>Help Center</Text>
                <View style={styles.headerButton} />
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Hero Section */}
                <View style={styles.heroSection}>
                    <View style={styles.heroIconContainer}>
                        <HelpCircle size={40} color={COLORS.accentGreen} />
                    </View>
                    <Text style={styles.heroTitle}>How can we help?</Text>
                    <Text style={styles.heroSubtitle}>
                        Find answers to common questions below
                    </Text>
                </View>

                {/* FAQ Section */}
                <View style={styles.faqSection}>
                    <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
                    <View style={styles.faqCard}>
                        {FAQ_DATA.map((item, index) => (
                            <React.Fragment key={item.id}>
                                <AccordionItem
                                    question={item.question}
                                    answer={item.answer}
                                    isExpanded={expandedId === item.id}
                                    onToggle={() => handleToggle(item.id)}
                                />
                                {index < FAQ_DATA.length - 1 && <View style={styles.divider} />}
                            </React.Fragment>
                        ))}
                    </View>
                </View>

                {/* Contact Section */}
                <View style={styles.contactSection}>
                    <Text style={styles.sectionTitle}>Still need help?</Text>
                    <TouchableOpacity
                        style={styles.contactButton}
                        onPress={handleContactSupport}
                        activeOpacity={0.8}
                    >
                        <Mail size={20} color={COLORS.textPrimary} />
                        <Text style={styles.contactButtonText}>Contact Support</Text>
                    </TouchableOpacity>
                    <Text style={styles.contactHint}>
                        We typically respond within 24 hours
                    </Text>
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

    // Hero Section
    heroSection: {
        alignItems: 'center',
        paddingVertical: 32,
        paddingHorizontal: 24,
    },
    heroIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(48, 209, 88, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    heroTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: COLORS.textPrimary,
        marginBottom: 8,
    },
    heroSubtitle: {
        fontSize: 15,
        color: COLORS.textSecondary,
        textAlign: 'center',
    },

    // FAQ Section
    faqSection: {
        paddingHorizontal: 16,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '500',
        color: COLORS.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 12,
        marginLeft: 4,
    },
    faqCard: {
        backgroundColor: COLORS.card,
        borderRadius: 12,
        overflow: 'hidden',
    },
    accordionItem: {
        backgroundColor: COLORS.card,
    },
    accordionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
    },
    questionText: {
        flex: 1,
        fontSize: 16,
        fontWeight: '500',
        color: COLORS.textPrimary,
        marginRight: 12,
    },
    accordionContent: {
        paddingHorizontal: 16,
        paddingBottom: 16,
    },
    answerText: {
        fontSize: 15,
        color: COLORS.textSecondary,
        lineHeight: 22,
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginLeft: 16,
    },

    // Contact Section
    contactSection: {
        paddingHorizontal: 16,
        paddingTop: 32,
        alignItems: 'center',
    },
    contactButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.accent,
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 24,
        gap: 10,
        width: '100%',
    },
    contactButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    contactHint: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginTop: 12,
    },
});
