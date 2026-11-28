# Lead Gen

Find, clean, and export targeted B2B leads without manual searching or messy spreadsheets.

**Input** a niche (pharmacy, agency, clinic…) and a location (Marrakesh, Casablanca…)
→ **Logic** fetch, normalize, deduplicate, filter
→ **Output** a clean leads table with CSV export.

## Features

- Google Places API (New) integration, with a built-in **mock fallback** when no key is set
- Normalization of names, addresses, phones, and URLs
- Deduplication by ID, phone number, and name + address (missing details are merged)
- Closed businesses removed automatically
- Live filters (text, has phone, has website, min rating) and sorting
- CSV export (Excel-friendly UTF-8, protected against formula injection)

## Getting started

```bash
npm install
cp .env.example .env.local   # optional: leave the key empty to use mock data
npm start
```

Open http://localhost:3000.

## Configuration

| Variable | Description |
| --- | --- |
| `REACT_APP_GOOGLE_PLACES_API_KEY` | Google Places API (New) key. Optional; mock data is used if empty. |

Enable **Places API (New)** and billing in Google Cloud Console to use real data.

## Security

- Never commit `.env` or `.env.local`. They are listed in `.gitignore`; only `.env.example` is tracked.
- Anything prefixed `REACT_APP_` is **bundled into the browser build and visible to users**. Before deploying:
  - Restrict the key to your domain (HTTP referrers) and to *Places API (New)* only.
  - Set a quota and budget alert in Google Cloud.
  - For production, move the call behind a small backend or serverless proxy that holds the key, and point `src/services/placesApi.js` at it.
- Rotate the key immediately if it is ever committed.

## Project structure

```
public/index.html             HTML shell
src/index.js                  React entry point
src/App.jsx                   UI and state
src/services/placesApi.js     Places API calls + mock fallback
src/utils/leadHelpers.js      Normalization, dedupe, filters, sorting, CSV
```

## Scripts

- `npm start`: development server
- `npm run build`: production build in `build/`

## Cost note

Text Search requests that return phone, website, and rating fields are billed at a higher
Places SKU. The service caps each search at 3 pages (60 results) via `MAX_PAGES` in
`placesApi.js`.

## Roadmap

- Backend proxy for the API key
- Saved searches and lead lists
- Email/contact enrichment
