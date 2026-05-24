import { getLocationMatch } from "@/lib/locationUtils";
import type { JobProvider } from "@/lib/jobProviders/types";
import {
  extractCertificationRequirements,
  extractEducationRequirements,
  extractExperienceRequirement,
  extractListItems,
  extractPreferredRequirementSummaries,
  extractRequiredRequirementSummaries,
  extractRoleRequirementHints,
  extractSkillHints,
  extractSalaryInfo,
  inferExperienceLevel,
  inferJobType,
  inferRemoteType,
  summarizeDescription,
} from "@/lib/jobProviders/utils";
import type { JobListing, ResumeProfile } from "@/types";

type CachedWorkableJob = {
  title: string;
  company: string;
  location: string;
  remote: boolean;
  sourceUrl: string;
  description: string;
  jobType: string;
  category: string;
  experience: string;
  datePosted?: string;
};

const WORKABLE_XML_FEED_URL = "https://www.workable.com/boards/workable.xml";
const WORKABLE_CACHE_TTL_MS = 1000 * 60 * 60;
const WORKABLE_RESULT_LIMIT = 320;

let workableCache:
  | {
      cachedAt: number;
      jobs: CachedWorkableJob[];
    }
  | undefined;

function extractXmlTag(block: string, tagName: string) {
  const match = block.match(new RegExp(`<${tagName}>([\\s\\S]*?)<\\/${tagName}>`, "i"));
  if (!match) return "";

  return match[1]
    .replace(/^<!\[CDATA\[/, "")
    .replace(/\]\]>$/, "")
    .trim();
}

function decodeXmlEntities(value: string) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function buildLocation(city: string, state: string, country: string) {
  const parts = [city, state, country].map((part) => part.trim()).filter(Boolean);
  return parts.join(", ");
}

function collectSearchTerms(profile: ResumeProfile, desiredTitles: string[]) {
  const rawTerms = [
    ...desiredTitles,
    ...profile.pastJobTitles,
    ...profile.possibleJobCategories,
    ...profile.industries,
    ...profile.skills,
    ...profile.keywords,
    ...profile.tools,
  ];

  return [...new Set(rawTerms.map((term) => term.trim().toLowerCase()).filter((term) => term.length >= 4))].slice(0, 24);
}

function scoreWorkableJob(job: CachedWorkableJob, profile: ResumeProfile, desiredTitles: string[], requestedLocation: string, radius: number) {
  const terms = collectSearchTerms(profile, desiredTitles);
  const searchableText = `${job.title} ${job.category} ${job.experience} ${job.description}`.toLowerCase();
  const locationMatch = getLocationMatch(requestedLocation, job.location, radius);

  let score = 0;
  for (const term of terms) {
    if (searchableText.includes(term)) {
      score += job.title.toLowerCase().includes(term) ? 8 : 3;
    }
  }

  if (locationMatch.isMatch) score += 16 + locationMatch.relevanceScore;
  if (job.remote) score += 6;

  return score;
}

