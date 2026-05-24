import type { JobProvider } from "@/lib/jobProviders/types";
import {
  extractCertificationRequirements,
  extractEducationRequirements,
  extractExperienceRequirement,
  extractListItems,
  extractPreferredRequirementSummaries,
  extractRequiredRequirementSummaries,
  extractRoleRequirementHints,
  extractSalaryInfo,
  extractSkillHints,
  finalizeJobListing,
  inferExperienceLevel,
  pickBestLocationCandidate,
  summarizeDescription,
  titleCase,
} from "@/lib/jobProviders/utils";
import type { JobListing, JobType, RemoteType } from "@/types/job";

const DEFAULT_ASHBY_JOB_BOARD_NAMES = [
  "openai",
  "ramp",
  "vanta",
  "perplexity",
  "claylabs",
  "commonroom",
  "listenlabs",
  "workshoplabs",
  "aiuc",
  "generalintelligencecompany",
  "airtable",
  "retool",
  "cursor",
  "blank-metal",
  "gratia",
  "pareto-ai",
  "modal",
  "replit",
  "substack",
  "mercury",
] as const;

type AshbyCompensationComponent = {
  compensationType?: string;
  interval?: string;
  currencyCode?: string | null;
  minValue?: number | null;
  maxValue?: number | null;
  summary?: string | null;
};

type AshbySecondaryLocation = {
  location?: string;
  address?: {
    addressLocality?: string;
    addressRegion?: string;
    addressCountry?: string;
  };
};

type AshbyJob = {
  title: string;
  location?: string;
  secondaryLocations?: AshbySecondaryLocation[];
  department?: string;
  team?: string;
  isListed?: boolean;
  isRemote?: boolean;
  workplaceType?: "OnSite" | "Remote" | "Hybrid";
  descriptionHtml?: string;
  descriptionPlain?: string;
  publishedAt?: string;
  employmentType?: "FullTime" | "PartTime" | "Intern" | "Contract" | "Temporary";
  address?: {
    postalAddress?: {
      addressLocality?: string;
      addressRegion?: string;
      addressCountry?: string;
    };
  };
  jobUrl?: string;
  applyUrl?: string;
  compensation?: {
    compensationTierSummary?: string;
    scrapeableCompensationSalarySummary?: string;
    summaryComponents?: AshbyCompensationComponent[];
  };
};

type AshbyResponse = {
  apiVersion?: string;
  jobs?: AshbyJob[];
};

function mapAshbyRemoteType(job: AshbyJob): RemoteType {
  if (job.workplaceType === "Remote" || job.isRemote) return "remote";
  if (job.workplaceType === "Hybrid") return "hybrid";
  if (job.workplaceType === "OnSite") return "onsite";
  return "unknown";
}

function mapAshbyJobType(employmentType?: AshbyJob["employmentType"]): JobType {
  switch (employmentType) {
    case "PartTime":
      return "part-time";
    case "Contract":
    case "Temporary":
      return "contract";
    case "Intern":
    case "FullTime":
      return "full-time";
    default:
      return "unknown";
  }
}

function formatPostalLocation(postalAddress?: AshbyJob["address"] extends infer T
  ? T extends { postalAddress?: infer P }
    ? P
    : never
  : never) {
  if (!postalAddress) return "";

  return [postalAddress.addressLocality, postalAddress.addressRegion, postalAddress.addressCountry]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ");
}

function collectLocationCandidates(job: AshbyJob) {
  const candidates = new Set<string>();

  if (job.location?.trim()) candidates.add(job.location.trim());

  const primaryPostalLocation = formatPostalLocation(job.address?.postalAddress);
  if (primaryPostalLocation) candidates.add(primaryPostalLocation);

  for (const secondaryLocation of job.secondaryLocations ?? []) {
    if (secondaryLocation.location?.trim()) {
      candidates.add(secondaryLocation.location.trim());
    }

    const secondaryPostalLocation = [
      secondaryLocation.address?.addressLocality,
      secondaryLocation.address?.addressRegion,
      secondaryLocation.address?.addressCountry,
    ]
      .map((part) => part?.trim())
      .filter(Boolean)
      .join(", ");

    if (secondaryPostalLocation) {
      candidates.add(secondaryPostalLocation);
    }
  }

  if (job.isRemote || job.workplaceType === "Remote") {
    candidates.add("Remote");
  }

  return [...candidates];
}

