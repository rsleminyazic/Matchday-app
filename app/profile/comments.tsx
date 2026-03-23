// MatchDay - Comment Controls Screen
// Radio group for controlling who can comment on posts

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Check, Users, UserCheck, User, Ban } from 'lucide-react-native';

// ============================================
// DESIGN TOKENS
// ============================================
const COLORS = {
    background: '#121212',
    card: '#1C1C1E',
    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E93',
    border: '#38383A',
    backArrow: '#C7C7CC',
    accent: '#0A84FF',
};

// ============================================
// COMMENT OPTIONS
// ============================================
interface CommentOption {
    id: string;
    label: string;
    description: string;
    icon: React.ReactNode;
}

const COMMENT_OPTIONS: CommentOption[] = [
    {
        id: 'everyone',
        label: 'Everyone',
        description: 'Anyone on MatchDay can comment',
        icon: <Users size={22} color={COLORS.textSecondary} />,
    },
    {
        id: 'following',
        label: 'People You Follow',
        description: 'Only accounts you follow can comment',
        icon: <UserCheck size={22} color={COLORS.textSecondary} />,
    },
    {
        id: 'followers',
        label: 'Your Followers',
        description: 'Only your followers can comment',
        icon: <User size={22} color={COLORS.textSecondary} />,
    },
    {
        id: 'none',
        label: 'No One',
        description: 'Comments are disabled on your posts',
        icon: <Ban size={22} color={COLORS.textSecondary} />,
    },
];

// ============================================
// RADIO ROW COMPONENT
// ============================================
interface RadioRowProps {
    option: CommentOption;
    isSelected: boolean;
    onSelect: () => void;
    isLast?: boolean;
}

const RadioRow = ({ option, isSelected, onSelect, isLast }: RadioRowProps) => (
    <TouchableOpacity
        style={styles.radioRow}
        onPress={onSelect}
        activeOpacity={0.6}
    >
        <View style={styles.radioLeft}>
            <View style={styles.radioIcon}>{option.icon}</View>
            <View style={styles.radioTextContainer}>
                <Text style={styles.radioLabel}>{option.label}</Text>
                <Text style={styles.radioDescription}>{option.description}</Text>
            </View>
        </View>
        {isSelected && (
            <Check size={22} color={COLORS.accent} strokeWidth={3} />
        )}
        {!isLast && <View style={styles.separator} />}
    </TouchableOpacity>
);

// ============================================
// MAIN COMPONENT
// ============================================
export default function CommentControlsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [selectedOption, setSelectedOption] = useState('everyone');

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.back()}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <ChevronLeft size={28} color={COLORS.backArrow} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Comments</Text>
                <View style={styles.headerSpacer} />
            </View>

            {/* Content */}
            <View style={styles.content}>
                {/* Description */}
                <Text style={styles.description}>
                    Choose who is allowed to comment on your posts.
                </Text>

                {/* Radio Options */}
                <View style={styles.optionsCard}>
                    {COMMENT_OPTIONS.map((option, index) => (
                        <RadioRow
                            key={option.id}
                            option={option}
                            isSelected={selectedOption === option.id}
                            onSelect={() => setSelectedOption(option.id)}
                            isLast={index === COMMENT_OPTIONS.length - 1}
                        />
                    ))}
                </View>

                {/* Footer Note */}
                <Text style={styles.footerNote}>
                    This setting applies to all your past and future posts.
                    People who are mentioned in your posts can always comment.
                </Text>
            </View>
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
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    headerSpacer: {
        width: 36,
    },
    content: {
        flex: 1,
        paddingHorizontal: 16,
        paddingTop: 20,
    },
    description: {
        fontSize: 15,
        color: COLORS.textSecondary,
        marginBottom: 20,
        lineHeight: 22,
    },
    optionsCard: {
        backgroundColor: COLORS.card,
        borderRadius: 12,
        overflow: 'hidden',
    },
    radioRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 16,
        position: 'relative',
    },
    radioLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    radioIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: COLORS.background,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    radioTextContainer: {
        flex: 1,
    },
    radioLabel: {
        fontSize: 16,
        fontWeight: '500',
        color: COLORS.textPrimary,
        marginBottom: 2,
    },
    radioDescription: {
        fontSize: 13,
        color: COLORS.textSecondary,
    },
    separator: {
        position: 'absolute',
        bottom: 0,
        left: 70,
        right: 0,
        height: StyleSheet.hairlineWidth,
        backgroundColor: COLORS.border,
    },
    footerNote: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginTop: 16,
        marginHorizontal: 4,
        lineHeight: 18,
    },
});
