import { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import SearchBar from './components/SearchBar';
import PlaceCard from './components/PlaceCard';
import { ALL_MOROCCO, CATEGORY_PRESETS, getCityById } from './data/moroccoCities';
import { isDemoMode, searchPlaces } from './services/googlePlacesMorocco';
import { analyzePlace, formatMoroccoTime } from './utils/openingHours';
import { buildCsvFilename, downloadCsv, placesToCsv } from './utils/csv';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Google relevance' },
  { value: 'open', label: 'Open first' },
  { value: 'rating', label: 'Highest rating' },
  { value: 'reviews', label: 'Most reviews' },
  { value: 'name', label: 'Name (A–Z)' },
];

const STATUS_RANK = { open: 0, unknown: 1, closed: 2 };
const REFRESH_MS = 60 * 1000;

function sortEntries(entries, sortBy) {
  const list = [...entries];
  const rating = (entry) => (entry.place.rating === null ? -1 : entry.place.rating);
  const reviews = (entry) => (entry.place.reviews === null ? -1 : entry.place.reviews);

  if (sortBy === 'rating') {
    list.sort((a, b) => rating(b) - rating(a) || reviews(b) - reviews(a));
  } else if (sortBy === 'reviews') {
    list.sort((a, b) => reviews(b) - reviews(a));
  } else if (sortBy === 'name') {
    list.sort((a, b) => a.place.name.localeCompare(b.place.name, 'fr'));
  } else if (sortBy === 'open') {
    list.sort((a, b) => STATUS_RANK[a.info.status] - STATUS_RANK[b.info.status]);
  }
  return list;
}

export default function App() {
  const demo = isDemoMode();

  const [query, setQuery] = useState('');
  const [cityId, setCityId] = useState(ALL_MOROCCO.id);
  const [area, setArea] = useState('');
  const [presetId, setPresetId] = useState('custom');
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [nightDutyOnly, setNightDutyOnly] = useState(false);
  const [textFilter, setTextFilter] = useState('');
  const [sortBy, setSortBy] = useState('relevance');

  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [error, setError] = useState('');
  const [results, setResults] = useState(null); // { places, mode, cityLabel }
  const [now, setNow] = useState(() => new Date());

  const abortRef = useRef(null);

  // Keep OPEN / CLOSED badges accurate while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  // Cancel any in-flight request on unmount.
  useEffect(() => () => abortRef.current?.abort(), []);

  const entries = useMemo(
    () =>
      results ? results.places.map((place) => ({ place, info: analyzePlace(place, now) })) : [],
    [results, now]
  );

  const visibleEntries = useMemo(() => {
    const needle = textFilter.trim().toLowerCase();
    const filtered = entries.filter(({ place, info }) => {
      if (openNowOnly && info.status !== 'open') return false;
      if (nightDutyOnly && !info.duty.isNightDuty) return false;
      if (!needle) return true;
      return `${place.name} ${place.address} ${place.category}`.toLowerCase().includes(needle);
    });
    return sortEntries(filtered, sortBy);
  }, [entries, openNowOnly, nightDutyOnly, textFilter, sortBy]);

  async function runSearch(overrides = {}) {
    const next = { query, cityId, area, ...overrides };
    const term = next.query.trim();

    if (!term) {
      setError('Type what you are looking for, or pick a quick category.');
      setStatus('error');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('loading');
    setError('');

    try {
      const city = getCityById(next.cityId);
      const { places, mode } = await searchPlaces({
        query: term,
        city,
        area: next.area,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setResults({ places, mode, cityLabel: next.area ? `${next.area}, ${city.label}` : city.label });
      setNow(new Date());
      setTextFilter('');
      setStatus('success');
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Something went wrong. Please try again.');
      setStatus('error');
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    runSearch();
  }

  function handleQueryChange(value) {
    setQuery(value);
    setPresetId('custom');
  }

  function handlePresetSelect(id) {
    const preset = CATEGORY_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setPresetId(id);
    setQuery(preset.query);
    if (preset.query) runSearch({ query: preset.query });
  }

  function handleCityChange(id) {
    setCityId(id);
    setArea('');
    if (query.trim()) runSearch({ cityId: id, area: '' });
  }

  function handleAreaChange(value) {
    setArea(value);
    if (query.trim()) runSearch({ area: value });
  }

  function handleExport() {
    if (!results || visibleEntries.length === 0) return;
    downloadCsv(buildCsvFilename(results.cityLabel), placesToCsv(visibleEntries));
  }

  const isLoading = status === 'loading';
  const filtersActive = openNowOnly || nightDutyOnly || textFilter.trim() !== '';

  return (
    <main className="app">
      <header className="header">
        <div>
          <h1>Morocco Places Finder</h1>
          <p>
            Find any pharmacy, agency, clinic, restaurant, café, bank or shop listed on Google Maps,
            in every city of Morocco.
          </p>
        </div>
        <span className="clock" title="Africa/Casablanca">
          Morocco time <strong>{formatMoroccoTime(now)}</strong>
        </span>
      </header>

      {demo && (
        <div className="banner" role="note">
          <strong>DEMO MODE</strong> — sample Moroccan data, not real businesses. Set{' '}
          <code>REACT_APP_GOOGLE_PLACES_API_KEY</code> to search live Google Maps results.
        </div>
      )}

      <SearchBar
        query={query}
        onQueryChange={handleQueryChange}
        cityId={cityId}
        onCityChange={handleCityChange}
        area={area}
        onAreaChange={handleAreaChange}
        presetId={presetId}
        onPresetSelect={handlePresetSelect}
        openNowOnly={openNowOnly}
        onOpenNowChange={setOpenNowOnly}
        nightDutyOnly={nightDutyOnly}
        onNightDutyChange={setNightDutyOnly}
        onSubmit={handleSubmit}
        loading={isLoading}
      />

      {status === 'error' && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}

      {isLoading && (
        <p className="status-line" role="status">
          Searching Google Maps…
        </p>
      )}

      {status === 'success' && results && (
        <section className="results" aria-live="polite">
          <div className="results__summary">
            <p>
              <strong>{visibleEntries.length}</strong> of {entries.length} places in{' '}
              {results.cityLabel}
              <span className="muted">
                {' '}
                · {results.mode === 'demo' ? 'demo data' : 'Google Maps data'}
              </span>
            </p>
            <button
              type="button"
              className="btn"
              onClick={handleExport}
              disabled={visibleEntries.length === 0}
            >
              Export CSV ({visibleEntries.length})
            </button>
          </div>

          <div className="results__tools">
            <input
              type="search"
              value={textFilter}
              onChange={(event) => setTextFilter(event.target.value)}
              placeholder="Filter results by name, address or category"
              aria-label="Filter results by name, address or category"
            />
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Sort results"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {visibleEntries.length === 0 ? (
            <p className="empty">
              {entries.length === 0
                ? 'No places found. Try a different search or city.'
                : filtersActive
                  ? 'No places match your filters. Try turning off Open now or 7irasa layliya.'
                  : 'No places to show.'}
            </p>
          ) : (
            <div className="grid">
              {visibleEntries.map(({ place, info }) => (
                <PlaceCard key={place.id} place={place} info={info} />
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
