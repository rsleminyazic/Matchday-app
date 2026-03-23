// MatchDay - Post Options Bottom Sheet
// A premium dark-mode bottom sheet for post moderation actions

import React, { useEffect, useRef, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    TouchableWithoutFeedback,
    Animated,
    Dimensions,
} from 'react-native';
import Svg, { Path, Circle as SvgCircle, Line } from 'react-native-svg';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_HEIGHT = 340;

// ============ COLORS ============
const COLORS = {
    overlay: 'rgba(0, 0, 0, 0.65)',
    sheetBg: '#1C1C1E',
    cancelBg: '#2C3440',
    iconBgRed: 'rgba(255, 69, 58, 0.15)',
    iconBgGray: 'rgba(160, 160, 170, 0.15)',
    red: '#FF453A',
    redMuted: 'rgba(255, 69, 58, 0.7)',
    textWhite: '#FFFFFF',
    textGray: '#8E8E93',
    textMuted: '#636366',
    separator: 'rgba(255, 255, 255, 0.06)',
    handle: 'rgba(255, 255, 255, 0.20)',
};

// ============ ICONS ============
const BlockIcon = ({ color = COLORS.red }: { color?: string }) => (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <SvgCircle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
        <Line x1={5.5} y1={5.5} x2={18.5} y2={18.5} stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
);

const HideIcon = ({ color = COLORS.textGray }: { color?: string }) => (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
            d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <Path d="M1 1l22 22" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const ReportIcon = ({ color = COLORS.textGray }: { color?: string }) => (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
            d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

// ============ TYPES ============
export interface PostOptionsBottomSheetProps {
    visible: boolean;
    userName: string;
    onBlock: () => void;
    onHide: () => void;
    onReport?: () => void;
    onClose: () => void;
}

// ============ MENU ITEM ============
interface MenuItemProps {
    icon: React.ReactNode;
    title: string;
    subtitle: string;
    isDestructive?: boolean;
    onPress: () => void;
    isLast?: boolean;
}

const MenuItem = ({ icon, title, subtitle, isDestructive, onPress, isLast }: MenuItemProps) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.6}>
        <View style={[styles.iconCircle, isDestructive ? styles.iconCircleRed : styles.iconCircleGray]}>
            {icon}
        </View>
        <View style={[styles.menuTextContainer, !isLast && styles.menuItemBorder]}>
            <Text style={[styles.menuTitle, isDestructive && styles.menuTitleRed]}>{title}</Text>
            <Text style={[styles.menuSubtitle, isDestructive && styles.menuSubtitleRed]}>{subtitle}</Text>
        </View>
    </TouchableOpacity>
);

// ============ COMPONENT ============
export const PostOptionsBottomSheet = ({
    visible,
    userName,
    onBlock,
    onHide,
    onReport,
    onClose,
}: PostOptionsBottomSheetProps) => {
    const translateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
    const overlayOpacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            // Slide in
            Animated.parallel([
                Animated.spring(translateY, {
                    toValue: 0,
                    useNativeDriver: true,
                    damping: 20,
                    stiffness: 200,
                    mass: 0.8,
                }),
                Animated.timing(overlayOpacity, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            // Reset for next open
            translateY.setValue(SHEET_HEIGHT);
            overlayOpacity.setValue(0);
        }
    }, [visible]);

    const handleClose = useCallback(() => {
        Animated.parallel([
            Animated.timing(translateY, {
                toValue: SHEET_HEIGHT,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(overlayOpacity, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }),
        ]).start(() => onClose());
    }, [onClose, translateY, overlayOpacity]);

    const handleBlock = useCallback(() => {
        handleClose();
        setTimeout(() => onBlock(), 250);
    }, [handleClose, onBlock]);

    const handleHide = useCallback(() => {
        handleClose();
        setTimeout(() => onHide(), 250);
    }, [handleClose, onHide]);

    const handleReport = useCallback(() => {
        handleClose();
        if (onReport) {
            setTimeout(() => onReport(), 250);
        }
    }, [handleClose, onReport]);

    if (!visible) return null;

    return (
        <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
            {/* Backdrop */}
            <TouchableWithoutFeedback onPress={handleClose}>
                <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]} />
            </TouchableWithoutFeedback>

            {/* Sheet */}
            <Animated.View style={[styles.sheetContainer, { transform: [{ translateY }] }]}>
                {/* Handle */}
                <View style={styles.handleRow}>
                    <View style={styles.handle} />
                </View>

                {/* Menu Items */}
                <View style={styles.menuList}>
                    <MenuItem
                        icon={<BlockIcon />}
                        title={`@${userName} kullanıcısını engelle`}
                        subtitle="Bu kullanıcıyı bir daha görmeyeceksin"
                        isDestructive
                        onPress={handleBlock}
                    />
                    <MenuItem
                        icon={<HideIcon />}
                        title="Gönderiyi gizle"
                        subtitle="Bu tür gönderileri daha az gör"
                        onPress={handleHide}
                    />
                    <MenuItem
                        icon={<ReportIcon />}
                        title="Şikayet et"
                        subtitle="Sorunlu içeriği bildir"
                        onPress={handleReport}
                        isLast
                    />
                </View>

                {/* Cancel Button */}
                <TouchableOpacity style={styles.cancelButton} onPress={handleClose} activeOpacity={0.7}>
                    <Text style={styles.cancelText}>İptal</Text>
                </TouchableOpacity>
            </Animated.View>
        </Modal>
    );
};

// ============ STYLES ============
const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: COLORS.overlay,
    },
    sheetContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: COLORS.sheetBg,
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
        paddingBottom: 34, // safe area
    },

    // Handle
    handleRow: {
        alignItems: 'center',
        paddingTop: 10,
        paddingBottom: 6,
    },
    handle: {
        width: 38,
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.handle,
    },

    // Menu List
    menuList: {
        paddingHorizontal: 16,
        paddingTop: 4,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
    },
    menuItemBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.separator,
    },
    iconCircle: {
        width: 42,
        height: 42,
        borderRadius: 21,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    iconCircleRed: {
        backgroundColor: COLORS.iconBgRed,
    },
    iconCircleGray: {
        backgroundColor: COLORS.iconBgGray,
    },
    menuTextContainer: {
        flex: 1,
        paddingBottom: 14,
    },
    menuTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 3,
    },
    menuTitleRed: {
        color: COLORS.red,
    },
    menuSubtitle: {
        fontSize: 13,
        color: COLORS.textMuted,
        lineHeight: 17,
    },
    menuSubtitleRed: {
        color: COLORS.redMuted,
    },

    // Cancel Button
    cancelButton: {
        marginHorizontal: 16,
        marginTop: 12,
        height: 54,
        borderRadius: 14,
        backgroundColor: COLORS.cancelBg,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelText: {
        fontSize: 17,
        fontWeight: '700',
        color: COLORS.textWhite,
    },
});
