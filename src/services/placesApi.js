/**
 * Places API service.
 *
 * Uses Google Places API (New) Text Search. When no API key is configured,
 * it falls back to deterministic mock data so the app works out of the box.
 *
 * Both paths return raw records in the Google Places (New) response shape, so
 * `normalizeLead` in utils/leadHelpers.js handles them identically.
 */

const API_KEY = process.env.REACT_APP_GOOGLE_PLACES_API_KEY;
const ENDPOINT = 'https://places.googleapis.com/v1/places:searchText';

const PAGE_SIZE = 20; // Text Search maximum per page
const MAX_PAGES = 3; // Up to 60 results per search (controls API cost)

const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.websiteUri',
  'places.rating',
  'places.userRatingCount',
  'places.googleMapsUri',
  'places.businessStatus',
  'nextPageToken',
].join(',');

/** True when no API key is configured and mock data will be used. */
export const isMockMode = () => !API_KEY;

/**
 * Search businesses for a niche in a location.
 * @param {{ niche: string, location: string, signal?: AbortSignal }} params
 * @returns {Promise<{ results: object[], source: 'google' | 'mock' }>}
 */
export async function searchBusinesses({ niche, location, signal }) {
  if (isMockMode()) {
    await delay(600, signal);
    return { results: buildMockResults(niche, location), source: 'mock' };
  }
  const results = await fetchGooglePlaces(`${niche} in ${location}`, signal);
  return { results, source: 'google' };
}

/* ----------------------------- Google Places ----------------------------- */

async function fetchGooglePlaces(textQuery, signal) {
  const results = [];
  let pageToken;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': API_KEY,
        'X-Goog-FieldMask': FIELD_MASK,
      },
      body: JSON.stringify({
        textQuery,
        pageSize: PAGE_SIZE,
        ...(pageToken && { pageToken }),
      }),
    });

    if (!response.ok) {
      throw new Error(await readApiError(response));
    }

    const data = await response.json();
    results.push(...(data.places ?? []));

    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }

  return results;
}

async function readApiError(response) {
  try {
    const body = await response.json();
    return body?.error?.message || `Places API request failed (${response.status}).`;
  } catch {
    return `Places API request failed (${response.status}).`;
  }
}

/* ------------------------------- Mock data ------------------------------- */

const MOCK_NAME_PARTS = [
  'Atlas', 'Medina', 'Al Amal', 'Majorelle', 'Kenzi', 'Nour',
  'Safa', 'Horizon', 'Palmeraie', 'Ibn Sina', 'Al Baraka', 'Menara',
];

const MOCK_STREETS = [
  'Avenue Mohammed V',
  'Boulevard Zerktouni',
  'Rue de Yougoslavie',
  'Avenue Hassan II',
  'Boulevard Mohammed VI',
  'Rue de la Liberté',
];

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });
}

function hashString(text) {
  let hash = 2166136261;
  for (const char of text) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Small seeded PRNG so the same search always returns the same mock data. */
function createRandom(seed) {
  let state = seed;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const toTitleCase = (text) =>
  text.trim().toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());

const toSlug = (text) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Builds realistic mock results, including intentional duplicates and missing
 * fields, so the cleaning and deduplication logic is visible in the UI.
 */
function buildMockResults(niche, location) {
  const random = createRandom(hashString(`${niche}|${location}`.toLowerCase()));
  const int = (min, max) => Math.floor(random() * (max - min + 1)) + min;
  const pair = () => String(int(10, 99));
  const label = toTitleCase(niche);
  const city = toTitleCase(location);

  const places = MOCK_NAME_PARTS.map((part, index) => {
    const [a, b, c, d] = [String(int(20, 29)), pair(), pair(), pair()];
    const hasPhone = index % 5 !== 4;
    const hasWebsite = random() > 0.5;
    const reviews = int(3, 420);

    return {
      id: `mock-${index}`,
      displayName: { text: `${label} ${part}` },
      formattedAddress: `${int(1, 180)} ${MOCK_STREETS[index % MOCK_STREETS.length]}, ${city}, Morocco`,
      internationalPhoneNumber: hasPhone ? `+212 5${a} ${b} ${c} ${d}` : undefined,
      nationalPhoneNumber: hasPhone ? `05${a} ${b} ${c} ${d}` : undefined,
      websiteUri: hasWebsite ? `https://www.${toSlug(part)}-${toSlug(label)}.ma/` : undefined,
      rating: Math.round((3 + random() * 2) * 10) / 10,
      userRatingCount: reviews,
      googleMapsUri: `https://maps.google.com/?cid=${hashString(`${part}${label}${city}`)}`,
      businessStatus: 'OPERATIONAL',
    };
  });

  // Intentional noise: a same-phone duplicate with messy formatting,
  // a same-name/address duplicate, and a permanently closed business.
  const [first, , , fourth] = places;
  const noise = [
    {
      ...first,
      id: 'mock-dup-1',
      displayName: { text: `  ${first.displayName.text.toUpperCase()}  ` },
      internationalPhoneNumber: undefined,
      websiteUri: undefined,
    },
    {
      ...fourth,
      id: 'mock-dup-2',
      displayName: { text: fourth.displayName.text },
      internationalPhoneNumber: undefined,
      nationalPhoneNumber: undefined,
    },
    {
      id: 'mock-closed',
      displayName: { text: `${label} Closed Example` },
      formattedAddress: `12 Rue Closed, ${city}, Morocco`,
      businessStatus: 'CLOSED_PERMANENTLY',
    },
  ];

  return [...places, ...noise];
}
