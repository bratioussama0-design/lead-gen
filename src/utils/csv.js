// CSV export helpers (UTF-8 with BOM so Excel shows French/Arabic text correctly).

const COLUMNS = [
  'Name',
  'Category',
  'Address',
  'Phone',
  'Website',
  'Rating',
  'Reviews',
  'Status now (Morocco time)',
  'Night duty / open late',
  "Today's hours",
  'Google Maps',
  'Source',
];

const PHONE_LIKE = /^[+-]?[\d\s().-]+$/;

function escapeCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  // Neutralize spreadsheet formula injection (but keep phone numbers intact).
  if (/^[=@\t\r]/.test(text) || (/^[+-]/.test(text) && !PHONE_LIKE.test(text))) {
    text = `'${text}`;
  }
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** entries: [{ place, info }] where info comes from analyzePlace(). */
export function placesToCsv(entries) {
  const rows = entries.map(({ place, info }) => [
    place.name,
    place.category,
    place.address,
    place.phone,
    place.website,
    place.rating,
    place.reviews,
    info.status.toUpperCase(),
    info.duty.label,
    info.todayHours,
    place.mapsUrl,
    place.isDemo ? 'demo' : 'google-places',
  ]);
  return [COLUMNS, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
}

export function buildCsvFilename(label) {
  const slug = String(label || 'morocco')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `morocco-places-${slug || 'search'}-${new Date().toISOString().slice(0, 10)}.csv`;
}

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
