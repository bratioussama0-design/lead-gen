const GLOBAL_TEMPLATES = [
  {
    prefix: "Atlas",
    street: "120 Market St",
    cityDefault: "San Francisco, CA",
    phone: "+1 415-555-0142",
    domain: "atlas-global.example",
    rating: 4.7,
    reviews: 128,
  },
  {
    prefix: "Horizon",
    street: "450 Broadway",
    cityDefault: "New York, NY",
    phone: "+1 212-555-0194",
    domain: "horizon-hub.example",
    rating: 4.5,
    reviews: 214,
  },
  {
    prefix: "Vanguard",
    street: "88 King St",
    cityDefault: "Toronto, ON",
    phone: "+1 416-555-0177",
    domain: "vanguard-co.example",
    rating: 4.6,
    reviews: 89,
  },
  {
    prefix: "Meridian",
    street: "210 George St",
    cityDefault: "Sydney, NSW",
    phone: "+61 2-5550-0163",
    domain: "meridian-group.example",
    rating: 4.4,
    reviews: 175,
  },
  {
    prefix: "Apex",
    street: "14 High Holborn",
    cityDefault: "London",
    phone: "+44 20-7946-0120",
    domain: "apex-studio.example",
    rating: 4.8,
    reviews: 310,
  },
];

function buildGlobalMockLeads(niche, location) {
  const cleanNiche = (niche || "Business").trim();
  const cleanLocation = (location || "Global").trim();
  const slug = `${cleanNiche}-${cleanLocation}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return GLOBAL_TEMPLATES.map((tpl, idx) => ({
    id: `mock-${slug}-${idx + 1}`,
    name: `${cleanNiche} ${tpl.prefix}`,
    category: cleanNiche,
    address: `${tpl.street}, ${cleanLocation}`,
    phone: idx % 3 === 2 ? "" : tpl.phone,
    website: idx % 2 === 0 ? `https://${slug}-${idx + 1}.${tpl.domain}` : "",
    rating: tpl.rating,
    reviews: tpl.reviews,
    source: "mock",
  }));
}

export async function fetchBusinessLeads({ niche, location }) {
  const apiKey = process.env.REACT_APP_GOOGLE_PLACES_API_KEY;
  const query = `${niche || ""} in ${location || ""}`.trim();

  if (!apiKey) {
    return {
      leads: buildGlobalMockLeads(niche, location),
      mode: "mock",
      notice:
        "Demo mode: no API key configured, so global sample data is shown.",
    };
  }

  const endpoint = "https://places.googleapis.com/v1/places:searchText";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.primaryTypeDisplayName",
    },
    body: JSON.stringify({
      textQuery: query,
      maxResultCount: 20,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Google Places API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const places = Array.isArray(data.places) ? data.places : [];

  const leads = places.map((place, index) => ({
    id: place.id || `place-${index}`,
    name: place.displayName?.text || "",
    category: place.primaryTypeDisplayName?.text || niche || "Business",
    address: place.formattedAddress || "",
    phone: place.internationalPhoneNumber || place.nationalPhoneNumber || "",
    website: place.websiteUri || "",
    rating: typeof place.rating === "number" ? place.rating : "",
    reviews:
      typeof place.userRatingCount === "number" ? place.userRatingCount : "",
    source: "google_places",
  }));

  return {
    leads,
    mode: "live",
    notice: `Fetched ${leads.length} global results from Google Places API.`,
  };
}
