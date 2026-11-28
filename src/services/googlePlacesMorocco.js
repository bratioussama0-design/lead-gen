// Google Places API (New) Text Search, scoped to Morocco.
// Docs: https://developers.google.com/maps/documentation/places/web-service/text-search

import { ALL_MOROCCO } from '../data/moroccoCities';
import { buildDemoPlaces } from '../data/demoPlaces';

const ENDPOINT = 'https://places.googleapis.com/v1/places:searchText';
const MAX_PAGES = 3; // 3 pages x 20 results = up to 60 places per search

const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.websiteUri',
  'places.rating',
  'places.userRatingCount',
  'places.primaryTypeDisplayName',
  'places.googleMapsUri',
  'places.currentOpeningHours',
  'places.regularOpeningHours',
  'nextPageToken',
].join(',');

// Rectangle around Morocco (incl. the southern provinces) to keep results in-country.
const MOROCCO_BOUNDS = {
  low: { latitude: 20.7, longitude: -17.2 },
  high: { latitude: 35.95, longitude: -0.9 },
};

export function getApiKey() {
  return process.env.REACT_APP_GOOGLE_PLACES_API_KEY || '';
}

export function isDemoMode() {
  return getApiKey() === '';
}

export function buildTextQuery({ query, city, area }) {
  const place = [area, city.id === ALL_MOROCCO.id ? '' : city.label].filter(Boolean).join(' ');
  return [String(query || '').trim(), place].filter(Boolean).join(' ') + ', Morocco';
}

async function describeError(response) {
  let detail = '';
  try {
    const data = await response.json();
    detail = (data && data.error && data.error.message) || '';
  } catch {
    detail = '';
  }

  if (response.status === 403) {
    return `Google rejected the request (403). Check that "Places API (New)" is enabled, billing is active, and the key's referrer restrictions include this site. ${detail}`.trim();
  }
  if (response.status === 400) return `Invalid search request (400). ${detail}`.trim();
  if (response.status === 429) {
    return 'Google Places quota exceeded (429). Try again later or raise the quota in Google Cloud Console.';
  }
  return `Google Places API error (${response.status}). ${detail}`.trim();
}

function normalizePlace(raw, index) {
  const national = raw.nationalPhoneNumber || '';
  const international = raw.internationalPhoneNumber || '';
  return {
    id: raw.id || `place-${index}`,
    name: (raw.displayName && raw.displayName.text) || 'Unnamed place',
    category: (raw.primaryTypeDisplayName && raw.primaryTypeDisplayName.text) || '',
    address: raw.formattedAddress || '',
    phone: national || international,
    phoneHref: international || national,
    website: raw.websiteUri || '',
    rating: typeof raw.rating === 'number' ? raw.rating : null,
    reviews: typeof raw.userRatingCount === 'number' ? raw.userRatingCount : null,
    mapsUrl: raw.googleMapsUri || '',
    currentOpeningHours: raw.currentOpeningHours || null,
    regularOpeningHours: raw.regularOpeningHours || null,
    isDemo: false,
  };
}

function isInMorocco(raw) {
  const address = raw.formattedAddress;
  return !address || /maroc|morocco|المغرب/i.test(address);
}

async function searchLive({ textQuery, signal }) {
  const rawPlaces = [];
  let pageToken = '';

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const body = {
      textQuery,
      regionCode: 'MA',
      languageCode: 'fr',
      pageSize: 20,
      locationRestriction: { rectangle: MOROCCO_BOUNDS },
    };
    if (pageToken) body.pageToken = pageToken;

    const response = await fetch(ENDPOINT, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': getApiKey(),
        'X-Goog-FieldMask': FIELD_MASK,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) throw new Error(await describeError(response));

    const data = await response.json();
    if (Array.isArray(data.places)) rawPlaces.push(...data.places);
    pageToken = data.nextPageToken || '';
    if (!pageToken) break;
  }

  const seen = new Set();
  return rawPlaces
    .filter(isInMorocco)
    .filter((raw) => {
      if (!raw.id) return true;
      if (seen.has(raw.id)) return false;
      seen.add(raw.id);
      return true;
    })
    .map(normalizePlace);
}

/**
 * Searches places in Morocco.
 * Returns { places, mode } where mode is "live" (Google data) or "demo" (sample data).
 */
export async function searchPlaces({ query, city, area = '', signal }) {
  if (isDemoMode()) {
    return { places: buildDemoPlaces({ query, city, area }), mode: 'demo' };
  }

  const textQuery = buildTextQuery({ query, city, area });
  const places = await searchLive({ textQuery, signal });
  return { places, mode: 'live' };
}
