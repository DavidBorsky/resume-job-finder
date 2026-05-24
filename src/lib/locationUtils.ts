const LOCATION_POINTS = [
  { label: "Philadelphia, PA", lat: 39.9526, lng: -75.1652, aliases: ["philadelphia", "philly", "philadelphia pa"] },
  { label: "Cherry Hill, NJ", lat: 39.9348, lng: -75.0307, aliases: ["cherry hill"] },
  { label: "Camden, NJ", lat: 39.9259, lng: -75.1196, aliases: ["camden"] },
  { label: "Voorhees, NJ", lat: 39.8515, lng: -74.9618, aliases: ["voorhees"] },
  { label: "Marlton, NJ", lat: 39.8912, lng: -74.9218, aliases: ["marlton", "evesham"] },
  { label: "Mount Laurel, NJ", lat: 39.934, lng: -74.891, aliases: ["mount laurel"] },
  { label: "Moorestown, NJ", lat: 39.9637, lng: -74.949, aliases: ["moorestown"] },
  { label: "Haddonfield, NJ", lat: 39.8918, lng: -75.0377, aliases: ["haddonfield"] },
  { label: "Collingswood, NJ", lat: 39.9182, lng: -75.0713, aliases: ["collingswood"] },
  { label: "Deptford, NJ", lat: 39.8298, lng: -75.1324, aliases: ["deptford"] },
  { label: "Glassboro, NJ", lat: 39.7029, lng: -75.1118, aliases: ["glassboro"] },
  { label: "Burlington County, NJ", lat: 40.0668, lng: -74.7148, aliases: ["burlington county"] },
  { label: "Camden County, NJ", lat: 39.8034, lng: -74.963, aliases: ["camden county"] },
  { label: "Gloucester County, NJ", lat: 39.7091, lng: -75.1179, aliases: ["gloucester county"] },
  { label: "South Jersey", lat: 39.9, lng: -74.95, aliases: ["south jersey"] },
] as const;

const STATE_ALIASES: Record<string, string> = {
  alabama: "al",
  alaska: "ak",
  arizona: "az",
  arkansas: "ar",
  california: "ca",
  colorado: "co",
  connecticut: "ct",
  delaware: "de",
  florida: "fl",
  georgia: "ga",
  hawaii: "hi",
  idaho: "id",
  illinois: "il",
  indiana: "in",
  iowa: "ia",
  kansas: "ks",
  kentucky: "ky",
  louisiana: "la",
  maine: "me",
  maryland: "md",
  massachusetts: "ma",
  michigan: "mi",
  minnesota: "mn",
  mississippi: "ms",
  missouri: "mo",
  montana: "mt",
  nebraska: "ne",
  nevada: "nv",
  "new hampshire": "nh",
  "new jersey": "nj",
  "new mexico": "nm",
  "new york": "ny",
  "north carolina": "nc",
  "north dakota": "nd",
  ohio: "oh",
  oklahoma: "ok",
  oregon: "or",
  pennsylvania: "pa",
  "rhode island": "ri",
  "south carolina": "sc",
  "south dakota": "sd",
  tennessee: "tn",
  texas: "tx",
  utah: "ut",
  vermont: "vt",
  virginia: "va",
  washington: "wa",
  "west virginia": "wv",
  wisconsin: "wi",
  wyoming: "wy",
  "district of columbia": "dc",
};

const REGION_STATE_GROUPS: Array<{
  aliases: string[];
  nearbyStatesByRadius: Array<{ minRadius: number; states: string[] }>;
}> = [
  {
    aliases: ["philadelphia", "philly", "south jersey", "philadelphia south jersey"],
    nearbyStatesByRadius: [
      { minRadius: 15, states: ["pa", "nj"] },
      { minRadius: 35, states: ["pa", "nj", "de"] },
      { minRadius: 75, states: ["pa", "nj", "de", "md", "ny"] },
      { minRadius: 120, states: ["pa", "nj", "de", "md", "ny", "ct"] },
    ],
  },
  {
    aliases: ["new york", "nyc", "new york city"],
    nearbyStatesByRadius: [
      { minRadius: 20, states: ["ny", "nj", "ct"] },
      { minRadius: 60, states: ["ny", "nj", "ct", "pa"] },
      { minRadius: 120, states: ["ny", "nj", "ct", "pa", "ma", "ri", "de"] },
    ],
  },
  {
    aliases: ["washington dc", "dc", "district of columbia", "baltimore"],
    nearbyStatesByRadius: [
      { minRadius: 20, states: ["dc", "md", "va"] },
      { minRadius: 60, states: ["dc", "md", "va", "de", "pa"] },
      { minRadius: 120, states: ["dc", "md", "va", "de", "pa", "nj"] },
    ],
  },
] as const;

type ParsedLocation = {
  city?: string;
  county?: string;
  state?: string;
};

