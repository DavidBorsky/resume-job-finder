import type { JobProvider } from "@/lib/jobProviders/types";
import {
  extractCertificationRequirements,
  extractEducationRequirements,
  extractExperienceRequirement,
  extractListItems,
  extractLocationCandidates,
  extractPreferredRequirementSummaries,
  extractRequiredRequirementSummaries,
  extractRoleRequirementHints,
  extractSkillHints,
  extractSalaryInfo,
  finalizeJobListing,
  inferExperienceLevel,
  inferJobType,
  inferRemoteType,
  pickBestLocationCandidate,
  summarizeDescription,
} from "@/lib/jobProviders/utils";
import type { JobListing } from "@/types/job";

const DEFAULT_GREENHOUSE_BOARD_TOKENS = [
  "riviamind",
  "duolingo",
  "warbyparker",
  "fivetran",
  "hubspot",
  "sonos",
  "lyft",
  "stripe",
  "datadog",
  "notion",
  "affirm",
  "asana",
  "vanta",
  "checkr",
  "scaleai",
  "plaid",
  "cockroachlabs",
  "mongodb",
  "figma",
  "canva",
  "dbt",
  "samsara",
  "cloudflare",
] as const;
const DEFAULT_LEVER_COMPANY_SLUGS = [
  "masterycharter",
  "thecontigroup",
  "avalerehealth",
  "freedompay",
  "cic",
  "netlify",
  "segment",
  "robinhood",
  "lattice",
  "benchling",
  "wealthfront",
  "convex",
  "scale",
  "rippling",
  "zip",
  "vercel",
  "postman",
  "discord",
  "sentry",
  "udemy",
  "hingehealth",
] as const;

type GreenhouseResponse = {
  jobs?: Array<{
    id: number;
    title: string;
    updated_at?: string;
    absolute_url?: string;
    content?: string;
    location?: { name?: string };
  }>;
};

type LeverPosting = {
  id: string;
  text: string;
  descriptionPlain?: string;
  description?: string;
  hostedUrl?: string;
  categories?: {
    location?: string;
    commitment?: string;
  };
  lists?: Array<{
    text?: string;
    content?: string;
  }>;
  createdAt?: number;
};

