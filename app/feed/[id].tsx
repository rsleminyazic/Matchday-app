// MatchDay - Match Discussion Screen
// Full comment threading with media attachments

import React, { useState, useRef, useCallback, useMemo, memo, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Animated,
    Dimensions,
    ActivityIndicator,
    Modal,
    StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Path, Circle as SvgCircle, Rect } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';
import { useFeedStore, FeedPost } from '../../stores/feedStore';
import { fetchComments as fetchCommentsApi, addComment as addCommentApi, toggleCommentLike, DbComment } from '../../lib/comments';
import { fetchLogById } from '../../lib/feed';
import { useAuth } from '../../providers/AuthProvider';
import { SocialFeedCard } from '../../components/feed/SocialFeedCard';
import { PostOptionsBottomSheet } from '../../components/feed/PostOptionsBottomSheet';
import Toast from 'react-native-toast-message';

const { width } = Dimensions.get('window');

// ============ COLORS (Pure Black Theme) ============
const COLORS = {
    background: '#000000',
    card: '#1C1C1E',
    cardSubtle: 'rgba(255, 255, 255, 0.05)',
    cardBorder: 'rgba(255,255,255,0.08)',
    textWhite: '#FFFFFF',
    textGray: '#8E8E93',
    textMuted: '#636366',
    starFilled: '#F5C518',
    starEmpty: '#3A3A3A',
    like: '#FF453A',
    accent: '#30D158',
    accentDark: '#28A745',
    threadLine: '#3A3A3A',
    inputBg: '#1C1C1E',
    hashtag: '#30D158',
    replyBar: '#1C1C1E',
};

// Current user - now imported from feedStore
// const CURRENT_USER = ... (now from feedStore)

// Helper to format timestamp to "X ago" format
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

// ============ ICONS ============
const BackIcon = () => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
            d="M19 12H5M12 19l-7-7 7-7"
            stroke="#fff"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

const MoreIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <SvgCircle cx="5" cy="12" r="1.5" fill={COLORS.textGray} />
        <SvgCircle cx="12" cy="12" r="1.5" fill={COLORS.textGray} />
        <SvgCircle cx="19" cy="12" r="1.5" fill={COLORS.textGray} />
    </Svg>
);

const HeartIcon = ({ filled = false, size = 16 }: { filled?: boolean; size?: number }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
            fill={filled ? COLORS.like : 'none'}
            stroke={filled ? COLORS.like : COLORS.textGray}
            strokeWidth={1.5}
        />
    </Svg>
);

const CommentIcon = ({ size = 16 }: { size?: number }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z"
            stroke={COLORS.textGray}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

const BookmarkIcon = ({ filled = false }: { filled?: boolean }) => (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
            d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"
            fill={filled ? COLORS.accent : 'none'}
            stroke={filled ? COLORS.accent : COLORS.textGray}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

const SendIcon = () => (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
            d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
            stroke="#fff"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

const GalleryIcon = () => (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="3" width="18" height="18" rx="2" stroke={COLORS.textGray} strokeWidth={1.5} />
        <SvgCircle cx="8.5" cy="8.5" r="1.5" fill={COLORS.textGray} />
        <Path d="M21 15l-5-5L5 21" stroke={COLORS.textGray} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const GifIcon = () => (
    <View style={styles.gifIconContainer}>
        <Text style={styles.gifIconText}>GIF</Text>
    </View>
);

const CloseIcon = ({ size = 16 }: { size?: number }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M18 6L6 18M6 6l12 12" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const ChevronDownIcon = () => (
    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
        <Path d="M6 9l6 6 6-6" stroke={COLORS.accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

// ============ STAR RATING ============
const StarRating = ({ rating, size = 16 }: { rating: number; size?: number }) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
        const filled = i <= rating;
        stars.push(
            <Svg key={i} width={size} height={size} viewBox="0 0 24 24" fill="none">
                <Path
                    d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                    fill={filled ? COLORS.starFilled : COLORS.starEmpty}
                    stroke={filled ? COLORS.starFilled : COLORS.starEmpty}
                    strokeWidth={1}
                />
            </Svg>
        );
    }
    return <View style={styles.starsContainer}>{stars}</View>;
};

// ============ TEAM LOGO ============
const TeamLogo = ({ uri, size = 48, acronym }: { uri: string; size?: number; acronym?: string }) => (
    <View style={styles.teamLogoWrapper}>
        <View style={[styles.logoContainer, { width: size, height: size }]}>
            {uri ? (
                <Image source={{ uri }} style={{ width: size, height: size }} resizeMode="contain" />
            ) : (
                <View style={[styles.logoPlaceholder, { width: size, height: size }]}>
                    <Text style={styles.logoPlaceholderText}>?</Text>
                </View>
            )}
        </View>
        {acronym && <Text style={styles.teamAcronym}>{acronym}</Text>}
    </View>
);

// ============ AVATAR ============
const Avatar = ({ uri, size = 36, label, color }: { uri?: string; size?: number; label?: string; color?: string }) => (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: color || '#333' }]}>
        {uri ? (
            <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />
        ) : (
            <Text style={[styles.avatarText, { fontSize: size * 0.4 }]}>{label || '👤'}</Text>
        )}
    </View>
);

// ============ TYPES ============
// Flat comment structure with parentId for threading
interface Comment {
    id: string;
    userId: string;
    username: string;
    avatarColor: string;
    text: string;
    timestamp: string;
    parentId: string | null;
    imageUri?: string;
    gifUrl?: string;
    likes: number;
    liked: boolean;
    replyCount: number;
}


// Helper to generate avatar color from user ID
const avatarColorFromId = (id: string): string => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#30D158'];
    let hash = 0;
    for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
};

