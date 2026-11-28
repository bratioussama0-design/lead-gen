# Morocco Places Finder

A React web app to find **any place listed on Google Maps in Morocco**: pharmacies, agencies, clinics, restaurants & cafés, banks, repair services, shops, or any custom search. It works for every Moroccan city (Casablanca, Rabat, Marrakesh, Tangier, Agadir, Fes, Meknes, Oujda, Kenitra, Tetouan, Laayoune, El Jadida, Beni Mellal, Nador, Safi and more), plus an **All Morocco** option and neighborhood selection for the biggest cities.

## Features

- Google Places API (New) **Text Search**, scoped to Morocco (`regionCode: "MA"` + a Morocco bounding box + an address check). Up to 60 results per search.
- City selector grouped by the 12 regions, optional neighborhoods, and quick category chips (Pharmacies, Agencies, Clinics, Restaurants & Cafés, Banks & Services, Custom Search).
- **OPEN / CLOSED** badge computed in real time using Morocco time (`Africa/Casablanca`) from the place's schedule, refreshed every minute.
- **Night duty / open late (7irasa layliya)** detection, based on real data only:
  - open 24 hours (a 24/7 schedule, or 24 hours today),
  - "garde" / "24/24" / "24/7" / Arabic keywords in the place name or category,
  - closing after 22:00 or after midnight tonight, or currently inside an overnight shift.
- **Open now** and **Night duty / open late** filters, text filter, sorting (relevance, open first, rating, reviews, name).
- Each card shows name, category, status badges, address, today's hours, clickable phone, website, rating and a direct **Open in Google Maps** button.
- **Export CSV** of the currently visible results.
- **Demo mode**: when no API key is set, the app shows clearly labeled sample data (placeholder businesses and phone numbers). Nothing in demo mode is a real business.

> Night-duty detection depends on the opening hours Google has for each place. A pharmacy that only works a night shift on a rota may not be flagged if Google doesn't list those hours. Always call to confirm for urgent needs.

## Project structure

```
public/index.html                  Page title, meta tags, root container
src/index.js                       React entry point
src/App.jsx, src/App.css           State, search, filtering, sorting, layout
src/components/SearchBar.jsx       Query, city, neighborhood, chips, toggles
src/components/PlaceCard.jsx       Place card / badges / links
src/data/moroccoCities.js          Cities, regions, neighborhoods, category presets
src/data/demoPlaces.js             Sample data used only in demo mode
src/services/googlePlacesMorocco.js  Places API (New) Text Search + demo fallback
src/utils/openingHours.js          Open/closed + night-duty logic (Africa/Casablanca)
src/utils/csv.js                   CSV export
```

## Run locally

```bash
npm install
cp .env.example .env.local   # then paste your key after the = sign
npm start                    # http://localhost:3000
npm run build                # production build (output in build/)
```

Without a key the app starts in **demo mode**.

## Get and restrict your Google API key

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. **Billing**: link a billing account (required for Places API).
3. **APIs & Services → Library** → search for **Places API (New)** → **Enable**. (This is the newer API; the legacy "Places API" is not the same.)
4. **APIs & Services → Credentials → Create credentials → API key**.
5. Open the key and set **Application restrictions → Websites (HTTP referrers)**. Add:
   - `http://localhost:3000/*`
   - `https://YOUR-PROJECT.vercel.app/*`
   - `https://YOUR-CUSTOM-DOMAIN/*` (if you have one)
   - For Vercel preview deployments, a pattern such as `https://lead-gen-*.vercel.app/*` (adjust to your deployment URLs).
6. Set **API restrictions → Restrict key → Places API (New)** only.
7. **Save**. Changes can take a few minutes to apply.
8. Recommended: under **APIs & Services → Places API (New) → Quotas**, set a daily request cap, and create a **budget alert** in Billing. Text Search requests that return phone numbers, websites, ratings and opening hours are billed at a higher SKU, so check Google's current pricing.

> **Important:** `REACT_APP_*` variables are embedded in the browser bundle, so the key is visible to anyone who opens the site. The referrer + API restrictions above are what protect it. For stronger protection (hiding the key completely), call Google from a small server or Vercel serverless function instead.

## Deploy on Vercel

1. Import the GitHub repository in Vercel. The framework preset is **Create React App** (build command `npm run build`, output directory `build`).
2. **Settings → Environment Variables** → add:
   - **Name:** `REACT_APP_GOOGLE_PLACES_API_KEY`
   - **Value:** your restricted API key
   - **Environments:** Production, Preview and Development
3. **Redeploy.** Create React App inlines environment variables at build time, so a new deployment is required after adding or changing the key.
4. Make sure the final Vercel URL is in the key's allowed referrers (step 5 above).

## Troubleshooting

- **"DEMO MODE" banner on production**: the variable is missing, misspelled, or you haven't redeployed since adding it.
- **403 error**: Places API (New) not enabled, billing not active, or the site's URL is not in the key's referrer list.
- **429 error**: quota exceeded. Raise or wait for the quota to reset.