function extractCompensation(job: AshbyJob) {
  const compensationSummary =
    job.compensation?.scrapeableCompensationSalarySummary || job.compensation?.compensationTierSummary || "";
  const salaryFromSummary = extractSalaryInfo(compensationSummary || job.descriptionPlain || "");
  const salaryComponents = job.compensation?.summaryComponents ?? [];

  const salaryComponent = salaryComponents.find((component) => component.compensationType === "Salary");
  if (salaryComponent && (typeof salaryComponent.minValue === "number" || typeof salaryComponent.maxValue === "number")) {
    const salaryMin =
      typeof salaryComponent.minValue === "number" ? Math.round(salaryComponent.minValue) : salaryFromSummary.salaryMin;
    const salaryMax =
      typeof salaryComponent.maxValue === "number" ? Math.round(salaryComponent.maxValue) : salaryFromSummary.salaryMax;

    const intervalLabel =
      salaryComponent.interval === "1 YEAR"
        ? "year"
        : salaryComponent.interval === "1 HOUR"
          ? "hour"
          : salaryComponent.interval?.replace(/\s+/g, " ").toLowerCase();
    const salaryText =
      compensationSummary ||
      (salaryMin && salaryMax
        ? `$${salaryMin.toLocaleString()}-$${salaryMax.toLocaleString()}${intervalLabel ? ` per ${intervalLabel}` : ""}`
        : salaryFromSummary.salaryText);

    return {
      salaryMin,
      salaryMax,
      salaryText,
    };
  }

  return salaryFromSummary;
}

export const ashbyProvider: JobProvider = {
  id: "ashby",
  label: "Ashby",
  async search({ filters }) {
    const configuredBoards = (process.env.ASHBY_JOB_BOARD_NAMES ?? "")
      .split(",")
      .map((board) => board.trim())
      .filter(Boolean);
    const boards = configuredBoards.length > 0 ? configuredBoards : [...DEFAULT_ASHBY_JOB_BOARD_NAMES];

    const results = await Promise.all(
      boards.map(async (boardName) => {
        const response = await fetch(
          `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(boardName)}?includeCompensation=true`,
          {
            next: { revalidate: 60 * 30 },
          },
        ).catch(() => null);

        if (!response?.ok) return [];

        const payload = (await response.json()) as AshbyResponse;
        return (payload.jobs ?? [])
          .filter((job) => job.isListed !== false && job.title && (job.jobUrl || job.applyUrl))
          .map((job): JobListing => {
            const description = job.descriptionPlain || job.descriptionHtml || "";
            const company = titleCase(boardName.replace(/[-_]+/g, " "));
            const combinedText = `${job.title} ${job.department ?? ""} ${job.team ?? ""} ${description}`;
            const experienceRequirement = extractExperienceRequirement(combinedText);
            const locationCandidates = collectLocationCandidates(job);
            const location = pickBestLocationCandidate(locationCandidates, filters.location, filters.radius);
            const salary = extractCompensation(job);

            return {
              id: `ashby-${boardName}-${Buffer.from(`${job.jobUrl || job.applyUrl}-${job.title}`).toString("base64url")}`,
              title: job.title,
              company,
              location: location || "Location not listed",
              remoteType: mapAshbyRemoteType(job),
              jobType: mapAshbyJobType(job.employmentType),
              source: "Ashby",
              sourceUrl: job.jobUrl || job.applyUrl || `https://jobs.ashbyhq.com/${boardName}`,
              description: summarizeDescription(description, 1600),
              shortDescription: summarizeDescription(description, 180),
              responsibilities: extractListItems(description),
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
              datePosted: job.publishedAt ? job.publishedAt.slice(0, 10) : undefined,
              schedule: job.employmentType,
            };
          })
          .map((job) => finalizeJobListing(job, filters))
          .filter((job): job is JobListing => Boolean(job));
      }),
    );

    return results.flat();
  },
};
