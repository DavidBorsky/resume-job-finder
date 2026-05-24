import { getLocationMatch } from "@/lib/locationUtils";
import type { ExperienceLevel, JobListing, JobSearchFilters, JobType, RemoteType, ResumeProfile } from "@/types";

const SKILL_HINTS = [
  "python",
  "c++",
  "javascript",
  "matlab",
  "leadership",
  "management",
  "people management",
  "sales engineering",
  "solutions consulting",
  "pre-sales",
  "presales",
  "fintech",
  "payments",
  "point of sale",
  "pos",
  "ecommerce",
  "mobile payments",
  "enterprise",
  "sdk",
  "customer service",
  "scheduling",
  "microsoft office",
  "communication",
  "data entry",
  "organization",
  "reception",
  "administrative support",
  "medical records",
  "patient scheduling",
  "excel",
  "google workspace",
  "salesforce",
  "crm",
  "outlook",
  "childcare",
  "case management",
  "solidworks",
  "autocad",
  "arduino",
  "raspberry pi",
  "ros",
  "robotics",
  "engineering",
  "mechanical",
  "electrical",
  "software",
  "autonomous",
  "3d printing",
] as const;

const TECHNICAL_TITLE_FAMILIES = [
  {
    test: /robotics|mechatronics/i,
    variants: [
      "Robotics Engineer",
      "Robotics Software Engineer",
      "Automation Engineer",
      "Controls Engineer",
      "Mechatronics Engineer",
      "Robotics Technician",
      "Engineering Intern",
    ],
  },
  {
    test: /software|developer|full[\s-]?stack|frontend|backend|web/i,
    variants: [
      "Software Engineer",
      "Software Engineer Intern",
      "Backend Engineer",
      "Frontend Engineer",
      "Full Stack Engineer",
      "Embedded Software Engineer",
    ],
  },
  {
    test: /embedded|firmware|arduino|raspberry pi|ros/i,
    variants: [
      "Embedded Systems Engineer",
      "Firmware Engineer",
      "Embedded Software Engineer",
      "Controls Engineer",
      "Systems Engineer",
    ],
  },
  {
    test: /mechanical|cad|solidworks|autocad|manufacturing|3d printing/i,
    variants: [
      "Mechanical Engineer",
      "Manufacturing Engineer",
      "Applications Engineer",
      "Test Engineer",
      "Engineering Technician",
    ],
  },
  {
    test: /electrical|controls|automation|industrial/i,
    variants: [
      "Electrical Engineer",
      "Controls Engineer",
      "Automation Engineer",
      "Field Service Engineer",
      "Test Engineer",
    ],
  },
] as const;