// ============ DB → UI MAPPER ============
const AVATAR_COLORS = ['#30D158', '#5E5CE6', '#FF9F0A', '#BF5AF2', '#64D2FF', '#FF6B6B', '#4ECDC4', '#FFEAA7'];

const mapDbCommentToUi = (dbComment: DbComment, currentUserId: string): Comment => {
    // Generate a stable color from user_id
    const colorIndex = dbComment.user_id.charCodeAt(0) % AVATAR_COLORS.length;
    const username = dbComment.profiles?.username || dbComment.profiles?.full_name || 'User';

    // Format created_at to relative time
    const createdAt = new Date(dbComment.created_at).getTime();
    const now = Date.now();
    const diffMs = now - createdAt;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);
    let timeStr = 'Just now';
    if (diffMin >= 1 && diffMin < 60) timeStr = `${diffMin}m ago`;
    else if (diffHr >= 1 && diffHr < 24) timeStr = `${diffHr}h ago`;
    else if (diffDay >= 1) timeStr = `${diffDay}d ago`;

    // Compute liked/likes from comment_likes data
    const commentLikes = dbComment.comment_likes || [];
    const likeCount = commentLikes.length;
    const isLiked = commentLikes.some(l => l.user_id === currentUserId);

    return {
        id: dbComment.id,
        userId: dbComment.user_id,
        username,
        avatarColor: AVATAR_COLORS[colorIndex],
        text: dbComment.content,
        timestamp: timeStr,
        parentId: dbComment.parent_id || null,
        likes: likeCount,
        liked: isLiked,
        replyCount: 0,
    };
};

// ============ COMMENT ITEM ============
interface CommentItemProps {
    comment: Comment;
    allComments: Comment[];
    depth?: number;
    onLike: (id: string) => void;
    onReply: (comment: Comment) => void;
    onImagePress: (uri: string) => void;
    isLastChild?: boolean;
}

