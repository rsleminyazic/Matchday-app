// MatchDay - API-Football Service (Clean Rebuild)
// Uses api-sports.io direct access

const BASE_URL = 'https://v3.football.api-sports.io';
const API_KEY = process.env.EXPO_PUBLIC_API_FOOTBALL_KEY || '';

const headers = {
    'x-apisports-key': API_KEY,
};

// ============ TYPES ============

export interface FootballTeam {
    id: number;
    name: string;
    logo: string;
    country?: string;
}

export interface FootballMatch {
    apiId: string;
    homeTeam: string;
    awayTeam: string;
    scoreHome: number | null;
    scoreAway: number | null;
    date: string;
    fullDate: string;
    rawDate: string;
    league: string;
    leagueId: number;
    logoHome: string;
    logoAway: string;
    time?: string;
    isLive?: boolean;
    status: string;
    statusDisplay: string;
}

// ============ HELPER FUNCTIONS ============

// Get local date in YYYY-MM-DD format (respects user's timezone)
function getLocalDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getTodayDate(): string {
    return getLocalDateString(new Date());
}

function getYesterdayDate(): string {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return getLocalDateString(yesterday);
}

function getStatusDisplay(status: string, elapsed?: number | null, time?: string): string {
    switch (status) {
        case 'FT': return 'Full Time';
        case 'AET': return 'After Extra Time';
        case 'PEN': return 'Penalties';
        case 'HT': return 'Half Time';
        case '1H':
        case '2H':
        case 'ET':
            return elapsed ? `${elapsed}'` : 'Live';
        case 'NS': return time || 'Not Started';
        case 'TBD': return 'TBD';
        case 'PST': return 'Postponed';
        case 'CANC': return 'Cancelled';
        case 'ABD': return 'Abandoned';
        case 'SUSP': return 'Suspended';
        case 'INT': return 'Interrupted';
        case 'AWD': return 'Awarded';
        case 'WO': return 'Walkover';
        default: return status || 'Unknown';
    }
}

function formatDate(dateStr: string): string {
    if (!dateStr) return 'Unknown Date';
    try {
        const date = new Date(dateStr);
        const options: Intl.DateTimeFormatOptions = {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        };
        return date.toLocaleDateString('en-US', options);
    } catch {
        return dateStr;
    }
}

function getRelativeDate(dateStr: string): string {
    if (!dateStr) return 'Unknown';
    try {
        const date = new Date(dateStr);
        const now = new Date();
        const diffTime = now.getTime() - date.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        if (diffDays < 14) return 'Last week';
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
        return formatDate(dateStr);
    } catch {
        return dateStr;
    }
}

// Map API fixture to our FootballMatch interface
function mapFixture(item: any): FootballMatch {
    const fixtureDate = item.fixture.date;
    const dateStr = fixtureDate ? fixtureDate.split('T')[0] : '';
    const timeStr = fixtureDate ? new Date(fixtureDate).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
    const status = item.fixture.status.short || 'NS';

    return {
        apiId: String(item.fixture.id),
        homeTeam: item.teams.home.name || 'Unknown',
        awayTeam: item.teams.away.name || 'Unknown',
        scoreHome: item.goals.home !== null ? item.goals.home : null,
        scoreAway: item.goals.away !== null ? item.goals.away : null,
        date: getRelativeDate(dateStr),
        fullDate: formatDate(dateStr),
        rawDate: dateStr,
        league: item.league.name || 'Unknown League',
        leagueId: item.league.id || 0,
        logoHome: item.teams.home.logo || '',
        logoAway: item.teams.away.logo || '',
        time: timeStr,
        isLive: ['1H', '2H', 'HT', 'ET', 'P', 'LIVE'].includes(status),
        status,
        statusDisplay: getStatusDisplay(status, item.fixture.status.elapsed, timeStr),
    };
}

// ============ API FUNCTIONS ============

/**
 * Search for football teams by name
 */