export const companyCareerProvider: JobProvider = {
  id: "company-careers",
  label: "Company Career Pages",
  async search({ filters }) {
    const configuredGreenhouseBoards = (process.env.GREENHOUSE_BOARD_TOKENS ?? "")
      .split(",")
      .map((token) => token.trim())
      .filter(Boolean);
    const configuredLeverCompanies = (process.env.LEVER_COMPANY_SLUGS ?? "")
      .split(",")
      .map((slug) => slug.trim())
      .filter(Boolean);
    const greenhouseBoards =
      configuredGreenhouseBoards.length > 0 ? configuredGreenhouseBoards : [...DEFAULT_GREENHOUSE_BOARD_TOKENS];
    const leverCompanies = configuredLeverCompanies.length > 0 ? configuredLeverCompanies : [...DEFAULT_LEVER_COMPANY_SLUGS];

    const greenhouseJobs = await Promise.all(
      greenhouseBoards.map(async (boardToken) => {
        const response = await fetch(`https://boards-api.greenhouse.io/v1/boards/${boardToken}/jobs?content=true`, {
          next: { revalidate: 60 * 30 },
        }).catch(() => null);

        if (!response?.ok) return [];

        const payload = (await response.json()) as GreenhouseResponse;
        return (payload.jobs ?? [])
          .map((job): JobListing => {
            const combinedText = `${job.title} ${job.content ?? ""}`;
            const salary = extractSalaryInfo(combinedText);
            const experienceRequirement = extractExperienceRequirement(combinedText);
            const preferredLocation = pickBestLocationCandidate(
              extractLocationCandidates(job.location?.name || "Location not listed"),
              filters.location,
              filters.radius,
            );
            return {
              id: `greenhouse-${boardToken}-${job.id}`,
              title: job.title,
              company: boardToken.replace(/[-_]+/g, " "),
              location: preferredLocation,
              remoteType: inferRemoteType(combinedText),
              jobType: inferJobType(combinedText),
              source: "Company Website",
              sourceUrl: job.absolute_url || `https://boards.greenhouse.io/${boardToken}/jobs/${job.id}`,
              description: summarizeDescription(job.content ?? "", 1200),
              shortDescription: summarizeDescription(job.content ?? "", 160),
              responsibilities: extractListItems(job.content ?? ""),
              requiredSkills: [...new Set([...extractSkillHints(combinedText), ...extractRoleRequirementHints(combinedText)])].slice(0, 8),
              preferredSkills: [],
              requiredQualifications: extractRequiredRequirementSummaries(job.content ?? ""),
              preferredQualifications: extractPreferredRequirementSummaries(job.content ?? ""),
              educationRequirements: extractEducationRequirements(combinedText),
              certifications: extractCertificationRequirements(combinedText),
              benefits: [],
              salaryMin: salary.salaryMin,
              salaryMax: salary.salaryMax,
              salaryText: salary.salaryText,
              yearsExperienceRequiredMin: experienceRequirement.yearsExperienceRequiredMin,
              yearsExperienceRequiredMax: experienceRequirement.yearsExperienceRequiredMax,
              experienceRequirementSummary: experienceRequirement.experienceRequirementSummary,
              experienceLevel: inferExperienceLevel(combinedText),
              datePosted: job.updated_at ? job.updated_at.slice(0, 10) : undefined,
              schedule: undefined,
            };
          })
          .map((job) => finalizeJobListing(job, filters))
          .filter((job): job is JobListing => Boolean(job));
      }),
    );

    const leverJobs = await Promise.all(
      leverCompanies.map(async (companySlug) => {
        const response = await fetch(`https://api.lever.co/v0/postings/${companySlug}?mode=json`, {
          next: { revalidate: 60 * 30 },
        }).catch(() => null);

        if (!response?.ok) return [];

        const payload = (await response.json()) as LeverPosting[];
        return payload
          .map((job): JobListing => {
            const description = job.descriptionPlain || job.description || "";
            const combinedText = `${job.text} ${description}`;
            const salary = extractSalaryInfo(combinedText);
            const experienceRequirement = extractExperienceRequirement(combinedText);
            const preferredLocation = pickBestLocationCandidate(
              extractLocationCandidates(job.categories?.location || "Location not listed"),
              filters.location,
              filters.radius,
            );
            return {
              id: `lever-${companySlug}-${job.id}`,
              title: job.text,
              company: companySlug.replace(/[-_]+/g, " "),
              location: preferredLocation,
              remoteType: inferRemoteType(combinedText),
              jobType: inferJobType(job.categories?.commitment || combinedText),
              source: "Company Website",
              sourceUrl: job.hostedUrl || `https://jobs.lever.co/${companySlug}/${job.id}`,
              description: summarizeDescription(description, 1200),
              shortDescription: summarizeDescription(description, 160),
              responsibilities: [
                ...extractListItems(description),
                ...job.lists?.flatMap((item) => extractListItems(item.content || item.text || "")) ?? [],
              ].slice(0, 6),
              requiredSkills: [...new Set([...extractSkillHints(combinedText), ...extractRoleRequirementHints(combinedText)])].slice(0, 8),
              preferredSkills: [],
              requiredQualifications: extractRequiredRequirementSummaries(description),
              preferredQualifications: extractPreferredRequirementSummaries(description),
              educationRequirements: extractEducationRequirements(combinedText),
              certifications: extractCertificationRequirements(combinedText),
              benefits: [],
              salaryMin: salary.salaryMin,
              salaryMax: salary.salaryMax,
              salaryText: salary.salaryText,
              yearsExperienceRequiredMin: experienceRequirement.yearsExperienceRequiredMin,
              yearsExperienceRequiredMax: experienceRequirement.yearsExperienceRequiredMax,
              experienceRequirementSummary: experienceRequirement.experienceRequirementSummary,
              experienceLevel: inferExperienceLevel(combinedText),
              datePosted: job.createdAt ? new Date(job.createdAt).toISOString().slice(0, 10) : undefined,
              schedule: job.categories?.commitment,
            };
          })
          .map((job) => finalizeJobListing(job, filters))
          .filter((job): job is JobListing => Boolean(job));
      }),
    );

    return [...greenhouseJobs.flat(), ...leverJobs.flat()];
  },
};
