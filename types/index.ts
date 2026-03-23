// MatchDay - TypeScript Type Definitions

// ============================================
// ENUMS
// ============================================

export type SportType = 'football' | 'basketball' | 'f1' | 'tennis' | 'volleyball' | 'other';
export type MoodType = 'excited' | 'happy' | 'neutral' | 'disappointed' | 'angry';

// ============================================
// DATABASE TABLES
// ============================================

export interface Profile {
    id: string;
    username: string | null;
    avatar_url: string | null;
    matches_watched_count: number;
    average_rating: number;
    created_at: string;
    updated_at: string;
}

export interface Match {
    id: string;
    api_match_id: string | null;
    sport_type: SportType;
    team_home: string;
    team_away: string;
    score_home: number | null;
    score_away: number | null;
    match_date: string;
    tournament_name: string | null;
    created_at: string;
}

export interface Log {
    id: string;
    user_id: string;
    match_id: string;
    rating: number;
    review_text: string | null;
    watched_at_stadium: boolean;
    stadium_name: string | null;
    companions: string[] | null;
    mood: MoodType | null;
    created_at: string;
    updated_at: string;
}

export interface Badge {
    id: string;
    name: string;
    description: string | null;
    icon_slug: string;
    condition_description: string;
    condition_type: string;
    condition_value: number;
    created_at: string;
}

export interface UserBadge {
    user_id: string;
    badge_id: string;
    earned_at: string;
}

// ============================================
// EXTENDED TYPES
// ============================================

export interface LogWithMatch extends Log {
    match: Match;
}

export interface UserBadgeWithDetails extends UserBadge {
    badge: Badge;
}

// ============================================
// FORM TYPES
// ============================================

export interface CreateLogForm {
    match_id: string;
    rating: number;
    review_text?: string;
    watched_at_stadium: boolean;
    stadium_name?: string;
    companions?: string[];
    mood?: MoodType;
}

export interface CreateMatchForm {
    sport_type: SportType;
    team_home: string;
    team_away: string;
    score_home?: number;
    score_away?: number;
    match_date: Date;
    tournament_name?: string;
}