export async function searchTeams(query: string): Promise<FootballTeam[]> {
    try {
        if (!query || query.trim().length < 2) {
            return [];
        }

        const response = await fetch(
            `${BASE_URL}/teams?search=${encodeURIComponent(query.trim())}`,
            { headers }
        );

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        const teams = data?.response;

        if (!teams || !Array.isArray(teams)) {
            return [];
        }

        return teams.map((item: any) => ({
            id: item.team.id,
            name: item.team.name,
            logo: item.team.logo || '',
            country: item.team.country || undefined,
        }));
    } catch (error) {
        return [];
    }
}

/**
 * Get last 5 finished matches for a team (quick lookup)
 */
export async function getLastMatches(teamId: number): Promise<FootballMatch[]> {
    try {
        const response = await fetch(
            `${BASE_URL}/fixtures?team=${teamId}&last=5&status=FT`,
            { headers }
        );

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        const fixtures = data?.response;

        if (!fixtures || !Array.isArray(fixtures)) {
            return [];
        }

        return fixtures.map(mapFixture);
    } catch (error) {
        return [];
    }
}

/**
 * Options for fetching team fixtures
 */
export interface FixtureOptions {
    season?: number;  // Specific season (e.g., 2024 for 2024-2025 season)
    recent?: boolean; // Fetch recent matches (auto-detect current season with fallback)
}

/**
 * Get team fixtures - SEASON-BASED APPROACH
 * - If `recent` is true: Try current season (2025), fallback to 2024 if empty
 * - If `season` provided: Fetch that season only
 * - If neither: Default to recent mode
 */
export async function getTeamFixtures(
    teamId: number,
    options: FixtureOptions = {}
): Promise<FootballMatch[]> {
    const { season, recent } = options;
    const finishedStatuses = ['FT', 'AET', 'PEN'];

    const fetchSeason = async (targetSeason: number): Promise<FootballMatch[]> => {
        const url = `${BASE_URL}/fixtures?team=${teamId}&season=${targetSeason}`;
        const response = await fetch(url, { headers });

        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        const fixtures = data?.response;

        if (!fixtures || !Array.isArray(fixtures) || fixtures.length === 0) {
            return [];
        }

        const allMatches = fixtures.map(mapFixture);
        const finishedMatches = allMatches.filter(m => finishedStatuses.includes(m.status));

        // Sort by date (newest first)
        return finishedMatches.sort((a, b) => b.rawDate.localeCompare(a.rawDate));
    };

    try {
        // If specific season is requested
        if (season !== undefined) {
            return await fetchSeason(season);
        }

        // Recent mode: try current season (2025) first, fallback to 2024
        let matches = await fetchSeason(2025);

        if (matches.length === 0) {
            matches = await fetchSeason(2024);
        }

        return matches;
    } catch (error) {
        return [];
    }
}

/**
 * Normalize Turkish characters for matching
 */
function normalizeTurkish(str: string): string {
    return str
        .toLowerCase()
        .replace(/ç/g, 'c')
        .replace(/ğ/g, 'g')
        .replace(/ı/g, 'i')
        .replace(/ö/g, 'o')
        .replace(/ş/g, 's')
        .replace(/ü/g, 'u');
}

/**
 * Get team's recent matches using DAY-BY-DAY approach
 * Since team+from/to doesn't work in this API, we fetch each day individually
 * and filter by team name. Fetches last 14 days.
 */
