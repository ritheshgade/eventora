const crypto = require('crypto');
const path = require('path');
const dotenv = require('dotenv');

const SERPAPI_ENDPOINT = 'https://serpapi.com/search.json';
const DEFAULT_IRL_IMAGE = 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=1200&auto=format&fit=crop';
const CACHE_TTL_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10000;

const serpCache = new Map();

function buildEventQuery(search, location) {
    const cleanSearch = (search || '').trim();
    const cleanLocation = (location || '').trim();

    if (cleanSearch && cleanLocation) {
        return `${cleanSearch} events in ${cleanLocation}`;
    }
    if (cleanLocation) {
        return `Events in ${cleanLocation}`;
    }
    if (cleanSearch) {
        return cleanSearch.toLowerCase().includes('event') ? cleanSearch : `${cleanSearch} events`;
    }
    return process.env.SERPAPI_DEFAULT_QUERY || 'Upcoming events';
}

function parseSerpApiDate(dateObj) {
    const rawStart = dateObj?.start_date || dateObj?.when || '';
    if (!rawStart) {
        return new Date();
    }

    const currentYear = new Date().getFullYear();
    const hasYear = /\b20\d{2}\b/.test(rawStart);
    const candidate = hasYear ? rawStart : `${rawStart} ${currentYear}`;
    const parsed = new Date(candidate);

    if (!Number.isNaN(parsed.getTime())) {
        // If a month/day without year already passed this year, assume next year
        if (!hasYear && parsed.getTime() < Date.now() - 24 * 60 * 60 * 1000) {
            const nextYearParsed = new Date(`${rawStart} ${currentYear + 1}`);
            if (!Number.isNaN(nextYearParsed.getTime())) {
                return nextYearParsed;
            }
        }
        return parsed;
    }

    return new Date();
}

function inferCategory(title = '', description = '', search = '') {
    const text = `${title} ${description} ${search}`.toLowerCase();
    if (/(music|concert|dj|festival|band|jazz|rock|edm)/.test(text)) return 'Music';
    if (/(tech|developer|coding|ai|software|hackathon|cloud|startup|data)/.test(text)) return 'Technology';
    if (/(business|summit|conference|networking|marketing|finance)/.test(text)) return 'Business';
    if (/(art|exhibition|gallery|museum|theater|comedy|film)/.test(text)) return 'Art';
    if (/(sport|marathon|cricket|football|basketball|fitness|yoga)/.test(text)) return 'Sports';
    return 'IRL Event';
}

function mapSerpApiEvent(item, searchQuery) {
    const title = (item.title || 'Untitled IRL Event').trim();
    const addressParts = Array.isArray(item.address) ? item.address.filter(Boolean) : [];
    const venueName = item.venue?.name || '';
    const location = addressParts.join(', ') || venueName || 'Location TBA';
    const startDate = item.date?.start_date || '';
    const whenText = item.date?.when || startDate || '';

    const externalId = crypto
        .createHash('sha256')
        .update(`${title}|${startDate}|${location}`)
        .digest('hex')
        .slice(0, 24);

    const ticketInfo = Array.isArray(item.ticket_info)
        ? item.ticket_info
            .filter((t) => t && t.link)
            .map((t) => ({ source: t.source || 'Tickets', link: t.link }))
        : [];

    return {
        externalId,
        source: 'serpapi',
        title,
        description: item.description || `${title} at ${location}.`,
        date: parseSerpApiDate(item.date),
        whenText,
        location,
        venueName,
        category: inferCategory(title, item.description, searchQuery),
        image: item.thumbnail || item.image || DEFAULT_IRL_IMAGE,
        externalUrl: item.link || ticketInfo[0]?.link || '',
        ticketInfo
    };
}

/**
 * Fetches live IRL events from SerpApi's Google Events engine with in-memory TTL caching.
 * @param {object} options
 * @param {string} [options.search] - Optional search keyword.
 * @param {string} [options.location] - Optional city or region name.
 * @param {string} [options.gl] - Optional country code (default from env or 'us').
 * @param {string} [options.hl] - Optional language code (default from env or 'en').
 * @returns {Promise<{events: Array<object>, cached: boolean, query: string}>}
 */
async function fetchSerpApiEvents({ search = '', location = '', gl, hl } = {}) {
    if (!(process.env.SERPAPI_KEY || '').trim()) {
        dotenv.config({ path: path.join(__dirname, '../.env'), override: true, quiet: true });
    }
    const apiKey = (process.env.SERPAPI_KEY || '').trim();
    if (!apiKey) {
        const error = new Error('SERPAPI_KEY is not configured in server/.env');
        error.code = 'SERPAPI_NOT_CONFIGURED';
        throw error;
    }

    const query = buildEventQuery(search, location);
    const country = gl || process.env.SERPAPI_GL || 'us';
    const language = hl || process.env.SERPAPI_HL || 'en';
    const cacheKey = `${query.toLowerCase()}|${country}|${language}`;

    const cachedEntry = serpCache.get(cacheKey);
    if (cachedEntry && Date.now() - cachedEntry.timestamp < CACHE_TTL_MS) {
        return { events: cachedEntry.events, cached: true, query };
    }

    const params = new URLSearchParams({
        engine: 'google_events',
        q: query,
        hl: language,
        gl: country,
        api_key: apiKey
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(`${SERPAPI_ENDPOINT}?${params.toString()}`, {
            signal: controller.signal
        });
        const data = await response.json();

        if (!response.ok || data.error) {
            throw new Error(data.error || `SerpApi request failed with status ${response.status}`);
        }

        const rawResults = Array.isArray(data.events_results) ? data.events_results : [];
        const dedupedById = new Map();
        for (const item of rawResults) {
            const mapped = mapSerpApiEvent(item, search);
            if (!dedupedById.has(mapped.externalId)) {
                dedupedById.set(mapped.externalId, mapped);
            }
        }

        const events = Array.from(dedupedById.values());
        serpCache.set(cacheKey, { events, timestamp: Date.now() });

        return { events, cached: false, query };
    } finally {
        clearTimeout(timeoutId);
    }
}

module.exports = {
    fetchSerpApiEvents,
    buildEventQuery,
    parseSerpApiDate,
    mapSerpApiEvent
};