const CommentItemInner = ({ comment, allComments, depth = 0, onLike, onReply, onImagePress, isLastChild = false }: CommentItemProps) => {
    const indent = depth * 24;
    const isReply = depth > 0;
    const { user: currentUser } = useAuth();

    const handleCommentProfile = () => {
        if (currentUser?.id && comment.userId === currentUser.id) {
            router.push('/(tabs)/profile' as any);
        } else {
            router.push(`/profile/user/${comment.userId}` as any);
        }
    };

    // Find direct children of this comment
    const replies = useMemo(() =>
        allComments.filter(c => c.parentId === comment.id),
        [allComments, comment.id]
    );

    const formatCount = (count: number): string => {
        if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
        return count.toString();
    };

    return (
        <View style={[styles.commentThreadBlock, depth === 0 && styles.topLevelThread]}>
            {/* Thread line for nested comments */}
            {isReply && (
                <View style={[styles.threadLineVertical, { left: 8, height: isLastChild && replies.length === 0 ? 28 : '100%' }]} />
            )}

            <View style={[styles.commentCard, { marginLeft: indent }]}>
                <View style={styles.commentCardInner}>
                    <TouchableOpacity onPress={handleCommentProfile} activeOpacity={0.7}>
                        <Avatar size={32} label={comment.username.charAt(0)} color={comment.avatarColor} />
                    </TouchableOpacity>
                    <View style={styles.commentContent}>
                        {/* Header */}
                        <View style={styles.commentHeader}>
                            <TouchableOpacity onPress={handleCommentProfile} activeOpacity={0.7}>
                                <Text style={styles.commentUserName}>{comment.username}</Text>
                            </TouchableOpacity>
                            <Text style={styles.commentTime}>{comment.timestamp}</Text>
                        </View>

                        {/* Body */}
                        <Text style={styles.commentText}>{comment.text}</Text>

                        {/* Attached Image */}
                        {comment.imageUri && (
                            <TouchableOpacity
                                style={styles.commentImageContainer}
                                onPress={() => onImagePress(comment.imageUri!)}
                                activeOpacity={0.9}
                            >
                                <Image
                                    source={{ uri: comment.imageUri }}
                                    style={styles.commentImage}
                                    resizeMode="cover"
                                />
                            </TouchableOpacity>
                        )}

                        {/* Attached GIF */}
                        {comment.gifUrl && (
                            <TouchableOpacity
                                style={styles.commentImageContainer}
                                onPress={() => onImagePress(comment.gifUrl!)}
                                activeOpacity={0.9}
                            >
                                <Image
                                    source={{ uri: comment.gifUrl }}
                                    style={styles.commentImage}
                                    resizeMode="cover"
                                />
                            </TouchableOpacity>
                        )}

                        {/* Action Row: Heart LEFT, Comment RIGHT, More FAR RIGHT */}
                        <View style={styles.commentActions}>
                            <TouchableOpacity style={styles.commentAction} onPress={() => onLike(comment.id)}>
                                <HeartIcon filled={comment.liked} size={14} />
                                <Text style={[styles.commentActionText, comment.liked && { color: COLORS.like }]}>
                                    {formatCount(comment.likes)}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.commentAction} onPress={() => onReply(comment)}>
                                <CommentIcon size={14} />
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.commentActionMore}>
                                <Text style={styles.moreDotsText}>•••</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </View>

            {/* Nested Replies - Recursively render children */}
            {replies.map((reply, index) => (
                <View key={reply.id} style={styles.nestedReplyWrapper}>
                    <CommentItem
                        comment={reply}
                        allComments={allComments}
                        depth={depth + 1}
                        onLike={onLike}
                        onReply={onReply}
                        onImagePress={onImagePress}
                        isLastChild={index === replies.length - 1}
                    />
                </View>
            ))}
        </View>
    );
};

// Custom comparator: only re-render when comment content or interaction state changes
const CommentItem = memo(CommentItemInner, (prev, next) => {
    return prev.comment.id === next.comment.id &&
        prev.comment.liked === next.comment.liked &&
        prev.comment.likes === next.comment.likes &&
        prev.comment.text === next.comment.text &&
        prev.comment.username === next.comment.username &&
        prev.comment.avatarColor === next.comment.avatarColor &&
        prev.depth === next.depth &&
        prev.allComments === next.allComments;
});
CommentItem.displayName = 'CommentItem';



// ============ INPUT BAR ============
interface InputBarProps {
    onSend: (text: string, imageUri?: string, gifUrl?: string) => void;
    replyingTo: Comment | null;
    onCancelReply: () => void;
}