export async function getTeamRecentMatches(teamId: number, teamName: string): Promise<FootballMatch[]> {
    const finishedStatuses = ['FT', 'AET', 'PEN'];
    const daysToFetch = 14; // Last 14 days

    console.log(`[API] Fetching recent matches for "${teamName}" (last ${daysToFetch} days)`);

    // Generate dates for last 14 days
    const dates: string[] = [];
    for (let i = 1; i <= daysToFetch; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        dates.push(date.toISOString().split('T')[0]);
    }

    // Fetch all days in parallel (chunked to avoid overwhelming API)
    const chunkSize = 5;
    const allMatches: FootballMatch[] = [];

    for (let i = 0; i < dates.length; i += chunkSize) {
        const chunk = dates.slice(i, i + chunkSize);

        const promises = chunk.map(async (date) => {
            try {
                const response = await fetch(
                    `${BASE_URL}/fixtures?date=${date}`,
                    { headers }
                );

                if (!response.ok) return [];

                const data = await response.json();
                const fixtures = data?.response;

                if (!fixtures || !Array.isArray(fixtures)) return [];

                return fixtures.map(mapFixture);
            } catch {
                return [];
            }
        });

        const results = await Promise.all(promises);
        results.forEach(matches => allMatches.push(...matches));
    }

    // Filter by team name (normalized for Turkish characters)
    const teamNameNormalized = normalizeTurkish(teamName);
    const teamMatches = allMatches.filter(m =>
        normalizeTurkish(m.homeTeam).includes(teamNameNormalized) ||
        normalizeTurkish(m.awayTeam).includes(teamNameNormalized)
    );

    // Filter only finished matches
    const finishedMatches = teamMatches.filter(m => finishedStatuses.includes(m.status));

    // Sort by date (newest first)
    return finishedMatches.sort((a, b) => b.rawDate.localeCompare(a.rawDate));
}




/**
 * Get today's live and finished matches from top leagues
 */
export async function getTodaysMatches(): Promise<FootballMatch[]> {
    try {
        const today = getTodayDate();
        const response = await fetch(
            `${BASE_URL}/fixtures?date=${today}`,
            { headers }
        );

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        const fixtures = data?.response;

        if (!fixtures || !Array.isArray(fixtures)) {
            return [];
        }

        // Top leagues IDs
        const topLeagues = [39, 140, 78, 135, 61, 94, 203, 2, 3];

        // Filter popular leagues
        const popularMatches = fixtures.filter(
            (item: any) => topLeagues.includes(item.league.id)
        );

        return popularMatches.slice(0, 15).map(mapFixture);
    } catch (error) {
        return [];
    }
}

/**
 * Get yesterday's matches from top leagues (fallback)
 */
export async function getYesterdaysMatches(): Promise<FootballMatch[]> {
    try {
        const yesterday = getYesterdayDate();
        const response = await fetch(
            `${BASE_URL}/fixtures?date=${yesterday}`,
            { headers }
        );

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        const fixtures = data?.response;

        if (!fixtures || !Array.isArray(fixtures)) {
            return [];
        }

        const topLeagues = [39, 140, 78, 135, 61, 94, 203, 2, 3];

        const popularMatches = fixtures.filter(
            (item: any) => topLeagues.includes(item.league.id) && item.fixture.status.short === 'FT'
        );

        return popularMatches.slice(0, 15).map(mapFixture);
    } catch (error) {
        return [];
    }
}

/**
 * Get recent finished matches from last 3 days (fallback when today has no matches)
 */
export async function getRecentFinishedMatches(): Promise<FootballMatch[]> {
    try {
        const allMatches: FootballMatch[] = [];
        const topLeagues = [39, 140, 78, 135, 61, 94, 203, 2, 3];
        const finishedStatuses = ['FT', 'AET', 'PEN'];

        for (let daysAgo = 1; daysAgo <= 3; daysAgo++) {
            const date = new Date();
            date.setDate(date.getDate() - daysAgo);
            const dateStr = date.toISOString().split('T')[0];

            try {
                const response = await fetch(
                    `${BASE_URL}/fixtures?date=${dateStr}`,
                    { headers }
                );

                if (!response.ok) continue;

                const data = await response.json();
                const fixtures = data?.response;

                if (!fixtures || !Array.isArray(fixtures)) continue;

                const finishedMatches = fixtures.filter(
                    (item: any) =>
                        topLeagues.includes(item.league.id) &&
                        finishedStatuses.includes(item.fixture.status.short)
                );

                const mappedMatches = finishedMatches.map(mapFixture);
                allMatches.push(...mappedMatches);
            } catch (e) {
                // Silent fail for individual date fetch
            }
        }

        return allMatches
            .sort((a, b) => b.rawDate.localeCompare(a.rawDate))
            .slice(0, 20);
    } catch (error) {
        return [];
    }
}

