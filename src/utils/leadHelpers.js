/**
 * Lead helpers: normalization, deduplication, filtering, sorting, CSV export.
 * Pure functions (except `downloadCsv`), so they are easy to test.
 */

/* ------------------------------ Text helpers ------------------------------ */

/** Trim and collapse whitespace; non-strings become an empty string. */
export function cleanText(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

/** Lowercase, accent-free, punctuation-free text used for comparisons. */
function toKeyText(value) {
  return cleanText(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Returns a valid http(s) URL or an empty string (blocks javascript: etc.). */
function toSafeUrl(value) {
  const text = cleanText(value);
  if (!text) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function toNumberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/* ------------------------------ Normalization ----------------------------- */

/**
 * Convert a raw Places record into the app's lead shape.
 * @returns {{ id: string, name: string, address: string, phone: string,
 *   website: string, rating: number|null, reviews: number|null, mapsUrl: string }}
 */
export function normalizeLead(raw, index = 0) {
  return {
    id: raw?.id ? String(raw.id) : `lead-${index}`,
    name: cleanText(raw?.displayName?.text ?? raw?.name),
    address: cleanText(raw?.formattedAddress),
    phone: cleanText(raw?.internationalPhoneNumber || raw?.nationalPhoneNumber),
    website: toSafeUrl(raw?.websiteUri),
    rating: toNumberOrNull(raw?.rating),
    reviews: toNumberOrNull(raw?.userRatingCount),
    mapsUrl: toSafeUrl(raw?.googleMapsUri),
  };
}

/* ------------------------------ Deduplication ----------------------------- */

/** Keys that identify the "same" business; a match on any key means duplicate. */
function getDedupeKeys(lead) {
  const keys = [];

  if (!lead.id.startsWith('lead-')) keys.push(`id:${lead.id}`);

  // Last 9 digits match both "+212 524 12 34 56" and "0524 12 34 56".
  const digits = lead.phone.replace(/\D/g, '');
  if (digits.length >= 8) keys.push(`phone:${digits.slice(-9)}`);

  const name = toKeyText(lead.name);
  if (name) keys.push(`name:${name}|${toKeyText(lead.address)}`);

  return keys;
}

/** Fill empty fields on `target` with data from `source`. */
function mergeLead(target, source) {
  ['address', 'phone', 'website', 'mapsUrl'].forEach((field) => {
    if (!target[field] && source[field]) target[field] = source[field];
  });
  ['rating', 'reviews'].forEach((field) => {
    if (target[field] === null && source[field] !== null) target[field] = source[field];
  });
}

/** Remove duplicates, merging missing details into the first occurrence. */
export function dedupeLeads(leads) {
  const index = new Map();
  const unique = [];

  leads.forEach((lead) => {
    const candidate = { ...lead };
    const match = getDedupeKeys(candidate)
      .map((key) => index.get(key))
      .find(Boolean);

    const target = match ?? candidate;
    if (match) mergeLead(match, candidate);
    else unique.push(candidate);

    getDedupeKeys(target).forEach((key) => index.set(key, target));
  });

  return unique;
}

/** Full cleaning pipeline: drop closed/nameless entries, normalize, dedupe. */
export function processLeads(rawResults) {
  const normalized = (rawResults ?? [])
    .filter((raw) => raw?.businessStatus !== 'CLOSED_PERMANENTLY')
    .map(normalizeLead)
    .filter((lead) => lead.name);

  return dedupeLeads(normalized);
}

/* --------------------------- Filtering and sorting -------------------------- */

export function filterLeads(
  leads,
  { query = '', hasPhone = false, hasWebsite = false, minRating = 0 } = {}
) {
  const needle = toKeyText(query);

  return leads.filter((lead) => {
    if (hasPhone && !lead.phone) return false;
    if (hasWebsite && !lead.website) return false;
    if (minRating > 0 && (lead.rating ?? 0) < minRating) return false;
    if (needle && !toKeyText(`${lead.name} ${lead.address}`).includes(needle)) return false;
    return true;
  });
}

export const SORT_OPTIONS = [
  { value: 'rating', label: 'Top rated' },
  { value: 'reviews', label: 'Most reviewed' },
  { value: 'name', label: 'Name (A–Z)' },
];

const SORTERS = {
  rating: (a, b) =>
    (b.rating ?? -1) - (a.rating ?? -1) || (b.reviews ?? -1) - (a.reviews ?? -1),
  reviews: (a, b) => (b.reviews ?? -1) - (a.reviews ?? -1),
  name: (a, b) => a.name.localeCompare(b.name),
};

export function sortLeads(leads, sortBy) {
  const sorter = SORTERS[sortBy];
  return sorter ? [...leads].sort(sorter) : leads;
}

/* ------------------------------- CSV export ------------------------------- */

const CSV_COLUMNS = [
  { header: 'Name', value: (lead) => lead.name },
  { header: 'Address', value: (lead) => lead.address },
  { header: 'Phone', value: (lead) => lead.phone },
  { header: 'Website', value: (lead) => lead.website },
  { header: 'Rating', value: (lead) => lead.rating ?? '' },
  { header: 'Reviews', value: (lead) => lead.reviews ?? '' },
  { header: 'Google Maps URL', value: (lead) => lead.mapsUrl },
];

const PHONE_LIKE = /^[+-]?[\d\s().-]+$/;

/** Escape a CSV cell and neutralize spreadsheet formula injection. */
function escapeCsvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text) && !PHONE_LIKE.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(leads) {
  const header = CSV_COLUMNS.map((col) => escapeCsvCell(col.header)).join(',');
  const rows = leads.map((lead) =>
    CSV_COLUMNS.map((col) => escapeCsvCell(col.value(lead))).join(',')
  );
  return [header, ...rows].join('\r\n');
}

export function buildCsvFilename(niche, location, date = new Date()) {
  const slug = (text) => toKeyText(text).replace(/\s+/g, '-') || 'search';
  return `leads_${slug(niche)}_${slug(location)}_${date.toISOString().slice(0, 10)}.csv`;
}

/** Trigger a browser download. A BOM keeps accents/Arabic intact in Excel. */
export function downloadCsv(filename, csv) {
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