async function fetchWorkableJobs() {
  if (workableCache && Date.now() - workableCache.cachedAt < WORKABLE_CACHE_TTL_MS) {
    return workableCache.jobs;
  }

  const response = await fetch(WORKABLE_XML_FEED_URL, {
    next: { revalidate: 60 * 60 },
  }).catch(() => null);

  if (!response?.ok) {
    return workableCache?.jobs ?? [];
  }

  const xml = await response.text();
  const jobBlocks = xml.match(/<job>[\s\S]*?<\/job>/gi) ?? [];

  const jobs = jobBlocks
    .map((block): CachedWorkableJob | null => {
      const title = decodeXmlEntities(extractXmlTag(block, "title"));
      const sourceUrl = decodeXmlEntities(extractXmlTag(block, "url"));
      const company = decodeXmlEntities(extractXmlTag(block, "company"));
      const description = decodeXmlEntities(extractXmlTag(block, "description"));

      if (!title || !sourceUrl || !company || !description) return null;

      const city = decodeXmlEntities(extractXmlTag(block, "city"));
      const state = decodeXmlEntities(extractXmlTag(block, "state"));
      const country = decodeXmlEntities(extractXmlTag(block, "country"));
      const remote = extractXmlTag(block, "remote").toLowerCase() === "true";
      const category = decodeXmlEntities(extractXmlTag(block, "category"));
      const jobType = decodeXmlEntities(extractXmlTag(block, "jobtype"));
      const experience = decodeXmlEntities(extractXmlTag(block, "experience"));
      const datePosted = extractXmlTag(block, "date");
      const parsedDate = datePosted ? new Date(datePosted) : null;

      return {
        title: normalizeWhitespace(title),
        company: normalizeWhitespace(company),
        location: buildLocation(city, state, country) || (remote ? "Remote" : "Location not listed"),
        remote,
        sourceUrl,
        description,
        jobType,
        category,
        experience,
        datePosted: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString().slice(0, 10) : undefined,
      };
    })
    .filter((job): job is CachedWorkableJob => Boolean(job));

  workableCache = {
    cachedAt: Date.now(),
    jobs,
  };

  return jobs;
}

export const workableProvider: JobProvider = {
  id: "workable",
  label: "Jobs by Workable",
  async search({ profile, filters }) {
    const feedJobs = await fetchWorkableJobs();
    const minimumScore = filters.radius >= 100 ? 2 : filters.radius >= 50 ? 3 : 6;
    const resultLimit = filters.radius >= 100 ? WORKABLE_RESULT_LIMIT : filters.radius >= 50 ? 240 : 160;

    return feedJobs
      .map((job) => {
        const combinedText = `${job.title} ${job.category} ${job.experience} ${job.description}`;
        const score = scoreWorkableJob(job, profile, filters.desiredTitles, filters.location, filters.radius);
        const locationMatch = getLocationMatch(filters.location, job.location, filters.radius);
        const allowRemote = filters.remotePreference.includes("remote") && job.remote;

        if (score < minimumScore && !locationMatch.isMatch && !allowRemote) {
          return null;
        }

        const location = job.remote && job.location === "Remote" ? "Remote" : job.location;
        const salary = extractSalaryInfo(combinedText);
        const experienceRequirement = extractExperienceRequirement(combinedText);
        const listing: JobListing = {
          id: `workable-${Buffer.from(job.sourceUrl).toString("base64url")}`,
          title: job.title,
          company: job.company,
          location,
          remoteType: job.remote ? "remote" : inferRemoteType(combinedText),
          jobType: inferJobType(`${job.jobType} ${combinedText}`),
          source: "Workable",
          sourceUrl: job.sourceUrl,
          description: summarizeDescription(job.description, 1400),
          shortDescription: summarizeDescription(job.description, 180),
          responsibilities: extractListItems(job.description),
          requiredSkills: [...new Set([...extractSkillHints(combinedText), ...extractRoleRequirementHints(combinedText)])].slice(0, 8),
          preferredSkills: [],
          requiredQualifications: extractRequiredRequirementSummaries(job.description),
          preferredQualifications: extractPreferredRequirementSummaries(job.description),
          educationRequirements: extractEducationRequirements(combinedText),
          certifications: extractCertificationRequirements(combinedText),
          benefits: [],
          salaryMin: salary.salaryMin,
          salaryMax: salary.salaryMax,
          salaryText: salary.salaryText,
          yearsExperienceRequiredMin: experienceRequirement.yearsExperienceRequiredMin,
          yearsExperienceRequiredMax: experienceRequirement.yearsExperienceRequiredMax,
          experienceRequirementSummary: experienceRequirement.experienceRequirementSummary,
          experienceLevel: inferExperienceLevel(`${job.experience} ${combinedText}`),
          datePosted: job.datePosted,
          schedule: job.jobType || undefined,
        };

        return {
          score,
          listing,
        };
      })
      .filter((job): job is { score: number; listing: JobListing } => Boolean(job))
      .sort((a, b) => b.score - a.score)
      .slice(0, resultLimit)
      .map((job) => job.listing);
  },
};