/**
 * Get fixtures for a specific date from top leagues
 * @param dateString - Date in YYYY-MM-DD format
 * @param signal - Optional AbortSignal to cancel the request
 */
export async function getFixturesByDate(dateString: string, signal?: AbortSignal): Promise<FootballMatch[]> {
    const topLeagues = [39, 140, 78, 135, 61, 94, 203, 2, 3];

    const fetchDateFixtures = async (date: string): Promise<FootballMatch[]> => {
        try {
            const response = await fetch(
                `${BASE_URL}/fixtures?date=${date}`,
                {
                    headers,
                    signal // Pass abort signal to fetch
                }
            );

            if (!response.ok) {
                console.error(`API Error: ${response.status}`);
                return [];
            }

            const data = await response.json();
            const fixtures = data?.response;

            if (!fixtures || !Array.isArray(fixtures)) {
                return [];
            }

            // Filter popular leagues
            const popularMatches = fixtures.filter(
                (item: any) => topLeagues.includes(item.league.id)
            );

            // Sort by time
            const sortedMatches = popularMatches.sort((a: any, b: any) => {
                const timeA = a.fixture.date || '';
                const timeB = b.fixture.date || '';
                return timeA.localeCompare(timeB);
            });

            return sortedMatches.map(mapFixture);
        } catch (error: any) {
            // Re-throw abort errors so they can be handled by the caller
            if (error?.name === 'AbortError') {
                throw error;
            }
            console.error('Error fetching fixtures by date:', error);
            return [];
        }
    };

    // Try the requested date first
    let matches = await fetchDateFixtures(dateString);

    // If no matches and date is in 2026, try the equivalent date in 2025 as fallback
    if (matches.length === 0 && dateString.startsWith('2026')) {
        const fallbackDate = dateString.replace('2026', '2025');
        console.log(`No matches for ${dateString}, trying fallback: ${fallbackDate}`);
        matches = await fetchDateFixtures(fallbackDate);
    }

    return matches;
}

/**
 * Search for fixtures by team name
 * First searches teams, then fetches their upcoming fixtures
 */
export async function searchFixtures(query: string): Promise<FootballMatch[]> {
    try {
        if (!query || query.trim().length < 2) {
            return [];
        }

        // First search for teams
        const teams = await searchTeams(query);

        if (teams.length === 0) {
            return [];
        }

        // Get today and next 7 days
        const dates: string[] = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date();
            date.setDate(date.getDate() + i);
            dates.push(getLocalDateString(date));
        }

        // Fetch fixtures for the first matched team
        const teamId = teams[0].id;
        const allMatches: FootballMatch[] = [];

        for (const date of dates) {
            try {
                const response = await fetch(
                    `${BASE_URL}/fixtures?date=${date}&team=${teamId}`,
                    { headers }
                );

                if (!response.ok) continue;

                const data = await response.json();
                const fixtures = data?.response;

                if (fixtures && Array.isArray(fixtures)) {
                    allMatches.push(...fixtures.map(mapFixture));
                }
            } catch {
                // Silent fail for individual date fetch
            }
        }

        // Also get their recent finished matches
        const recentMatches = await getLastMatches(teamId);

        // Combine and dedupe
        const combined = [...allMatches, ...recentMatches];
        const unique = combined.filter((match, index, self) =>
            index === self.findIndex(m => m.apiId === match.apiId)
        );

        // Sort by date (newest first for finished, then upcoming by time)
        return unique.sort((a, b) => {
            // Upcoming matches first (NS status)
            if (a.status === 'NS' && b.status !== 'NS') return -1;
            if (a.status !== 'NS' && b.status === 'NS') return 1;
            // Then by date
            return b.rawDate.localeCompare(a.rawDate);
        }).slice(0, 20);
    } catch (error) {
        console.error('Error searching fixtures:', error);
        return [];
    }
}

