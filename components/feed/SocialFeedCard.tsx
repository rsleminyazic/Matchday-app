// MatchDay - Social Feed Card Component
// Memoized card for optimized list rendering

import React, { memo, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ImageBackground, Animated } from 'react-native';
import { router } from 'expo-router';
import { FeedPost } from '../../stores/feedStore';
import { HeartIcon, CommentIcon, BookmarkIcon, MoreIcon } from '../shared/Icons';
import { Avatar } from '../shared/Avatar';
import { TeamLogo } from '../shared/TeamLogo';
import { StarRating } from '../shared/StarRating';

// Stadium background
const stadiumBg = require('../../assets/stadium-bg.jpg');

const COLORS = {
    background: '#0A0A0A',
    card: '#161616',
    cardBorder: 'rgba(255,255,255,0.08)',
    textWhite: '#FFFFFF',
    textGray: '#9A9A9A',
    like: '#FF4B4B',
    accent: '#00C853',
    saved: '#00C853',
};

// ============ HELPERS ============
const formatTimeAgo = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
};

const formatCount = (count: number): string => {
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
    return count.toString();
};

// ============ PROPS ============
export interface SocialFeedCardProps {
    post: FeedPost;
    currentUserId?: string;
    onLike: (id: string) => void;
    onSave: (id: string) => void;
    onMore?: (post: FeedPost) => void;
    isDetailView?: boolean;
}

// ============ COMPONENT ============
const SocialFeedCardInner = ({ post, currentUserId, onLike, onSave, onMore, isDetailView }: SocialFeedCardProps) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handleLike = () => {
        Animated.sequence([
            Animated.spring(scaleAnim, {
                toValue: 1.3,
                useNativeDriver: true,
                speed: 50,
                bounciness: 12,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                useNativeDriver: true,
                speed: 50,
                bounciness: 12,
            }),
        ]).start();
        onLike(post.id);
    };

    const handleSave = () => {
        onSave(post.id);
    };

    const handleOpenDetail = () => {
        if (!isDetailView) {
            router.push(`/feed/${post.id}` as any);
        }
    };

    const handleOpenProfile = () => {
        if (currentUserId && post.userId === currentUserId) {
            router.push('/(tabs)/profile' as any);
        } else {
            router.push(`/profile/user/${post.userId}` as any);
        }
    };

    const handleMore = () => {
        onMore?.(post);
    };

    return (
        <TouchableOpacity onPress={handleOpenDetail} activeOpacity={isDetailView ? 1 : 0.9} disabled={isDetailView}>
            <ImageBackground
                source={stadiumBg}
                style={styles.card}
                imageStyle={styles.cardImage}
                resizeMode="cover"
            >
                {/* Dark overlay for text readability */}
                <View style={styles.cardOverlay}>
                    {/* User Header */}
                    <View style={styles.cardHeader}>
                        <TouchableOpacity style={styles.userInfo} onPress={handleOpenProfile} activeOpacity={0.7}>
                            <Avatar uri={post.userAvatar} label={post.userName.charAt(0)} color={post.avatarColor} />
                            <View style={styles.userTextContainer}>
                                <Text style={styles.userName}>{post.userName}</Text>
                                <Text style={styles.timeAgo}>{formatTimeAgo(post.timestamp)}</Text>
                            </View>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.moreButton} onPress={handleMore}>
                            <MoreIcon />
                        </TouchableOpacity>
                    </View>

                    {/* Match Info & Rating */}
                    <View style={styles.matchContainer}>
                        <View style={styles.teamsRow}>
                            <View style={styles.teamColumn}>
                                <TeamLogo uri={post.match.homeLogo} />
                                <Text style={styles.teamAcronym}>{post.match.homeAcronym}</Text>
                            </View>

                            <View style={styles.scoreCenter}>
                                <Text style={styles.scoreText}>
                                    {post.match.scoreHome}-{post.match.scoreAway}
                                </Text>
                                <Text style={styles.fullTimeText}>FULL TIME</Text>
                            </View>

                            <View style={styles.teamColumn}>
                                <TeamLogo uri={post.match.awayLogo} />
                                <Text style={styles.teamAcronym}>{post.match.awayAcronym}</Text>
                            </View>
                        </View>

                        <View style={styles.ratingRow}>
                            <StarRating rating={post.rating} />
                        </View>
                    </View>

                    {/* Review Content */}
                    <Text style={styles.reviewText}>{post.review}</Text>

                    {/* Footer Actions - Heart Left / Comment Right */}
                    <View style={styles.cardFooter}>
                        <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
                            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                                <HeartIcon filled={post.liked} />
                            </Animated.View>
                            <Text style={[styles.actionCount, post.liked && styles.likedCount]}>
                                {formatCount(post.likes)}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.actionButton} onPress={handleOpenDetail}>
                            <CommentIcon />
                            <Text style={styles.actionCount}>{formatCount(post.comments)}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.actionButton} onPress={handleSave}>
                            <BookmarkIcon filled={post.saved} />
                        </TouchableOpacity>
                    </View>
                </View>
            </ImageBackground>
        </TouchableOpacity>
    );
};

// Custom comparator: only re-render when critical post fields change
export const SocialFeedCard = memo(SocialFeedCardInner, (prev, next) => {
    return prev.post.id === next.post.id &&
        prev.post.liked === next.post.liked &&
        prev.post.likes === next.post.likes &&
        prev.post.saved === next.post.saved &&
        prev.post.comments === next.post.comments &&
        prev.post.userAvatar === next.post.userAvatar &&
        prev.post.userName === next.post.userName &&
        prev.isDetailView === next.isDetailView;
});

SocialFeedCard.displayName = 'SocialFeedCard';

// ============ STYLES ============
const styles = StyleSheet.create({
    card: {
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
    },
    cardImage: {
        borderRadius: 16,
    },
    cardOverlay: {
        backgroundColor: 'rgba(0,0,0,0.70)',
        padding: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    userTextContainer: {
        gap: 2,
    },
    userNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    userName: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    timeAgo: {
        fontSize: 12,
        color: COLORS.textGray,
    },
    moreButton: {
        padding: 4,
    },
    matchContainer: {
        alignItems: 'center',
        marginBottom: 16,
    },
    teamsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 12,
    },
    teamColumn: {
        alignItems: 'center',
        width: 70,
        gap: 6,
    },
    teamAcronym: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.textGray,
    },
    scoreCenter: {
        alignItems: 'center',
        flex: 1,
    },
    scoreText: {
        fontSize: 32,
        fontWeight: '700',
        color: COLORS.textWhite,
        letterSpacing: 2,
    },
    fullTimeText: {
        fontSize: 10,
        fontWeight: '500',
        color: COLORS.textGray,
        letterSpacing: 1,
        marginTop: 4,
    },
    ratingRow: {
        alignItems: 'center',
        marginTop: 8,
    },
    reviewText: {
        fontSize: 14,
        color: COLORS.textWhite,
        lineHeight: 20,
        marginBottom: 16,
    },
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 24,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.cardBorder,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    actionCount: {
        fontSize: 13,
        color: COLORS.textGray,
    },
    likedCount: {
        color: COLORS.like,
    },
});
