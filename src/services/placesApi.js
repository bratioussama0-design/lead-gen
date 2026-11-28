async function fetchFromGooglePlaces({ query, apiKey }) {
  const endpoint = "https://places.googleapis.com/v1/places:searchText";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": [
        "places.id",
        "places.displayName",
        "places.formattedAddress",
        "places.nationalPhoneNumber",
        "places.internationalPhoneNumber",
        "places.websiteUri",
        "places.rating",
        "places.userRatingCount",
        "places.primaryTypeDisplayName",
        "places.location",
      ].join(","),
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
    id: place.id || `gplace-${index}`,
    name: place.displayName?.text || "",
    category: place.primaryTypeDisplayName?.text || "",
    address: place.formattedAddress || "",
    phone: place.internationalPhoneNumber || place.nationalPhoneNumber || "",
    website: place.websiteUri || "",
    rating: typeof place.rating === "number" ? place.rating : "",
    reviews:
      typeof place.userRatingCount === "number" ? place.userRatingCount : "",
    lat: place.location?.latitude ?? "",
    lng: place.location?.longitude ?? "",
    source: "google_places",
  }));

  return {
    leads,
    mode: "live_google",
    notice: `Fetched ${leads.length} real places from Google Places API.`,
  };
}

async function fetchFromOpenStreetMap({ query }) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&extratags=1&limit=20&q=${encodeURIComponent(
    query
  )}`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`OpenStreetMap search error (${response.status})`);
  }

  const items = await response.json();
  const list = Array.isArray(items) ? items : [];

  const leads = list.map((item, index) => {
    const extra = item.extratags || {};
    const title =
      item.name ||
      (typeof item.display_name === "string"
        ? item.display_name.split(",")[0]
        : "");

    return {
      id: item.place_id ? `osm-${item.place_id}` : `osm-${index}`,
      name: title || "",
      category: item.type || item.class || "",
      address: item.display_name || "",
      phone: extra.phone || extra["contact:phone"] || "",
      website: extra.website || extra["contact:website"] || "",
      rating: "",
      reviews: "",
      lat: item.lat || "",
      lng: item.lon || "",
      source: "openstreetmap",
    };
  });

  return {
    leads,
    mode: "live_osm",
    notice: `Fetched ${leads.length} global results from OpenStreetMap (no Google API key needed).`,
  };
}

export async function fetchBusinessLeads({ niche, location }) {
  const apiKey = process.env.REACT_APP_GOOGLE_PLACES_API_KEY;
  const query = [niche, location]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(" in ");

  if (!query) {
    return {
      leads: [],
      mode: "empty",
      notice: "Enter a niche or location to search.",
    };
  }

  if (apiKey) {
    return fetchFromGooglePlaces({ query, apiKey });
  }

  return fetchFromOpenStreetMap({ query });
}