const InputBar = ({ onSend, replyingTo, onCancelReply }: InputBarProps) => {
    const [text, setText] = useState('');
    const [attachedMedia, setAttachedMedia] = useState<{ type: 'image' | 'gif'; uri: string } | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSend = () => {
        if (text.trim() || attachedMedia) {
            onSend(
                text.trim(),
                attachedMedia?.type === 'image' ? attachedMedia.uri : undefined,
                attachedMedia?.type === 'gif' ? attachedMedia.uri : undefined
            );
            setText('');
            setAttachedMedia(null);
        }
    };

    const pickImage = async () => {
        try {
            // Request permission
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (status !== 'granted') {
                Toast.show({
                    type: 'warning',
                    text1: 'Permission Required',
                    text2: 'Please enable gallery access in settings to attach images.',
                });
                return;
            }

            setIsLoading(true);

            // Launch picker - NO CROPPING
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: false,
                quality: 0.8,
            });

            if (!result.canceled && result.assets[0]) {
                setAttachedMedia({ type: 'image', uri: result.assets[0].uri });
            }
        } catch (error) {
            Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to pick image. Please try again.' });
        } finally {
            setIsLoading(false);
        }
    };

    const attachGif = () => {
        // Mock GIF attachment - in production, integrate with GIPHY API
        const mockGifs = [
            'https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/giphy.gif',
            'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif',
            'https://media.giphy.com/media/l0HlBO7eyXzSZkJri/giphy.gif',
        ];
        const randomGif = mockGifs[Math.floor(Math.random() * mockGifs.length)];
        setAttachedMedia({ type: 'gif', uri: randomGif });
    };

    const removeMedia = () => {
        setAttachedMedia(null);
    };

    const canSend = text.trim() || attachedMedia;

    return (
        <View style={styles.inputBarContainer}>
            {/* Replying to indicator */}
            {replyingTo && (
                <View style={styles.replyingToBar}>
                    <Text style={styles.replyingToText}>
                        Replying to <Text style={styles.replyingToUsername}>@{replyingTo.username}</Text>
                    </Text>
                    <TouchableOpacity onPress={onCancelReply} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <CloseIcon size={14} />
                    </TouchableOpacity>
                </View>
            )}

            {/* Media Preview */}
            {attachedMedia && (
                <View style={styles.mediaPreviewContainer}>
                    <Image source={{ uri: attachedMedia.uri }} style={styles.mediaPreviewImage} />
                    <TouchableOpacity style={styles.removeMediaButton} onPress={removeMedia}>
                        <CloseIcon size={12} />
                    </TouchableOpacity>
                    {attachedMedia.type === 'gif' && (
                        <View style={styles.gifBadge}>
                            <Text style={styles.gifBadgeText}>GIF</Text>
                        </View>
                    )}
                </View>
            )}

            <View style={styles.inputBarRow}>
                {/* Media Icons Left */}
                <TouchableOpacity style={styles.inputIconButton} onPress={pickImage} disabled={isLoading}>
                    {isLoading ? (
                        <ActivityIndicator size="small" color={COLORS.textGray} />
                    ) : (
                        <GalleryIcon />
                    )}
                </TouchableOpacity>
                <TouchableOpacity style={styles.inputIconButton} onPress={attachGif}>
                    <GifIcon />
                </TouchableOpacity>

                {/* Input Field */}
                <TextInput
                    style={styles.textInput}
                    placeholder={replyingTo ? `Reply to @${replyingTo.username}...` : "Join the discussion..."}
                    placeholderTextColor={COLORS.textMuted}
                    value={text}
                    onChangeText={setText}
                    multiline
                    maxLength={500}
                />

                {/* Green Circular Send Button */}
                <TouchableOpacity
                    style={[styles.sendButton, canSend && styles.sendButtonActive]}
                    onPress={handleSend}
                    disabled={!canSend}
                >
                    <SendIcon />
                </TouchableOpacity>
            </View>
        </View>
    );
};

