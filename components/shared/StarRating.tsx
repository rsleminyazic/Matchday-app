// MatchDay - Star Rating Component
// Displays 1-5 star rating

import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface StarRatingProps {
    rating: number;
    size?: number;
    filledColor?: string;
    emptyColor?: string;
}

export const StarRating = memo(({
    rating,
    size = 18,
    filledColor = '#FFD700',
    emptyColor = '#3A3A3A'
}: StarRatingProps) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
        const filled = i <= rating;
        const color = filled ? filledColor : emptyColor;
        stars.push(
            <Svg key={i} width={size} height={size} viewBox="0 0 24 24" fill="none">
                <Path
                    d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                    fill={color}
                    stroke={color}
                    strokeWidth={1}
                />
            </Svg>
        );
    }
    return <View style={styles.container}>{stars}</View>;
});

StarRating.displayName = 'StarRating';

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        gap: 4,
    },
});
