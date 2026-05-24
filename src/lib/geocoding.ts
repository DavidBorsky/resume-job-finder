type GeocodeResult = {
  lat: number;
  lon: number;
  countryCode?: string;
  country?: string;
  state?: string;
  city?: string;
};

type NominatimResult = {
  lat?: string;
  lon?: string;
  address?: {
    country_code?: string;
    country?: string;
    state?: string;
    city?: string;
    town?: string;
    village?: string;
    county?: string;
  };
};

const geocodeCache = new Map<string, GeocodeResult | null>();
let lastGeocodeRequestAt = 0;
const GEOCODE_FETCH_TIMEOUT_MS = 3500;
const BASE_MAX_NEW_GEOCODES_PER_SEARCH = 36;
const US_STATE_ABBREVIATIONS: Record<string, string> = {
  pennsylvania: "pa",
  "new jersey": "nj",
  "new york": "ny",
  delaware: "de",
  maryland: "md",
  california: "ca",
  texas: "tx",
  florida: "fl",
};
const KNOWN_LOCATION_GEOCODES: Array<{ aliases: string[]; geocode: GeocodeResult }> = [
  {
    aliases: ["philadelphia / south jersey", "philadelphia south jersey"],
    geocode: {
      lat: 39.9526,
      lon: -75.1652,
      countryCode: "us",
      country: "United States",
      state: "Pennsylvania",
      city: "Philadelphia",
    },
  },
  {
    aliases: ["philadelphia, pa", "philadelphia", "philly"],
    geocode: {
      lat: 39.9526,
      lon: -75.1652,
      countryCode: "us",
      country: "United States",
      state: "Pennsylvania",
      city: "Philadelphia",
    },
  },
  {
    aliases: ["cherry hill, nj", "cherry hill"],
    geocode: {
      lat: 39.9348,
      lon: -75.0307,
      countryCode: "us",
      country: "United States",
      state: "New Jersey",
      city: "Cherry Hill",
    },
  },
  {
    aliases: ["camden, nj", "camden"],
    geocode: {
      lat: 39.9259,
      lon: -75.1196,
      countryCode: "us",
      country: "United States",
      state: "New Jersey",
      city: "Camden",
    },
  },
];

function normalizeLocation(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hasExplicitRemoteLocation(location: string) {
  const normalized = normalizeLocation(location);
  return normalized === "remote" || normalized === "remote, usa" || normalized === "remote, us";
}

function countryAliases(countryCode?: string, country?: string) {
  const aliases = new Set<string>();
  if (country) aliases.add(normalizeLocation(country));
  if (countryCode) aliases.add(normalizeLocation(countryCode));

  if (countryCode === "us") {
    aliases.add("united states");
    aliases.add("united states of america");
    aliases.add("usa");
    aliases.add("us");
  }

  if (countryCode === "gb") {
    aliases.add("united kingdom");
    aliases.add("uk");
    aliases.add("great britain");
  }

  return aliases;
}

function stateAliases(state?: string) {
  const aliases = new Set<string>();
  if (!state) return aliases;
  const normalized = normalizeLocation(state);
  aliases.add(normalized);
  const abbreviation = US_STATE_ABBREVIATIONS[normalized];
  if (abbreviation) aliases.add(abbreviation);
  return aliases;
}

function buildRequestedMarkers(requestedLocation: string, requestedGeocode: GeocodeResult) {
  const normalizedRequestedLocation = normalizeLocation(requestedLocation);
  const markers = new Set<string>();

  if (requestedGeocode.city) markers.add(normalizeLocation(requestedGeocode.city));
  for (const alias of stateAliases(requestedGeocode.state)) markers.add(alias);
  for (const alias of countryAliases(requestedGeocode.countryCode, requestedGeocode.country)) markers.add(alias);

  if (normalizedRequestedLocation.includes("philadelphia") || normalizedRequestedLocation.includes("south jersey")) {
    [
      "philadelphia",
      "philly",
      "pa",
      "pennsylvania",
      "new jersey",
      "nj",
      "south jersey",
      "cherry hill",
      "camden",
      "voorhees",
      "marlton",
      "mount laurel",
      "moorestown",
      "haddonfield",
      "collingswood",
      "deptford",
      "glassboro",
      "camden county",
      "gloucester county",
      "burlington county",
    ].forEach((marker) => markers.add(marker));
  }

  return [...markers].filter((marker) => marker.length >= 2);
}

function shouldAttemptGeocode(location: string, requestedMarkers: string[], radius: number) {
  const normalized = normalizeLocation(location);
  if (!normalized || normalized === "location not listed") return false;
  if (requestedMarkers.some((marker) => normalized.includes(marker))) return true;

  if (radius >= 40) {
    return /,\s*[a-z]{2,}(?:\s*,\s*[a-z ]+)?$/i.test(location) || /\bcounty\b/i.test(location);
  }

  return false;
}

function geocodePriority(location: string, requestedMarkers: string[]) {
  const normalized = normalizeLocation(location);
  if (!normalized) return -1;
  if (KNOWN_LOCATION_GEOCODES.some((entry) => entry.aliases.includes(normalized))) return 100;

  let score = 0;
  for (const marker of requestedMarkers) {
    if (normalized.includes(marker)) score += marker.length >= 8 ? 12 : 6;
  }

  if (/\bcounty\b/i.test(location)) score += 4;
  if (/,\s*[a-z]{2,}(?:\s*,\s*[a-z ]+)?$/i.test(location)) score += 5;
  return score;
}

function locationMatchesCountry(jobGeocode: GeocodeResult, requestedGeocode: GeocodeResult) {
  if (!requestedGeocode.countryCode || !jobGeocode.countryCode) return true;
  return normalizeLocation(jobGeocode.countryCode) === normalizeLocation(requestedGeocode.countryCode);
}

function locationExplicitlyNamesAnotherCountry(location: string, requestedGeocode: GeocodeResult) {
  const normalized = normalizeLocation(location);
  if (!normalized) return false;

  const forbiddenCountryMarkers = [
    "canada",
    "united kingdom",
    "uk",
    "ireland",
    "germany",
    "france",
    "spain",
    "italy",
    "india",
    "australia",
    "new zealand",
    "singapore",
    "japan",
    "philippines",
    "mexico",
    "brazil",
    "romania",
    "poland",
    "netherlands",
  ];

  const allowedAliases = countryAliases(requestedGeocode.countryCode, requestedGeocode.country);
  return forbiddenCountryMarkers.some((marker) => normalized.includes(marker) && !allowedAliases.has(marker));
}

export function distanceMilesBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const earthRadiusMiles = 3958.8;
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const haversine = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadiusMiles * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export async function geocodeLocation(query: string) {
  const normalizedQuery = normalizeLocation(query);
  if (!normalizedQuery || hasExplicitRemoteLocation(normalizedQuery)) {
    return null;
  }

  const knownLocation = KNOWN_LOCATION_GEOCODES.find((entry) => entry.aliases.includes(normalizedQuery));
  if (knownLocation) {
    return knownLocation.geocode;
  }

  if (geocodeCache.has(normalizedQuery)) {
    return geocodeCache.get(normalizedQuery) ?? null;
  }

  const now = Date.now();
  const msSinceLastRequest = now - lastGeocodeRequestAt;
  if (msSinceLastRequest < 1100) {
    await sleep(1100 - msSinceLastRequest);
  }

  lastGeocodeRequestAt = Date.now();

  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    addressdetails: "1",
    limit: "1",
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEOCODE_FETCH_TIMEOUT_MS);
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    headers: {
      "User-Agent": process.env.NOMINATIM_USER_AGENT || "ResumeJobFinder/1.0 (resume-job-finder@example.com)",
      Accept: "application/json",
      "Accept-Language": "en-US,en;q=0.9",
    },
    signal: controller.signal,
    next: { revalidate: 60 * 60 * 24 * 30 },
  }).catch(() => null);
  clearTimeout(timeoutId);

  if (!response?.ok) {
    geocodeCache.set(normalizedQuery, null);
    return null;
  }

  const payload = (await response.json()) as NominatimResult[];
  const match = payload[0];
  if (!match?.lat || !match.lon) {
    geocodeCache.set(normalizedQuery, null);
    return null;
  }

  const geocode = {
    lat: Number.parseFloat(match.lat),
    lon: Number.parseFloat(match.lon),
    countryCode: match.address?.country_code,
    country: match.address?.country,
    state: match.address?.state,
    city: match.address?.city || match.address?.town || match.address?.village || match.address?.county,
  } satisfies GeocodeResult;

  geocodeCache.set(normalizedQuery, geocode);
  return geocode;
}