function normalizeLocation(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function normalizeState(value: string) {
  const normalized = normalizeLocation(value);
  if (normalized.length === 2) return normalized;
  return STATE_ALIASES[normalized] ?? normalized;
}

function findLocationPoint(value: string) {
  const normalized = normalizeLocation(value);
  return LOCATION_POINTS.find((location) => location.aliases.some((alias) => normalized.includes(alias)));
}

function parseStructuredLocation(value: string): ParsedLocation | null {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (!normalized) return null;

  const slashSegments = normalized
    .split(/\s*\/\s*/)
    .map((segment) => segment.trim())
    .filter(Boolean);
  if (slashSegments.length > 1) {
    for (const segment of slashSegments) {
      const parsed = parseStructuredLocation(segment);
      if (parsed) return parsed;
    }
  }

  const withoutCountry = normalized.replace(/,\s*(united states|usa|us)$/i, "").trim();
  const countyMatch = withoutCountry.match(/^(.+?)\s+County,\s*([A-Za-z. ]{2,})$/i);
  if (countyMatch) {
    return {
      county: normalizeLocation(`${countyMatch[1]} county`),
      state: normalizeState(countyMatch[2]),
    };
  }

  const cityStateMatch = withoutCountry.match(/^(.+?),\s*([A-Za-z. ]{2,})$/i);
  if (cityStateMatch) {
    return {
      city: normalizeLocation(cityStateMatch[1]),
      state: normalizeState(cityStateMatch[2]),
    };
  }

  return null;
}

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

function distanceMiles(
  a: {
    lat: number;
    lng: number;
  },
  b: {
    lat: number;
    lng: number;
  },
) {
  const earthRadiusMiles = 3958.8;
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const haversine = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusMiles * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function isRegionalPhiladelphiaSearch(value: string) {
  const normalized = normalizeLocation(value);
  return normalized.includes("philadelphia") || normalized.includes("south jersey");
}

function getRegionalStateAllowance(requestedLocation: string, radius: number) {
  const normalized = normalizeLocation(requestedLocation);

  for (const group of REGION_STATE_GROUPS) {
    if (!group.aliases.some((alias) => normalized.includes(alias))) continue;

    const allowedStates = new Set<string>();
    for (const entry of group.nearbyStatesByRadius) {
      if (radius >= entry.minRadius) {
        entry.states.forEach((state) => allowedStates.add(state));
      }
    }

    return allowedStates;
  }

  return null;
}

function getStructuredMatch(requestedLocation: string, jobLocation: string, radius: number) {
  const requested = parseStructuredLocation(requestedLocation);
  const job = parseStructuredLocation(jobLocation);
  const regionalStateAllowance = getRegionalStateAllowance(requestedLocation, radius);

  if ((!requested && !regionalStateAllowance) || !job || !job.state) {
    return null;
  }

  if (requested?.state && requested.state !== job.state && !regionalStateAllowance?.has(job.state)) {
    return {
      isMatch: false,
      relevanceScore: 0,
      milesAway: undefined,
    };
  }

  if (requested?.city && job.city && requested.city === job.city) {
    return {
      isMatch: true,
      relevanceScore: 10,
      milesAway: 0,
    };
  }

  if (requested?.county && job.county && requested.county === job.county) {
    return {
      isMatch: true,
      relevanceScore: 8,
      milesAway: undefined,
    };
  }

  if (radius >= 100 && regionalStateAllowance?.has(job.state)) {
    return {
      isMatch: true,
      relevanceScore: 3,
      milesAway: undefined,
    };
  }

  if (radius >= 75 && requested?.city && job.city) {
    return {
      isMatch: true,
      relevanceScore: 3,
      milesAway: undefined,
    };
  }

  return {
    isMatch: false,
    relevanceScore: 0,
    milesAway: undefined,
  };
}

export function isLocationAllowedForFilters(
  requestedLocation: string,
  jobLocation: string,
  radius: number,
  remoteType?: "remote" | "hybrid" | "onsite" | "unknown",
  remotePreferences: Array<"remote" | "hybrid" | "onsite"> = [],
) {
  if (remoteType === "remote") {
    return remotePreferences.includes("remote") && normalizeLocation(jobLocation) === "remote";
  }

  const match = getLocationMatch(requestedLocation, jobLocation, radius);
  return match.isMatch;
}

export function getLocationMatch(requestedLocation: string, jobLocation: string, radius: number) {
  const requestedPoint = findLocationPoint(requestedLocation);
  const jobPoint = findLocationPoint(jobLocation);
  const regionalSearch = isRegionalPhiladelphiaSearch(requestedLocation);
  const effectiveRadius = radius;

  if (requestedPoint && jobPoint) {
    const milesAway = distanceMiles(requestedPoint, jobPoint);
    const isMatch = milesAway <= effectiveRadius;
    const relevanceScore = isMatch ? Math.max(1, Math.round(18 - milesAway / 2.5)) : 0;

    return {
      isMatch,
      relevanceScore,
      milesAway: Math.round(milesAway),
    };
  }

  const structuredMatch = getStructuredMatch(requestedLocation, jobLocation, radius);
  if (structuredMatch) {
    return structuredMatch;
  }

  const requestedNormalized = normalizeLocation(requestedLocation);
  const jobNormalized = normalizeLocation(jobLocation);

  if (requestedPoint && !jobPoint) {
    const structuredMatch = getStructuredMatch(requestedLocation, jobLocation, radius);
    if (structuredMatch) {
      return structuredMatch;
    }

    const directCityMatch = requestedNormalized === jobNormalized;

    return {
      isMatch: directCityMatch,
      relevanceScore: directCityMatch ? 8 : 0,
      milesAway: undefined,
    };
  }

  if (regionalSearch) {
    return {
      isMatch: false,
      relevanceScore: 0,
      milesAway: undefined,
    };
  }

  const containsMatch = requestedNormalized === jobNormalized;

  return {
    isMatch: containsMatch,
    relevanceScore: containsMatch ? 6 : 0,
    milesAway: undefined,
  };
}