// ============ LEAGUE PRIORITY SYSTEM ============
// Higher priority = more important league, should appear first

const LEAGUE_PRIORITY: { [key: number]: number } = {
    // UEFA Competitions
    2: 100,    // UEFA Champions League
    3: 95,     // UEFA Europa League
    848: 90,   // UEFA Conference League

    // Top 5 European Leagues
    39: 85,    // Premier League (England)
    140: 80,   // La Liga (Spain)
    135: 75,   // Serie A (Italy)
    78: 70,    // Bundesliga (Germany)
    61: 65,    // Ligue 1 (France)

    // Other Notable Leagues
    203: 60,   // Süper Lig (Turkey)
    94: 55,    // Primeira Liga (Portugal)
    88: 50,    // Eredivisie (Netherlands)
    144: 45,   // Jupiler Pro League (Belgium)

    // International
    4: 40,     // Euro Championship
    1: 35,     // World Cup
};

function getLeaguePriority(leagueId: number): number {
    return LEAGUE_PRIORITY[leagueId] || 0;
}

/**
 * Get upcoming matches for the next 3 days, sorted by league priority
 * Fetches from top leagues and returns scheduled (NS) matches
 */
export async function getUpcomingMatches(): Promise<FootballMatch[]> {
    const topLeagues = [2, 3, 39, 140, 135, 78, 61, 203]; // UCL, UEL, EPL, LaLiga, SerieA, Bundesliga, Ligue1, SüperLig

    const fetchDatesMatches = async (dates: string[]): Promise<FootballMatch[]> => {
        const allMatches: FootballMatch[] = [];

        // Fetch each date in parallel
        const fetchPromises = dates.map(async (date) => {
            try {
                const url = `${BASE_URL}/fixtures?date=${date}`;
                const response = await fetch(url, { headers });
                const data = await response.json();

                if (data?.response?.length > 0) {
                    // Filter for scheduled matches (NS = Not Started) from top leagues
                    const scheduledMatches = data.response
                        .filter((item: any) => {
                            const status = item.fixture.status.short;
                            const leagueId = item.league.id;
                            return status === 'NS' && topLeagues.includes(leagueId);
                        })
                        .map(mapFixture);

                    return scheduledMatches;
                }
                return [];
            } catch (error) {
                return [];
            }
        });

        const results = await Promise.all(fetchPromises);
        results.forEach(matches => allMatches.push(...matches));

        return allMatches;
    };

    try {
        const today = new Date();
        const dates: string[] = [];

        // Get next 3 days (using local timezone)
        for (let i = 0; i < 3; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + i);
            dates.push(getLocalDateString(date));
        }

        // Try fetching with current dates
        let allMatches = await fetchDatesMatches(dates);

        // If no matches and dates are in 2026, try 2025 as fallback
        if (allMatches.length === 0 && dates[0]?.startsWith('2026')) {
            console.log('No matches for 2026 dates, trying 2025 fallback...');
            const fallbackDates = dates.map(d => d.replace('2026', '2025'));
            allMatches = await fetchDatesMatches(fallbackDates);
        }

        // Sort by league priority (highest first), then by date/time
        const sortedMatches = allMatches.sort((a, b) => {
            // First sort by league priority (higher = first)
            const priorityDiff = getLeaguePriority(b.leagueId) - getLeaguePriority(a.leagueId);
            if (priorityDiff !== 0) return priorityDiff;

            // Then sort by date (earlier = first)
            const dateCompare = a.rawDate.localeCompare(b.rawDate);
            if (dateCompare !== 0) return dateCompare;

            // Then by time
            return (a.time || '').localeCompare(b.time || '');
        });

        // Return top 15 matches
        return sortedMatches.slice(0, 15);
    } catch (error) {
        return [];
    }
}
