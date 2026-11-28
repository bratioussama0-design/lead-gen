import { useEffect, useMemo, useRef, useState } from 'react';
import { isMockMode, searchBusinesses } from './services/placesApi';
import {
  SORT_OPTIONS,
  buildCsvFilename,
  downloadCsv,
  filterLeads,
  processLeads,
  sortLeads,
  toCsv,
} from './utils/leadHelpers';

const INITIAL_FILTERS = { query: '', hasPhone: false, hasWebsite: false, minRating: 0 };

export default function App() {
  const [niche, setNiche] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // { leads, rawCount, source, niche, location }
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState('rating');
  const abortRef = useRef(null);

  // Cancel any in-flight request on unmount.
  useEffect(() => () => abortRef.current?.abort(), []);

  const visibleLeads = useMemo(
    () => (result ? sortLeads(filterLeads(result.leads, filters), sortBy) : []),
    [result, filters, sortBy]
  );

  const updateFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  async function handleSearch(event) {
    event.preventDefault();
    const query = { niche: niche.trim(), location: location.trim() };

    if (!query.niche || !query.location) {
      setError('Please enter both a niche and a location.');
      setStatus('error');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('loading');
    setError('');

    try {
      const { results, source } = await searchBusinesses({ ...query, signal: controller.signal });
      setResult({
        leads: processLeads(results),
        rawCount: results.length,
        source,
        ...query,
      });
      setFilters(INITIAL_FILTERS);
      setStatus('success');
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Something went wrong. Please try again.');
      setStatus('error');
    }
  }

  function handleExport() {
    if (!result || visibleLeads.length === 0) return;
    downloadCsv(buildCsvFilename(result.niche, result.location), toCsv(visibleLeads));
  }

  const isLoading = status === 'loading';
  const removed = result ? result.rawCount - result.leads.length : 0;

  return (
    <>
      <style>{STYLES}</style>
      <main className="app">
        <header className="header">
          <h1>Lead Gen</h1>
          <p>Find, clean, and export targeted leads. Enter a niche and a location.</p>
        </header>

        {isMockMode() && (
          <div className="banner" role="note">
            Demo mode: no API key configured, so sample data is shown. Add{' '}
            <code>REACT_APP_GOOGLE_PLACES_API_KEY</code> to <code>.env.local</code> for real results.
          </div>
        )}

        <form className="search" onSubmit={handleSearch}>
          <label>
            Niche
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. pharmacy, agency, clinic"
              required
            />
          </label>
          <label>
            Location
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Marrakesh, Casablanca"
              required
            />
          </label>
          <button type="submit" className="btn primary" disabled={isLoading}>
            {isLoading ? 'Searching…' : 'Find leads'}
          </button>
        </form>

        {status === 'error' && (
          <div className="alert" role="alert">
            {error}
          </div>
        )}

        {status === 'success' && result && (
          <section className="results" aria-live="polite">
            <div className="summary">
              <p>
                <strong>{result.leads.length}</strong> clean leads for “{result.niche}” in{' '}
                {result.location}
                {removed > 0 && <span className="muted"> · {removed} duplicates/invalid removed</span>}
              </p>
              <button
                type="button"
                className="btn"
                onClick={handleExport}
                disabled={visibleLeads.length === 0}
              >
                Export CSV ({visibleLeads.length})
              </button>
            </div>

            <div className="filters">
              <input
                type="search"
                value={filters.query}
                onChange={(e) => updateFilter('query', e.target.value)}
                placeholder="Filter by name or address"
                aria-label="Filter by name or address"
              />
              <label className="check">
                <input
                  type="checkbox"
                  checked={filters.hasPhone}
                  onChange={(e) => updateFilter('hasPhone', e.target.checked)}
                />
                Has phone
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={filters.hasWebsite}
                  onChange={(e) => updateFilter('hasWebsite', e.target.checked)}
                />
                Has website
              </label>
              <select
                value={filters.minRating}
                onChange={(e) => updateFilter('minRating', Number(e.target.value))}
                aria-label="Minimum rating"
              >
                <option value={0}>Any rating</option>
                <option value={3.5}>3.5+ stars</option>
                <option value={4}>4+ stars</option>
                <option value={4.5}>4.5+ stars</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort leads"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {visibleLeads.length === 0 ? (
              <p className="empty">No leads match your filters.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Address</th>
                      <th>Phone</th>
                      <th>Website</th>
                      <th>Rating</th>
                      <th>Map</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td className="name">{lead.name}</td>
                        <td>{lead.address || '—'}</td>
                        <td>
                          {lead.phone ? (
                            <a href={`tel:${lead.phone.replace(/[^\d+]/g, '')}`}>{lead.phone}</a>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          {lead.website ? (
                            <a href={lead.website} target="_blank" rel="noopener noreferrer">
                              {new URL(lead.website).hostname.replace(/^www\./, '')}
                            </a>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          {lead.rating !== null
                            ? `${lead.rating.toFixed(1)}${lead.reviews !== null ? ` (${lead.reviews})` : ''}`
                            : '—'}
                        </td>
                        <td>
                          {lead.mapsUrl ? (
                            <a href={lead.mapsUrl} target="_blank" rel="noopener noreferrer">
                              Open
                            </a>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </>
  );
}

const STYLES = `
  *, *::before, *::after { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    background: #f8fafc;
    color: #0f172a;
  }
  .app { max-width: 1100px; margin: 0 auto; padding: 32px 16px 64px; }
  .header h1 { margin: 0 0 4px; font-size: 1.75rem; }
  .header p { margin: 0 0 24px; color: #475569; }
  .banner, .alert { padding: 12px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 0.9rem; }
  .banner { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; }
  .alert { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
  code { background: rgba(15, 23, 42, 0.08); padding: 1px 5px; border-radius: 4px; }
  .search { display: grid; grid-template-columns: 1fr 1fr auto; gap: 12px; align-items: end; margin-bottom: 24px; }
  .search label { display: flex; flex-direction: column; gap: 6px; font-size: 0.85rem; font-weight: 600; }
  input[type="text"], input[type="search"], select {
    padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px;
    font: inherit; background: #fff; color: inherit;
  }
  input:focus-visible, select:focus-visible, .btn:focus-visible { outline: 2px solid #2563eb; outline-offset: 1px; }
  .btn {
    padding: 10px 16px; border-radius: 8px; border: 1px solid #cbd5e1;
    background: #fff; font: inherit; font-weight: 600; cursor: pointer; color: inherit;
  }
  .btn.primary { background: #0f172a; border-color: #0f172a; color: #fff; }
  .btn:disabled { opacity: 0.55; cursor: not-allowed; }
  .summary { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
  .summary p { margin: 0; }
  .muted { color: #64748b; }
  .filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 16px; }
  .filters input[type="search"] { flex: 1 1 220px; }
  .check { display: flex; align-items: center; gap: 6px; font-size: 0.9rem; }
  .table-wrap { overflow-x: auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
  th, td { padding: 10px 14px; text-align: left; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  th { background: #f1f5f9; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.04em; color: #475569; white-space: nowrap; }
  tbody tr:last-child td { border-bottom: 0; }
  td.name { font-weight: 600; }
  a { color: #2563eb; }
  .empty { text-align: center; color: #64748b; padding: 32px 0; }
  @media (max-width: 720px) { .search { grid-template-columns: 1fr; } }
`;
