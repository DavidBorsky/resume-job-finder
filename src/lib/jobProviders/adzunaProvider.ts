import type { JobProvider } from "@/lib/jobProviders/types";
import {
  buildSearchKeywordVariants,
  extractCertificationRequirements,
  extractEducationRequirements,
  extractExperienceRequirement,
  extractListItems,
  extractPreferredRequirementSummaries,
  extractRequiredRequirementSummaries,
  extractRoleRequirementHints,
  extractSkillHints,
  finalizeJobListing,
  getRadiusSearchBreadth,
  inferExperienceLevel,
  inferJobType,
  inferRemoteType,
  summarizeDescription,
} from "@/lib/jobProviders/utils";
import type { JobListing } from "@/types/job";

type AdzunaJob = {
  id: string;
  title: string;
  description: string;
  created: string;
  redirect_url: string;
  company?: { display_name?: string };
  location?: { display_name?: string };
  salary_min?: number;
  salary_max?: number;
  contract_type?: string;
};

export const adzunaProvider: JobProvider = {
  id: "adzuna",
  label: "Adzuna",
  async search({ profile, filters }) {
    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;

    if (!appId || !appKey) {
      return [];
    }

    const { pages, resultsPerPage, keywordVariants } = getRadiusSearchBreadth(filters.radius);
    const keywords = buildSearchKeywordVariants(profile, filters).slice(0, keywordVariants);
    const queries = keywords.length > 0 ? keywords : ["administrative assistant"];

    const collected = await Promise.all(
      queries.flatMap((keyword) =>
        Array.from({ length: pages }, (_, pageIndex) => {
          const params = new URLSearchParams({
            app_id: appId,
            app_key: appKey,
            results_per_page: String(resultsPerPage),
            what: keyword,
            where: filters.location,
            distance: String(filters.radius),
          });

          return fetch(`https://api.adzuna.com/v1/api/jobs/us/search/${pageIndex + 1}?${params.toString()}`, {
            headers: {
              Accept: "application/json",
            },
            next: { revalidate: 60 * 30 },
          })
            .then(async (response) => {
              if (!response.ok) return [];
              const payload = (await response.json()) as { results?: AdzunaJob[] };
              return payload.results ?? [];
            })
            .catch(() => []);
        }),
      ),
    );

    const jobs = collected.flat();
    const listings = jobs
      .map((job): JobListing => {
        const combinedText = `${job.title} ${job.description}`;
        const experienceRequirement = extractExperienceRequirement(combinedText);
        const inferredRemoteType = inferRemoteType(combinedText);
        const inferredJobType =
          job.contract_type === "part_time"
            ? "part-time"
            : job.contract_type === "full_time"
              ? "full-time"
              : inferJobType(combinedText);

        return {
          id: `adzuna-${job.id}`,
          title: job.title,
          company: job.company?.display_name || "Unknown company",
          location: job.location?.display_name || "Location not listed",
          remoteType: inferredRemoteType,
          jobType: inferredJobType,
          source: "Adzuna",
          sourceUrl: job.redirect_url,
          description: summarizeDescription(job.description, 1200),
          shortDescription: summarizeDescription(job.description, 160),
          responsibilities: extractListItems(job.description),
          requiredSkills: [...new Set([...extractSkillHints(combinedText), ...extractRoleRequirementHints(combinedText)])].slice(0, 8),
          preferredSkills: [],
          requiredQualifications: extractRequiredRequirementSummaries(job.description),
          preferredQualifications: extractPreferredRequirementSummaries(job.description),
          educationRequirements: extractEducationRequirements(combinedText),
          certifications: extractCertificationRequirements(combinedText),
          benefits: [],
          salaryMin: typeof job.salary_min === "number" ? Math.round(job.salary_min) : undefined,
          salaryMax: typeof job.salary_max === "number" ? Math.round(job.salary_max) : undefined,
          salaryText:
            typeof job.salary_min === "number" && typeof job.salary_max === "number"
              ? `$${Math.round(job.salary_min).toLocaleString()}-$${Math.round(job.salary_max).toLocaleString()}`
              : undefined,
          yearsExperienceRequiredMin: experienceRequirement.yearsExperienceRequiredMin,
          yearsExperienceRequiredMax: experienceRequirement.yearsExperienceRequiredMax,
          experienceRequirementSummary: experienceRequirement.experienceRequirementSummary,
          experienceLevel: inferExperienceLevel(combinedText),
          datePosted: job.created ? job.created.slice(0, 10) : undefined,
          schedule: inferredJobType === "part-time" ? "Part-time" : inferredJobType === "contract" ? "Contract" : undefined,
        };
      })
      .map((job) => finalizeJobListing(job, filters))
      .filter((job): job is JobListing => Boolean(job));

    return [...new Map(listings.map((job) => [job.id, job])).values()];
  },
};
