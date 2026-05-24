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
  inferExperienceLevel,
  summarizeDescription,
} from "@/lib/jobProviders/utils";
import type { JobListing, ResumeProfile } from "@/types";

type RemoteJobsOrgResponse = {
  data?: Array<{
    id: string;
    title: string;
    url?: string;
    apply_url?: string;
    company?: {
      name?: string;
    };
    category?: {
      name?: string;
      slug?: string;
    };
    location?: string;
    salary_min?: number;
    salary_max?: number;
    salary_text?: string;
    type?: string;
    description?: string;
    posted_at?: string;
  }>;
  pagination?: {
    has_more?: boolean;
  };
};

function hasTechnicalProfile(profile: ResumeProfile) {
  return (
    profile.possibleJobCategories.some((category) => ["Engineering", "Robotics", "Software"].includes(category)) ||
    profile.skills.some((skill) => ["Python", "C++", "JavaScript", "MATLAB", "Robotics", "Engineering"].includes(skill))
  );
}

function getRemoteCategoryCandidates(profile: ResumeProfile) {
  if (hasTechnicalProfile(profile)) {
    return ["programming", "data-science", "devops", "product-management"];
  }

  if (profile.possibleJobCategories.some((category) => /customer|support/i.test(category))) {
    return ["customer-support", "sales", "finance"];
  }

  if (profile.possibleJobCategories.some((category) => /administrative|operations|nonprofit/i.test(category))) {
    return ["product-management", "finance", "human-resources"];
  }

  return ["programming", "customer-support", "product-management"];
}

function mapRemoteJobType(value?: string) {
  const normalized = value?.toLowerCase() ?? "";
  if (normalized.includes("part")) return "part-time";
  if (normalized.includes("contract") || normalized.includes("freelance")) return "contract";
  return "full-time";
}

export const remoteJobsProvider: JobProvider = {
  id: "remotejobs-org",
  label: "RemoteJobs.org",
  async search({ profile, filters }) {
    const categories = getRemoteCategoryCandidates(profile).slice(0, filters.radius >= 100 ? 4 : 3);
    const keywords = buildSearchKeywordVariants(profile, filters).slice(0, filters.radius >= 100 ? 3 : 2);
    const offsets = filters.radius >= 100 ? [0, 50, 100] : filters.radius >= 50 ? [0, 50] : [0];

    const results = await Promise.all(
      categories.flatMap((category) =>
        offsets.flatMap((offset) =>
          keywords.map(async (keyword) => {
            const params = new URLSearchParams({
              category,
              limit: "50",
              offset: String(offset),
              q: keyword,
            });

            const response = await fetch(`https://remotejobs.org/api/v1/jobs?${params.toString()}`, {
              next: { revalidate: 60 * 30 },
            }).catch(() => null);

            if (!response?.ok) return [];

            const payload = (await response.json()) as RemoteJobsOrgResponse;
            return (payload.data ?? [])
              .map((job): JobListing => {
                const description = job.description ?? "";
                const combinedText = `${job.title} ${job.category?.name ?? ""} ${description}`;
                const experienceRequirement = extractExperienceRequirement(combinedText);

                return {
                  id: `remotejobs-${job.id}`,
                  title: job.title,
                  company: job.company?.name || "Unknown company",
                  location: job.location || "Remote",
                  remoteType: "remote",
                  jobType: mapRemoteJobType(job.type),
                  source: "RemoteJobs.org",
                  sourceUrl: job.apply_url || job.url || "https://remotejobs.org/remote-jobs",
                  description: summarizeDescription(description, 1400),
                  shortDescription: summarizeDescription(description, 180),
                  responsibilities: extractListItems(description),
                  requiredSkills: [...new Set([...extractSkillHints(combinedText), ...extractRoleRequirementHints(combinedText)])].slice(0, 8),
                  preferredSkills: [],
                  requiredQualifications: extractRequiredRequirementSummaries(description),
                  preferredQualifications: extractPreferredRequirementSummaries(description),
                  educationRequirements: extractEducationRequirements(combinedText),
                  certifications: extractCertificationRequirements(combinedText),
                  benefits: [],
                  salaryMin: typeof job.salary_min === "number" ? Math.round(job.salary_min) : undefined,
                  salaryMax: typeof job.salary_max === "number" ? Math.round(job.salary_max) : undefined,
                  salaryText: job.salary_text,
                  yearsExperienceRequiredMin: experienceRequirement.yearsExperienceRequiredMin,
                  yearsExperienceRequiredMax: experienceRequirement.yearsExperienceRequiredMax,
                  experienceRequirementSummary: experienceRequirement.experienceRequirementSummary,
                  experienceLevel: inferExperienceLevel(combinedText),
                  datePosted: job.posted_at ? job.posted_at.slice(0, 10) : undefined,
                  schedule: job.type,
                };
              })
              .map((job) => finalizeJobListing(job, filters))
              .filter((job): job is JobListing => Boolean(job));
          }),
        ),
      ),
    );

    return [...new Map(results.flat().map((job) => [job.id, job])).values()];
  },
};