// ============ MAIN SCREEN ============
export default function MatchDiscussionScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();

    // Try to get post from feedStore first
    const storePost = useFeedStore((state) => state.getPostById(id || ''));

    // State for posts fetched directly from Supabase (for notification navigation)
    const [fetchedPost, setFetchedPost] = useState<FeedPost | null>(null);
    const [postLoading, setPostLoading] = useState(false);
    const { user, profile } = useAuth();

    // If post isn't in the store, fetch it from Supabase
    useEffect(() => {
        if (!id || storePost) return;
        let cancelled = false;
        const currentUserId = user?.id || '';

        const loadPost = async () => {
            setPostLoading(true);
            const logRow = await fetchLogById(id, currentUserId);
            if (!cancelled && logRow) {
                const interactions = logRow.interactions || [];
                const isLiked = interactions.some(i => i.user_id === currentUserId && i.type === 'like');
                const isSaved = interactions.some(i => i.user_id === currentUserId && i.type === 'save');
                const likeCount = interactions.filter(i => i.type === 'like').length;

                setFetchedPost({
                    id: logRow.id,
                    userId: logRow.user_id,
                    userName: logRow.profiles?.username || logRow.profiles?.full_name || 'User',
                    userAvatar: logRow.profiles?.avatar_url || undefined,
                    avatarColor: avatarColorFromId(logRow.user_id),
                    match: {
                        id: logRow.id,
                        homeTeam: logRow.home_team,
                        homeAcronym: logRow.home_team.replace(/[^A-Za-z ]/g, '').substring(0, 3).toUpperCase(),
                        homeLogo: logRow.logo_home || '',
                        awayTeam: logRow.away_team,
                        awayAcronym: logRow.away_team.replace(/[^A-Za-z ]/g, '').substring(0, 3).toUpperCase(),
                        awayLogo: logRow.logo_away || '',
                        scoreHome: logRow.score_home ?? 0,
                        scoreAway: logRow.score_away ?? 0,
                    },
                    rating: logRow.rating,
                    review: logRow.notes || '',
                    timestamp: new Date(logRow.created_at).getTime(),
                    likes: likeCount,
                    comments: logRow.comment_count || 0,
                    liked: isLiked,
                    saved: isSaved,
                });
            }
            if (!cancelled) setPostLoading(false);
        };

        loadPost();
        return () => { cancelled = true; };
    }, [id, storePost, user?.id]);

    // Use store post if available, otherwise use the fetched post
    const post: FeedPost | null = storePost || fetchedPost;
    const toggleLike = useFeedStore((s) => s.toggleLike);
    const toggleSave = useFeedStore((s) => s.toggleSave);
    const storeHidePost = useFeedStore((s) => s.hidePost);
    const storeBlockUser = useFeedStore((s) => s.blockUser);

    // Bottom sheet state
    const [sheetVisible, setSheetVisible] = useState(false);

    const handleMore = useCallback((p: FeedPost) => {
        setSheetVisible(true);
    }, []);

    const [comments, setComments] = useState<Comment[]>([]);
    const [commentsLoading, setCommentsLoading] = useState(true);
    const [replyingTo, setReplyingTo] = useState<Comment | null>(null);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    // Initialize interactions from Supabase on mount
    const initializeInteractions = useFeedStore((state) => state.initializeInteractions);
    useEffect(() => {
        initializeInteractions();
    }, [initializeInteractions]);

    // Fetch real comments from Supabase
    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        const currentUserId = user?.id || '';

        const loadComments = async () => {
            setCommentsLoading(true);
            const dbComments = await fetchCommentsApi(id);
            if (!cancelled) {
                setComments(dbComments.map(c => mapDbCommentToUi(c, currentUserId)));
                setCommentsLoading(false);
            }
        };

        loadComments();
        return () => { cancelled = true; };
    }, [id, user?.id]);

    // Get only root comments for rendering (parentId === null)
    const rootComments = useMemo(() =>
        comments.filter(c => c.parentId === null),
        [comments]
    );

    const handleAddComment = useCallback(async (text: string, imageUri?: string, gifUrl?: string) => {
        // Optimistic UI: add immediately
        const optimisticComment: Comment = {
            id: `temp_${Date.now()}`,
            userId: user?.id || 'anonymous',
            username: profile?.username || profile?.full_name || 'You',
            avatarColor: AVATAR_COLORS[(user?.id || 'a').charCodeAt(0) % AVATAR_COLORS.length],
            text,
            timestamp: 'Just now',
            parentId: replyingTo?.id || null,
            imageUri,
            gifUrl,
            likes: 0,
            liked: false,
            replyCount: 0,
        };

        // Update parent's reply count if this is a reply
        if (replyingTo) {
            setComments(prev => prev.map(c =>
                c.id === replyingTo.id
                    ? { ...c, replyCount: c.replyCount + 1 }
                    : c
            ));
        }

        setComments(prev => [...prev, optimisticComment]);
        setReplyingTo(null);

        // Persist to Supabase
        const dbComment = await addCommentApi(id || '', text, replyingTo?.id || null);
        if (dbComment) {
            // Replace optimistic comment with real one
            const currentUserId = user?.id || '';
            setComments(prev => prev.map(c =>
                c.id === optimisticComment.id ? mapDbCommentToUi(dbComment, currentUserId) : c
            ));
        }
    }, [replyingTo, id, user, profile]);

    const handleLikeComment = useCallback((commentId: string) => {
        // Find current state of the comment
        const comment = comments.find(c => c.id === commentId);
        if (!comment) return;

        const isCurrentlyLiked = comment.liked;
        const shouldCreate = !isCurrentlyLiked;

        // Optimistic UI update
        setComments(prev => prev.map(c =>
            c.id === commentId
                ? { ...c, liked: shouldCreate, likes: shouldCreate ? c.likes + 1 : c.likes - 1 }
                : c
        ));

        // Persist to Supabase — skip for temp/mock IDs (only persist real UUIDs)
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(commentId);
        if (!isUuid) return;
        toggleCommentLike(commentId, shouldCreate).then(success => {
            if (!success) {
                // Revert on failure
                setComments(prev => prev.map(c =>
                    c.id === commentId
                        ? { ...c, liked: isCurrentlyLiked, likes: isCurrentlyLiked ? c.likes + 1 : c.likes - 1 }
                        : c
                ));
            }
        });
    }, [comments]);

    const handleReply = useCallback((comment: Comment) => {
        setReplyingTo(comment);
    }, []);

    const handleImagePress = useCallback((uri: string) => {
        setSelectedImage(uri);
    }, []);

    // Show loading or empty state if post not available
    if (postLoading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <BackIcon />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Match Discussion</Text>
                    <View style={{ width: 20 }} />
                </View>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={COLORS.accent} />
                    <Text style={{ color: COLORS.textGray, marginTop: 12, fontSize: 14 }}>Loading post...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (!post) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <BackIcon />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Match Discussion</Text>
                    <View style={{ width: 20 }} />
                </View>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
                    <Text style={{ fontSize: 48, marginBottom: 16 }}>🔍</Text>
                    <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600', marginBottom: 8 }}>Post not found</Text>
                    <Text style={{ color: COLORS.textGray, fontSize: 14, textAlign: 'center' }}>This post may have been deleted or is no longer available.</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <BackIcon />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Match Discussion</Text>
                    <TouchableOpacity>
                        <MoreIcon />
                    </TouchableOpacity>
                </View>

                {/* Scrollable Content */}
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Post Card - using shared SocialFeedCard */}
                    <View style={{ marginBottom: 8 }}>
                        <SocialFeedCard
                            post={post}
                            currentUserId={user?.id}
                            onLike={(postId) => toggleLike(postId)}
                            onSave={(postId) => toggleSave(postId)}
                            onMore={handleMore}
                            isDetailView={true}
                        />
                        {/* Subtle divider between post and comments */}
                        <View style={{ height: 1, backgroundColor: '#2A2A2A', marginHorizontal: 16, marginTop: 20 }} />
                    </View>

                    {/* Comments Header */}
                    <View style={[styles.commentsHeader, { marginTop: 12, marginBottom: 4 }]}>
                        <View style={styles.commentsHeaderLeft}>
                            <Text style={styles.commentsTitle}>Comments</Text>
                            <Text style={styles.commentsCount}>({comments.length})</Text>
                        </View>
                        <TouchableOpacity style={styles.sortButton}>
                            <Text style={styles.sortButtonText}>Top</Text>
                            <ChevronDownIcon />
                        </TouchableOpacity>
                    </View>

                    {/* Comments List */}
                    {commentsLoading ? (
                        <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                            <ActivityIndicator color={COLORS.accent} />
                            <Text style={{ color: COLORS.textGray, marginTop: 8, fontSize: 13 }}>Loading comments...</Text>
                        </View>
                    ) : rootComments.length === 0 ? (
                        <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                            <Text style={{ color: COLORS.textGray, fontSize: 14 }}>No comments yet. Be the first!</Text>
                        </View>
                    ) : (
                        rootComments.map((comment, index) => (
                            <CommentItem
                                key={comment.id}
                                comment={comment}
                                allComments={comments}
                                onLike={handleLikeComment}
                                onReply={handleReply}
                                onImagePress={handleImagePress}
                                isLastChild={index === rootComments.length - 1}
                            />
                        ))
                    )}

                    <View style={{ height: 100 }} />
                </ScrollView>

                {/* Input Bar */}
                <InputBar
                    onSend={handleAddComment}
                    replyingTo={replyingTo}
                    onCancelReply={() => setReplyingTo(null)}
                />
            </KeyboardAvoidingView>

            {/* Lightbox Modal for Full-Screen Image View */}
            <Modal
                visible={selectedImage !== null}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setSelectedImage(null)}
            >
                <StatusBar backgroundColor="rgba(0,0,0,0.95)" barStyle="light-content" />
                <TouchableOpacity
                    style={styles.lightboxOverlay}
                    activeOpacity={1}
                    onPress={() => setSelectedImage(null)}
                >
                    {selectedImage && (
                        <Image
                            source={{ uri: selectedImage }}
                            style={styles.lightboxImage}
                            resizeMode="contain"
                        />
                    )}
                    <TouchableOpacity
                        style={styles.lightboxCloseButton}
                        onPress={() => setSelectedImage(null)}
                    >
                        <CloseIcon size={24} />
                    </TouchableOpacity>
                </TouchableOpacity>
            </Modal>

            {/* Post Options Bottom Sheet */}
            <PostOptionsBottomSheet
                visible={sheetVisible}
                userName={post?.userName || ''}
                onBlock={() => {
                    if (post) {
                        storeBlockUser(post.userId);
                        Toast.show({ type: 'success', text1: 'Kullanıcı Engellendi', text2: 'Bu kişiye ait gönderiler akışından kaldırıldı.' });
                        router.back();
                    }
                }}
                onHide={() => {
                    if (post) {
                        storeHidePost(post.id);
                        Toast.show({ type: 'success', text1: 'Gönderi Gizlendi', text2: 'Bu tür içerikleri daha az göreceksin.' });
                        router.back();
                    }
                }}
                onReport={() => {
                    Toast.show({ type: 'success', text1: 'Şikayet Gönderildi', text2: 'Bildirimin için teşekkürler, ekibimiz inceleyecek.' });
                }}
                onClose={() => setSheetVisible(false)}
            />
        </SafeAreaView>
    );
}