export async function filterJobsByExactRadius<T extends { location: string; remoteType?: "remote" | "hybrid" | "onsite" | "unknown" }>(input: {
  requestedLocation: string;
  radius: number;
  remotePreferences: Array<"remote" | "hybrid" | "onsite">;
  jobs: T[];
}) {
  const requestedGeocode = await geocodeLocation(input.requestedLocation);
  if (!requestedGeocode) {
    return input.jobs.filter(
      (job) => job.remoteType === "remote" && input.remotePreferences.includes("remote") && hasExplicitRemoteLocation(job.location),
    );
  }

  const requestedMarkers = buildRequestedMarkers(input.requestedLocation, requestedGeocode);
  const uniqueLocations = [...new Set(input.jobs.map((job) => job.location).filter(Boolean))].sort(
    (a, b) => geocodePriority(b, requestedMarkers) - geocodePriority(a, requestedMarkers),
  );
  const jobGeocodes = new Map<string, GeocodeResult | null>();
  let newGeocodesUsed = 0;
  const maxNewGeocodes =
    input.radius >= 100 ? BASE_MAX_NEW_GEOCODES_PER_SEARCH * 3 : input.radius >= 50 ? BASE_MAX_NEW_GEOCODES_PER_SEARCH * 2 : BASE_MAX_NEW_GEOCODES_PER_SEARCH;

  for (const location of uniqueLocations) {
    if (hasExplicitRemoteLocation(location)) {
      jobGeocodes.set(location, null);
      continue;
    }

    if (locationExplicitlyNamesAnotherCountry(location, requestedGeocode)) {
      jobGeocodes.set(location, null);
      continue;
    }

    if (!shouldAttemptGeocode(location, requestedMarkers, input.radius)) {
      jobGeocodes.set(location, null);
      continue;
    }

    const normalizedLocation = normalizeLocation(location);
    if (!geocodeCache.has(normalizedLocation) && newGeocodesUsed >= maxNewGeocodes) {
      jobGeocodes.set(location, null);
      continue;
    }

    if (!geocodeCache.has(normalizedLocation)) {
      newGeocodesUsed += 1;
    }

    const geocode = await geocodeLocation(location);
    jobGeocodes.set(location, geocode);
  }

  return input.jobs.filter((job) => {
    if (job.remoteType === "remote") {
      return input.remotePreferences.includes("remote") && hasExplicitRemoteLocation(job.location);
    }

    const geocode = jobGeocodes.get(job.location);
    if (!geocode) {
      return false;
    }

    if (!locationMatchesCountry(geocode, requestedGeocode)) {
      return false;
    }

    const milesAway = distanceMilesBetween(requestedGeocode, geocode);
    return milesAway <= input.radius;
  });
}
