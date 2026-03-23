// MatchDay - Discussion Hook
// Handles comments, threading, and reply logic

import { useState, useMemo, useCallback } from 'react';
import { useAuth } from '../providers/AuthProvider';

// Generate deterministic avatar color from user ID
const AVATAR_COLORS = ['#30D158', '#5E5CE6', '#FF9F0A', '#BF5AF2', '#64D2FF', '#FF6B6B', '#4ECDC4', '#FFEAA7'];
const getAvatarColor = (userId: string) => AVATAR_COLORS[userId.charCodeAt(0) % AVATAR_COLORS.length];

// ============ TYPES ============
export interface Comment {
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

export interface UseDiscussionReturn {
    comments: Comment[];
    rootComments: Comment[];
    replyingTo: Comment | null;
    selectedImage: string | null;
    actions: {
        addComment: (text: string, imageUri?: string, gifUrl?: string) => void;
        likeComment: (commentId: string) => void;
        setReplyingTo: (comment: Comment | null) => void;
        cancelReply: () => void;
        openImage: (uri: string) => void;
        closeImage: () => void;
    };
}

// Initial mock comments for discussion
const INITIAL_COMMENTS: Comment[] = [
    {
        id: 'c1',
        userId: 'u1',
        username: 'SakaFan7',
        avatarColor: '#30D158',
        text: 'What a game! Saka was absolutely on fire today 🔥',
        timestamp: '1h ago',
        parentId: null,
        likes: 128,
        liked: false,
        replyCount: 2,
    },
    {
        id: 'c1r1',
        userId: 'u2',
        username: 'GoonerForLife',
        avatarColor: '#FF453A',
        text: 'Agreed! His dribbling was world class.',
        timestamp: '45m ago',
        parentId: 'c1',
        likes: 42,
        liked: true,
        replyCount: 1,
    },
    {
        id: 'c1r1r1',
        userId: 'u3',
        username: 'ArsenalStats',
        avatarColor: '#FF9F0A',
        text: 'He completed 7 successful dribbles - highest in the game!',
        timestamp: '30m ago',
        parentId: 'c1r1',
        likes: 67,
        liked: false,
        replyCount: 0,
    },
    {
        id: 'c2',
        userId: 'u4',
        username: 'CityFan_Blue',
        avatarColor: '#64D2FF',
        text: 'Gutted. We need to regroup for next week.',
        timestamp: '30m ago',
        parentId: null,
        likes: 23,
        liked: false,
        replyCount: 1,
    },
    {
        id: 'c2r1',
        userId: 'u5',
        username: 'FootballNeutral',
        avatarColor: '#BF5AF2',
        text: 'City will bounce back. This Arsenal side is just too good right now.',
        timestamp: '20m ago',
        parentId: 'c2',
        likes: 18,
        liked: false,
        replyCount: 1,
    },
    {
        id: 'c2r1r1',
        userId: 'u6',
        username: 'TacticsExpert',
        avatarColor: '#BF5AF2',
        text: 'I agree, sometimes you just have to applaud the opponent.',
        timestamp: '12m ago',
        parentId: 'c2r1',
        likes: 12,
        liked: false,
        replyCount: 0,
    },
    {
        id: 'c3',
        userId: 'u5',
        username: 'NeutralFan_99',
        avatarColor: '#64D2FF',
        text: 'City needs to make changes at half time or this is over.',
        timestamp: '5m ago',
        parentId: null,
        likes: 2,
        liked: false,
        replyCount: 0,
    },
];

/**
 * Custom hook for managing discussion state
 */
export function useDiscussion(): UseDiscussionReturn {
    const { user, profile } = useAuth();
    const [comments, setComments] = useState<Comment[]>(INITIAL_COMMENTS);
    const [replyingTo, setReplyingTo] = useState<Comment | null>(null);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    // Get only root comments for rendering (parentId === null)
    const rootComments = useMemo(
        () => comments.filter((c) => c.parentId === null),
        [comments]
    );

    const addComment = useCallback(
        (text: string, imageUri?: string, gifUrl?: string) => {
            const newComment: Comment = {
                id: `c${Date.now()}`,
                userId: user?.id || 'anonymous',
                username: profile?.username || profile?.full_name || 'You',
                avatarColor: getAvatarColor(user?.id || 'anonymous'),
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
                setComments((prev) =>
                    prev.map((c) =>
                        c.id === replyingTo.id
                            ? { ...c, replyCount: c.replyCount + 1 }
                            : c
                    )
                );
            }

            setComments((prev) => [...prev, newComment]);
            setReplyingTo(null);
        },
        [replyingTo]
    );

    const likeComment = useCallback((commentId: string) => {
        setComments((prev) =>
            prev.map((c) =>
                c.id === commentId
                    ? { ...c, liked: !c.liked, likes: c.liked ? c.likes - 1 : c.likes + 1 }
                    : c
            )
        );
    }, []);

    const cancelReply = useCallback(() => {
        setReplyingTo(null);
    }, []);

    const openImage = useCallback((uri: string) => {
        setSelectedImage(uri);
    }, []);

    const closeImage = useCallback(() => {
        setSelectedImage(null);
    }, []);

    return {
        comments,
        rootComments,
        replyingTo,
        selectedImage,
        actions: {
            addComment,
            likeComment,
            setReplyingTo,
            cancelReply,
            openImage,
            closeImage,
        },
    };
}