function stripHtml(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function splitRequirementSegments(text: string) {
  const normalized = text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<li>/gi, "• ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\r/g, "\n")
    .replace(/\s+\n/g, "\n")
    .replace(/\n\s+/g, "\n");

  return normalized
    .split(/\n|•/)
    .map((segment) => segment.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .filter((segment) => segment.length >= 8);
}

function parseCompNumber(rawValue: string) {
  const normalized = rawValue.trim().toLowerCase();
  if (normalized.endsWith("k")) {
    return Math.round(Number.parseFloat(normalized.slice(0, -1).replace(/,/g, "")) * 1000);
  }

  return Math.round(Number.parseFloat(normalized.replace(/,/g, "")));
}

function hasCompactSuffix(rawValue: string) {
  return /[km]$/i.test(rawValue.trim());
}

function hasSalaryContext(clean: string, index: number, matchLength: number) {
  const contextWindow = clean.slice(Math.max(0, index - 36), Math.min(clean.length, index + matchLength + 36)).toLowerCase();
  return /salary|compensation|pay|range|base|hourly|annual|annually|per hour|per year|wage|stipend|earn|earnings|ote|rate/.test(
    contextWindow,
  );
}

function isPlausibleSalaryRange(input: {
  salaryMin: number;
  salaryMax: number;
  suffix?: string;
  hasCurrencySymbol: boolean;
  rawMin: string;
  rawMax: string;
}) {
  const { salaryMin, salaryMax, suffix = "", hasCurrencySymbol, rawMin, rawMax } = input;

  if (!Number.isFinite(salaryMin) || !Number.isFinite(salaryMax)) return false;
  if (salaryMin <= 0 || salaryMax <= 0) return false;
  if (salaryMin > salaryMax) return false;

  const hourly = /hour|hr/i.test(suffix);
  const yearly = /year|annual/i.test(suffix);
  const compactMin = hasCompactSuffix(rawMin);
  const compactMax = hasCompactSuffix(rawMax);

  if (salaryMin >= 1900 && salaryMin <= 2100 && salaryMax <= 31) return false;
  if (!hourly && !yearly && !hasCurrencySymbol && !compactMin && !compactMax && salaryMin >= 1900 && salaryMin <= 2100) return false;
  if (!hourly && salaryMax < 100 && !compactMin && !compactMax) return false;
  if (!hourly && salaryMin >= 1000 && salaryMax < 1000 && !compactMin && !compactMax) return false;
  if (salaryMax / Math.max(salaryMin, 1) > 20) return false;

  if (hourly) {
    return salaryMin >= 8 && salaryMax <= 1000;
  }

  if (yearly || compactMin || compactMax) {
    return salaryMin >= 1000 && salaryMax <= 10000000;
  }

  if (hasCurrencySymbol) {
    return salaryMin >= 10 && salaryMax <= 10000000;
  }

  return false;
}

function isPlausibleSingleSalary(input: {
  salaryMin: number;
  suffix: string;
  hasCurrencySymbol: boolean;
  rawValue: string;
}) {
  const { salaryMin, suffix, hasCurrencySymbol, rawValue } = input;
  if (!Number.isFinite(salaryMin) || salaryMin <= 0) return false;

  const hourly = /hour|hr/i.test(suffix);
  const yearly = /year|annual/i.test(suffix);
  const compact = hasCompactSuffix(rawValue);

  if (hourly) return salaryMin >= 8 && salaryMin <= 1000;
  if (yearly || compact) return salaryMin >= 1000 && salaryMin <= 10000000;
  if (hasCurrencySymbol) return salaryMin >= 10 && salaryMin <= 10000000;
  return false;
}

export function extractSalaryInfo(value: string) {
  const clean = stripHtml(value);
  const rangePattern =
    /\$?\s*(\d[\d,]*(?:\.\d+)?[km]?)\s*(?:-|–|to)\s*\$?\s*(\d[\d,]*(?:\.\d+)?[km]?)\s*(\/\s?(?:hour|hr|year)|per\s+(?:hour|year)|hourly|annually|annual|yearly|a\s+year|an\s+hour)?/gi;

  for (const match of clean.matchAll(rangePattern)) {
    const rawMin = match[1];
    const rawMax = match[2];
    const suffix = match[3] ? ` ${match[3].replace(/\s+/g, " ").trim()}` : "";
    const hasCurrencySymbol = match[0].includes("$");
    const hasContext = hasSalaryContext(clean, match.index ?? 0, match[0].length);

    if (!hasCurrencySymbol && !suffix && !hasContext) continue;

    const salaryMin = parseCompNumber(rawMin);
    const salaryMax = parseCompNumber(rawMax);

    if (
      !isPlausibleSalaryRange({
        salaryMin,
        salaryMax,
        suffix,
        hasCurrencySymbol,
        rawMin,
        rawMax,
      })
    ) {
      continue;
    }

    return {
      salaryMin,
      salaryMax,
      salaryText: `$${salaryMin.toLocaleString()}-$${salaryMax.toLocaleString()}${suffix}`,
    };
  }

  const singlePattern =
    /\$?\s*(\d[\d,]*(?:\.\d+)?[km]?)\s*(\/\s?(?:hour|hr|year)|per\s+(?:hour|year)|hourly|annually|annual|yearly|a\s+year|an\s+hour)/gi;

  for (const match of clean.matchAll(singlePattern)) {
    const rawValue = match[1];
    const suffix = match[2].replace(/\s+/g, " ").trim();
    const hasCurrencySymbol = match[0].includes("$");
    const hasContext = hasSalaryContext(clean, match.index ?? 0, match[0].length);

    if (!hasCurrencySymbol && !hasContext) continue;

    const salaryMin = parseCompNumber(rawValue);
    if (
      !isPlausibleSingleSalary({
        salaryMin,
        suffix,
        hasCurrencySymbol,
        rawValue,
      })
    ) {
      continue;
    }

    return {
      salaryMin,
      salaryMax: undefined,
      salaryText: `$${salaryMin.toLocaleString()} ${suffix}`,
    };
  }

  return {
    salaryMin: undefined,
    salaryMax: undefined,
    salaryText: undefined,
  };
}

export function summarizeDescription(value: string, maxLength = 180) {
  const clean = stripHtml(value);
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).trim()}...`;
}

export function extractListItems(value: string) {
  const clean = stripHtml(value);
  return clean
    .split(/[.•\n]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 6)
    .slice(0, 6);
}

export function extractSkillHints(text: string) {
  const lowered = text.toLowerCase();
  return SKILL_HINTS.filter((skill) => lowered.includes(skill)).map(titleCase);
}

export function extractRoleRequirementHints(text: string) {
  const clean = stripHtml(text);
  const lowered = clean.toLowerCase();
  const hints = new Set<string>();

  const phraseHints = [
    "Sales Engineering",
    "Solutions Consulting",
    "Pre-Sales",
    "People Management",
    "FinTech",
    "Payments",
    "POS",
    "eCommerce",
    "Mobile Payments",
    "Executive Presence",
    "Enterprise",
    "Leadership",
    "Management",
    "Python SDK",
  ];

  for (const phrase of phraseHints) {
    if (lowered.includes(phrase.toLowerCase())) {
      hints.add(phrase);
    }
  }

  const lineHints = clean
    .split(/\n|•|-/)
    .map((line) => line.trim())
    .filter((line) => /required|preferred|must have|demonstrated|proven ability|background as/i.test(line))
    .flatMap((line) => {
      const matches: string[] = [];
      if (/sales engineering/i.test(line)) matches.push("Sales Engineering");
      if (/solutions consulting/i.test(line)) matches.push("Solutions Consulting");
      if (/pre[-\s]?sales/i.test(line)) matches.push("Pre-Sales");
      if (/fintech/i.test(line)) matches.push("FinTech");
      if (/payments?/i.test(line)) matches.push("Payments");
      if (/\bpos\b|point of sale/i.test(line)) matches.push("POS");
      if (/ecommerce/i.test(line)) matches.push("eCommerce");
      if (/mobile payment/i.test(line)) matches.push("Mobile Payments");
      if (/executive presence/i.test(line)) matches.push("Executive Presence");
      if (/enterprise/i.test(line)) matches.push("Enterprise");
      if (/recruit|develop|retain top technical talent|managing .*teams?/i.test(line)) matches.push("People Management");
      if (/lead/i.test(line)) matches.push("Leadership");
      return matches;
    });

  lineHints.forEach((hint) => hints.add(hint));
  return [...hints];
}

export function extractEducationRequirements(text: string) {
  const requirementLines = splitRequirementSegments(text)
    .filter((line) => /bachelor|master|degree|phd|diploma|equivalent/i.test(line));

  const normalized = requirementLines
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length <= 180)
    .slice(0, 3);

  return [...new Set(normalized)];
}

export function extractCertificationRequirements(text: string) {
  return [
    ...new Set(
      splitRequirementSegments(text)
        .filter((line) => /certification|certificate|licensed|license|cpa|pmp|security\+|aws certified|scrum/i.test(line))
        .map((line) => line.replace(/\s+/g, " ").trim())
        .filter((line) => line.length <= 180)
        .slice(0, 4),
    ),
  ];
}

export function extractPreferredRequirementSummaries(text: string) {
  return [
    ...new Set(
      splitRequirementSegments(text)
        .filter((line) => !/\b\d+\+?\s*(?:-|to|–)?\s*\d*\s*years?\b.*\bexperience\b/i.test(line))
        .filter((line) => !/required|must have|needs?|looking for|demonstrated|proven ability|background as/i.test(line))
        .filter((line) => /preferred|nice to have|bonus|ideal|strongly preferred|advantage/i.test(line))
        .map((line) => line.replace(/\s+/g, " ").trim())
        .filter((line) => line.length <= 180)
        .slice(0, 4),
    ),
  ];
}

export function extractRequiredRequirementSummaries(text: string) {
  return [
    ...new Set(
      splitRequirementSegments(text)
        .filter((line) =>
          /required|must have|needs?|looking for|demonstrated|proven ability|background as|\b\d+\+?\s*(?:-|to|–)?\s*\d*\s*years?\b.*\bexperience\b/i.test(
            line,
          ),
        )
        .map((line) => line.replace(/\s+/g, " ").trim())
        .filter((line) => line.length <= 180)
        .slice(0, 6),
    ),
  ];
}

export function inferRemoteType(text: string): RemoteType {
  const lowered = text.toLowerCase();
  if (lowered.includes("hybrid")) return "hybrid";
  if (lowered.includes("remote")) return "remote";
  if (lowered.includes("on-site") || lowered.includes("onsite") || lowered.includes("in office")) return "onsite";
  return "unknown";
}

export function inferJobType(text: string): JobType {
  const lowered = text.toLowerCase();
  if (lowered.includes("part-time") || lowered.includes("part time")) return "part-time";
  if (lowered.includes("contract") || lowered.includes("temporary")) return "contract";
  if (lowered.includes("full-time") || lowered.includes("full time")) return "full-time";
  return "unknown";
}

export function inferExperienceLevel(text: string): ExperienceLevel {
  const lowered = text.toLowerCase();
  if (lowered.includes("senior") || lowered.includes("5+ years") || lowered.includes("7+ years")) return "senior";
  if (lowered.includes("mid") || lowered.includes("3+ years")) return "mid";
  if (lowered.includes("entry") || lowered.includes("1+ years") || lowered.includes("0-2 years")) return "entry";
  return "open";
}

export function extractExperienceRequirement(text: string) {
  const clean = stripHtml(text);
  const patterns = [
    /\b(?:minimum of|at least|requires?|required|must have|need|needs|looking for)\s+(\d+)\+?\s*(?:-|to|–)?\s*(\d+)?\s+years?\b/gi,
    /\b(\d+)\+?\s*(?:-|to|–)?\s*(\d+)?\s+years?\s+(?:of\s+)?(?:experience|work experience|industry experience|relevant experience)\b/gi,
  ];

  for (const pattern of patterns) {
    for (const match of clean.matchAll(pattern)) {
      const min = Number.parseInt(match[1], 10);
      const max = match[2] ? Number.parseInt(match[2], 10) : undefined;

      if (!Number.isFinite(min) || min < 0 || min > 50) continue;
      if (typeof max === "number" && (max < min || max > 60)) continue;

      const summary = match[0].replace(/\s+/g, " ").trim();

      return {
        yearsExperienceRequiredMin: min,
        yearsExperienceRequiredMax: max,
        experienceRequirementSummary: summary,
      };
    }
  }

  return {
    yearsExperienceRequiredMin: undefined,
    yearsExperienceRequiredMax: undefined,
    experienceRequirementSummary: undefined,
  };
}

export function titleCase(value: string) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function expandTechnicalTitleFamilies(seedTitles: string[]) {
  const variants = new Set<string>();

  for (const title of seedTitles) {
    const trimmed = title.trim();
    if (!trimmed) continue;

    variants.add(trimmed);
    for (const family of TECHNICAL_TITLE_FAMILIES) {
      if (family.test.test(trimmed)) {
        family.variants.forEach((variant) => variants.add(variant));
      }
    }
  }

  return [...variants];
}

function technicalTitleSeedTerms(profile: ResumeProfile) {
  return [
    ...profile.pastJobTitles,
    ...profile.skills,
    ...profile.tools,
    ...profile.possibleJobCategories,
    ...profile.keywords,
  ];
}

export function buildSearchKeywords(profile: ResumeProfile, filters: JobSearchFilters) {
  const desiredTitles = filters.desiredTitles.slice(0, 3);
  const legacyAdministrativeDefaults = ["administrative assistant", "customer service representative"];
  const technicalProfile =
    profile.possibleJobCategories.some((category) => ["Engineering", "Robotics", "Software"].includes(category)) ||
    profile.skills.some((skill) => ["Python", "C++", "JavaScript", "MATLAB", "Robotics", "Engineering"].includes(skill));
  const technicalTitlePattern =
    /engineer|engineering|robotics|automation|software|developer|mechanical|electrical|firmware|controls|embedded|cad|manufacturing|mechatronics/i;
  const shouldIgnoreDesiredTitles =
    technicalProfile && desiredTitles.length > 0 && desiredTitles.every((title) => legacyAdministrativeDefaults.includes(title.toLowerCase()));
  const effectiveDesiredTitles = shouldIgnoreDesiredTitles ? [] : desiredTitles;
  const resumeTitles = technicalProfile
    ? profile.pastJobTitles.filter((title) => technicalTitlePattern.test(title)).slice(0, 2)
    : profile.pastJobTitles.slice(0, 2);
  if (effectiveDesiredTitles.length > 0) {
    return [...new Set([...effectiveDesiredTitles, ...resumeTitles])].slice(0, 4).join(" ");
  }

  if (technicalProfile) {
    const technicalTitles = expandTechnicalTitleFamilies([
      ...technicalTitleSeedTerms(profile),
      "Robotics Engineer",
      "Engineering Intern",
      "Software Engineer Intern",
      "Mechanical Engineer",
      "Embedded Systems Engineer",
      "Controls Engineer",
      "Automation Engineer",
    ]);
    return [...new Set([...technicalTitles, ...resumeTitles])].slice(0, 5).join(" ");
  }

  const categories = profile.possibleJobCategories.slice(0, 2);
  const skills = profile.skills.slice(0, 2);
  const terms = [...resumeTitles, ...categories, ...skills].filter(Boolean);
  return [...new Set(terms)].slice(0, 5).join(" ");
}

export function buildSearchKeywordVariants(profile: ResumeProfile, filters: JobSearchFilters) {
  const desiredTitles = filters.desiredTitles.map((title) => title.trim()).filter(Boolean);
  const technicalProfile =
    profile.possibleJobCategories.some((category) => ["Engineering", "Robotics", "Software"].includes(category)) ||
    profile.skills.some((skill) => ["Python", "C++", "JavaScript", "MATLAB", "Robotics", "Engineering"].includes(skill));
  const technicalTitlePattern =
    /engineer|engineering|robotics|automation|software|developer|mechanical|electrical|firmware|controls|embedded|cad|manufacturing|mechatronics/i;

  const prioritizedTitles = technicalProfile
    ? desiredTitles.filter((title) => technicalTitlePattern.test(title))
    : desiredTitles;
  const fallbackTitles = technicalProfile
    ? profile.pastJobTitles.filter((title) => technicalTitlePattern.test(title))
    : profile.pastJobTitles;
  const broadTitles = technicalProfile
    ? expandTechnicalTitleFamilies([
        ...technicalTitleSeedTerms(profile),
        "Robotics Engineer",
        "Engineering Intern",
        "Software Engineer",
        "Software Engineer Intern",
        "Mechanical Engineer",
        "Electrical Engineer",
        "Automation Engineer",
        "Controls Engineer",
        "Embedded Systems Engineer",
        "Firmware Engineer",
        "Test Engineer",
        "Systems Engineer",
        "Engineering Technician",
      ])
    : profile.possibleJobCategories.slice(0, 3);

  const variants = [
    ...prioritizedTitles,
    ...fallbackTitles,
    ...broadTitles,
    buildSearchKeywords(profile, filters),
  ]
    .map((value) => value.trim())
    .filter((value) => value.length >= 3);

  return [...new Set(variants)].slice(0, technicalProfile ? 6 : 5);
}

export function extractLocationCandidates(value: string) {
  const clean = value.replace(/\s+/g, " ").trim();
  if (!clean) return [];

  const candidates = clean
    .split(/\s*[;|/]\s*|\s+\|\s+/)
    .map((candidate) => candidate.replace(/\(hq\)/gi, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  return [...new Set(candidates)];
}

export function pickBestLocationCandidate(candidates: string[], requestedLocation: string, radius: number) {
  if (candidates.length === 0) return "Location not listed";

  const ranked = candidates
    .map((candidate) => ({
      candidate,
      match: getLocationMatch(requestedLocation, candidate, radius),
    }))
    .sort((a, b) => {
      if (a.match.isMatch !== b.match.isMatch) {
        return Number(b.match.isMatch) - Number(a.match.isMatch);
      }

      return b.match.relevanceScore - a.match.relevanceScore;
    });

  return ranked[0]?.candidate ?? candidates[0];
}

export function getRadiusSearchBreadth(radius: number) {
  if (radius >= 100) {
    return {
      pages: 3,
      resultsPerPage: 40,
      keywordVariants: 4,
    };
  }

  if (radius >= 50) {
    return {
      pages: 2,
      resultsPerPage: 30,
      keywordVariants: 3,
    };
  }

  return {
    pages: 1,
    resultsPerPage: 20,
    keywordVariants: 2,
  };
}

export function matchesRequestedJobType(jobType: JobType, filters: JobSearchFilters) {
  const normalized = jobType === "unknown" || jobType === "temporary" ? "full-time" : jobType;
  return filters.jobTypes.length === 0 || filters.jobTypes.includes(normalized);
}

export function matchesRequestedRemoteType(remoteType: RemoteType, filters: JobSearchFilters) {
  const normalized = remoteType === "unknown" ? "onsite" : remoteType;
  return filters.remotePreference.length === 0 || filters.remotePreference.includes(normalized);
}

export function finalizeJobListing(job: JobListing, filters: JobSearchFilters) {
  if (!matchesRequestedJobType(job.jobType, filters)) return null;
  if (!matchesRequestedRemoteType(job.remoteType, filters)) return null;
  if (
    filters.minimumPay &&
    typeof job.salaryMin === "number" &&
    Number(job.salaryMin) < Number(filters.minimumPay) &&
    !job.salaryText
  ) {
    return null;
  }
  return job;
}
