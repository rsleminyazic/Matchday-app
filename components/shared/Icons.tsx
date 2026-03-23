// MatchDay - Shared Icons
// Centralized SVG icons for consistent styling

import React from 'react';
import Svg, { Path, Circle as SvgCircle } from 'react-native-svg';

// Default colors (can be overridden via props)
const DEFAULT_COLORS = {
    textGray: '#9A9A9A',
    like: '#FF4B4B',
    saved: '#00C853',
    starFilled: '#FFD700',
    starEmpty: '#3A3A3A',
    accent: '#00C853',
};

// ============ NAVIGATION ICONS ============
export const PlusIcon = ({ size = 24, color = '#fff' }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M12 5v14M5 12h14"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
        />
    </Svg>
);

export const BackIcon = ({ size = 24, color = '#fff' }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M19 12H5M12 19l-7-7 7-7"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

export const MoreIcon = ({ size = 20, color = DEFAULT_COLORS.textGray }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <SvgCircle cx="12" cy="5" r="1.5" fill={color} />
        <SvgCircle cx="12" cy="12" r="1.5" fill={color} />
        <SvgCircle cx="12" cy="19" r="1.5" fill={color} />
    </Svg>
);

export const ChevronDownIcon = ({ size = 12, color = DEFAULT_COLORS.textGray }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M6 9l6 6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

export const CloseIcon = ({ size = 16, color = '#fff' }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M18 6L6 18M6 6l12 12" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
);

// ============ ACTION ICONS ============
export const HeartIcon = ({
    filled = false,
    size = 20,
    filledColor = DEFAULT_COLORS.like,
    strokeColor = DEFAULT_COLORS.textGray
}: {
    filled?: boolean;
    size?: number;
    filledColor?: string;
    strokeColor?: string;
}) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
            fill={filled ? filledColor : 'none'}
            stroke={filled ? filledColor : strokeColor}
            strokeWidth={1.5}
        />
    </Svg>
);

export const CommentIcon = ({
    size = 20,
    color = DEFAULT_COLORS.textGray
}: {
    size?: number;
    color?: string;
}) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z"
            stroke={color}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

export const BookmarkIcon = ({
    filled = false,
    size = 20,
    filledColor = DEFAULT_COLORS.saved,
    strokeColor = DEFAULT_COLORS.textGray
}: {
    filled?: boolean;
    size?: number;
    filledColor?: string;
    strokeColor?: string;
}) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"
            fill={filled ? filledColor : 'none'}
            stroke={filled ? filledColor : strokeColor}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

// ============ INPUT ICONS ============
export const SendIcon = ({ size = 24, color = DEFAULT_COLORS.accent }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

export const GalleryIcon = ({ size = 24, color = DEFAULT_COLORS.textGray }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

export const GifIcon = ({ size = 24, color = DEFAULT_COLORS.textGray }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M9 9h1v6H9V9zM12 9h1v6h-1V9zM15 9h1v6h-1V9z" fill={color} />
    </Svg>
);