// ============ STYLES ============
const styles = StyleSheet.create({
    flex: { flex: 1 },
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
        borderBottomColor: COLORS.cardBorder,
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    scrollView: { flex: 1 },
    scrollContent: { padding: 16 },

    // Post Card
    postCard: {
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
    },
    postHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    postUserRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    postUserInfo: {
        gap: 2,
    },
    postUserName: {
        fontSize: 15,
        fontWeight: '700',
        color: COLORS.textWhite,
    },
    postMeta: {
        fontSize: 13,
        color: COLORS.textGray,
    },

    // Match Score Center
    matchScoreContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        marginBottom: 12,
    },
    teamLogoWrapper: {
        alignItems: 'center',
        gap: 6,
    },
    logoContainer: {
        borderRadius: 25,
        overflow: 'hidden',
        backgroundColor: '#2A2A2A',
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoPlaceholder: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#333',
        borderRadius: 25,
    },
    logoPlaceholderText: {
        color: '#666',
        fontSize: 18,
        fontWeight: '600',
    },
    teamAcronym: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.textGray,
    },
    scoreCenter: {
        alignItems: 'center',
    },
    scoreText: {
        fontSize: 32,
        fontWeight: '700',
        color: COLORS.textWhite,
    },
    matchStatus: {
        fontSize: 11,
        fontWeight: '500',
        color: COLORS.textGray,
        marginTop: 2,
    },

    // Stars Row
    starsRow: {
        alignItems: 'center',
        marginBottom: 16,
    },
    starsContainer: {
        flexDirection: 'row',
        gap: 4,
    },

    // Review Text
    reviewText: {
        fontSize: 15,
        color: COLORS.textWhite,
        lineHeight: 22,
        marginBottom: 16,
    },
    hashtag: {
        color: COLORS.hashtag,
    },

    // Post Footer
    postFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.cardBorder,
        gap: 24,
    },
    footerAction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    footerActionText: {
        fontSize: 14,
        color: COLORS.textGray,
    },

    // Comments Section
    commentsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    commentsHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    commentsTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textWhite,
    },
    commentsCount: {
        fontSize: 14,
        color: COLORS.textGray,
    },
    sortButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    sortButtonText: {
        fontSize: 14,
        color: COLORS.accent,
        fontWeight: '500',
    },

    // Comment Item - Card Style (Subtle & Compact)
    commentThreadBlock: {
        position: 'relative',
        marginBottom: 8,
    },
    topLevelThread: {
        marginBottom: 10,
    },
    nestedReplyWrapper: {
        marginTop: 8,
        marginLeft: 8,
    },
    threadLineVertical: {
        position: 'absolute',
        width: 2,
        backgroundColor: COLORS.threadLine,
        top: 0,
        borderRadius: 1,
    },
    commentCard: {
        backgroundColor: COLORS.cardSubtle,
        borderRadius: 12,
        overflow: 'hidden',
    },
    commentCardInner: {
        flexDirection: 'row',
        padding: 12,
        gap: 10,
    },
    commentContent: {
        flex: 1,
    },
    commentHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 6,
    },
    commentUserName: {
        fontSize: 14,
        fontWeight: '700',
        color: COLORS.textWhite,
    },
    commentTime: {
        fontSize: 12,
        color: COLORS.textMuted,
    },
    commentText: {
        fontSize: 14,
        color: COLORS.textWhite,
        lineHeight: 20,
        marginBottom: 10,
    },
    commentImageContainer: {
        marginTop: 8,
        marginBottom: 10,
        borderRadius: 12,
        overflow: 'hidden',
    },
    commentImage: {
        width: '100%',
        height: 200,
        borderRadius: 12,
    },
    commentActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginTop: 4,
    },
    commentAction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    commentActionText: {
        fontSize: 13,
        color: COLORS.textGray,
    },
    commentActionMore: {
        marginLeft: 'auto',
    },
    moreDotsText: {
        fontSize: 14,
        color: COLORS.textMuted,
        letterSpacing: 1,
    },

    // Avatar
    avatar: {
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: '#fff',
        fontWeight: '600',
    },

    // GIF Icon
    gifIconContainer: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderWidth: 1,
        borderColor: COLORS.textGray,
        borderRadius: 4,
    },
    gifIconText: {
        fontSize: 10,
        fontWeight: '700',
        color: COLORS.textGray,
    },

    // Input Bar
    inputBarContainer: {
        borderTopWidth: 1,
        borderTopColor: COLORS.cardBorder,
        backgroundColor: COLORS.background,
    },
    replyingToBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: COLORS.replyBar,
    },
    replyingToText: {
        fontSize: 13,
        color: COLORS.textGray,
    },
    replyingToUsername: {
        color: COLORS.accent,
        fontWeight: '600',
    },
    mediaPreviewContainer: {
        padding: 12,
        paddingBottom: 0,
        position: 'relative',
    },
    mediaPreviewImage: {
        width: 80,
        height: 80,
        borderRadius: 12,
    },
    removeMediaButton: {
        position: 'absolute',
        top: 8,
        left: 76,
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    gifBadge: {
        position: 'absolute',
        bottom: 4,
        left: 16,
        paddingHorizontal: 6,
        paddingVertical: 2,
        backgroundColor: 'rgba(0,0,0,0.7)',
        borderRadius: 4,
    },
    gifBadgeText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#fff',
    },
    inputBarRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 8,
    },
    inputIconButton: {
        width: 36,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
    },
    textInput: {
        flex: 1,
        backgroundColor: COLORS.inputBg,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        color: COLORS.textWhite,
        fontSize: 14,
        maxHeight: 100,
    },
    sendButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: COLORS.textMuted,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendButtonActive: {
        backgroundColor: COLORS.accent,
    },

    // Lightbox (Full-screen Image Viewer)
    lightboxOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.95)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    lightboxImage: {
        width: width,
        height: '80%',
    },
    lightboxCloseButton: {
        position: 'absolute',
        top: 50,
        right: 20,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
