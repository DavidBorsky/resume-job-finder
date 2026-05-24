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

type UsaJobsItem = {
  MatchedObjectDescriptor?: {
    PositionID?: string;
    PositionTitle?: string;
    PositionURI?: string;
    OrganizationName?: string;
    PositionLocationDisplay?: string;
    UserArea?: {
      Details?: {
        JobSummary?: string;
        MajorDuties?: string[];
        Education?: string;
        KeyRequirements?: string[];
        WhatToExpectNext?: string;
        PositionRemuneration?: Array<{
          MinimumRange?: string;
          MaximumRange?: string;
          RateIntervalCode?: string;
        }>;
      };
    };
    PublicationStartDate?: string;
        }
};

export const usajobsProvider: JobProvider = {
  id: "usajobs",
  label: "USAJOBS",
  async search({ profile, filters }) {
    const apiKey = process.env.USAJOBS_API_KEY;
    const userAgent = process.env.USAJOBS_USER_AGENT;

    if (!apiKey || !userAgent) {
      return [];
    }

    const { pages, resultsPerPage, keywordVariants } = getRadiusSearchBreadth(filters.radius);
    const keywords = buildSearchKeywordVariants(profile, filters).slice(0, keywordVariants);
    const queries = keywords.length > 0 ? keywords : ["administrative"];

    const collected = await Promise.all(
      queries.flatMap((keyword) =>
        Array.from({ length: pages }, (_, pageIndex) => {
          const params = new URLSearchParams({
            Keyword: keyword,
            LocationName: filters.location,
            ResultsPerPage: String(Math.min(50, resultsPerPage + 10)),
            Page: String(pageIndex + 1),
          });

          return fetch(`https://data.usajobs.gov/api/Search?${params.toString()}`, {
            headers: {
              Host: "data.usajobs.gov",
              "User-Agent": userAgent,
              "Authorization-Key": apiKey,
            },
            next: { revalidate: 60 * 30 },
          })
            .then(async (response) => {
              if (!response.ok) return [];
              const payload = (await response.json()) as {
                SearchResult?: {
                  SearchResultItems?: UsaJobsItem[];
                };
              };

              return payload.SearchResult?.SearchResultItems ?? [];
            })
            .catch(() => []);
        }),
      ),
    );

    const items = collected.flat();

    const listings = items
      .map((item): JobListing | null => {
        const descriptor = item.MatchedObjectDescriptor;
        if (!descriptor?.PositionID || !descriptor.PositionTitle || !descriptor.PositionURI) return null;

        const details = descriptor.UserArea?.Details;
        const summary = details?.JobSummary || "";
        const majorDuties = details?.MajorDuties ?? [];
        const combinedText = `${descriptor.PositionTitle} ${summary} ${majorDuties.join(" ")}`;
        const experienceRequirement = extractExperienceRequirement(`${combinedText} ${details?.KeyRequirements?.join(" ") ?? ""}`);
        const pay = details?.PositionRemuneration?.[0];
        const salaryMin = pay?.MinimumRange ? Number.parseFloat(pay.MinimumRange) : undefined;
        const salaryMax = pay?.MaximumRange ? Number.parseFloat(pay.MaximumRange) : undefined;

        return {
          id: `usajobs-${descriptor.PositionID}`,
          title: descriptor.PositionTitle,
          company: descriptor.OrganizationName || "USAJOBS Agency",
          location: descriptor.PositionLocationDisplay || "Location not listed",
          remoteType: inferRemoteType(combinedText),
          jobType: inferJobType(combinedText),
          source: "Government Jobs",
          sourceUrl: descriptor.PositionURI,
          description: summarizeDescription(`${summary} ${majorDuties.join(" ")}`, 1200),
          shortDescription: summarizeDescription(summary || majorDuties.join(" "), 160),
          responsibilities: majorDuties.slice(0, 6),
          requiredSkills: [...new Set([...extractSkillHints(combinedText), ...extractRoleRequirementHints(combinedText)])].slice(0, 8),
          preferredSkills: [],
          requiredQualifications: extractRequiredRequirementSummaries(`${summary} ${majorDuties.join(" ")} ${details?.KeyRequirements?.join(" ") ?? ""}`),
          preferredQualifications: extractPreferredRequirementSummaries(`${summary} ${majorDuties.join(" ")} ${details?.KeyRequirements?.join(" ") ?? ""}`),
          educationRequirements: details?.Education ? [summarizeDescription(details.Education, 160)] : extractEducationRequirements(combinedText),
          certifications: extractCertificationRequirements(`${combinedText} ${details?.KeyRequirements?.join(" ") ?? ""}`),
          benefits: [],
          salaryMin,
          salaryMax,
          salaryText:
            typeof salaryMin === "number" && typeof salaryMax === "number"
              ? `$${Math.round(salaryMin).toLocaleString()}-$${Math.round(salaryMax).toLocaleString()}`
              : undefined,
          yearsExperienceRequiredMin: experienceRequirement.yearsExperienceRequiredMin,
          yearsExperienceRequiredMax: experienceRequirement.yearsExperienceRequiredMax,
          experienceRequirementSummary: experienceRequirement.experienceRequirementSummary,
          experienceLevel: inferExperienceLevel(combinedText),
          datePosted: descriptor.PublicationStartDate ? descriptor.PublicationStartDate.slice(0, 10) : undefined,
          schedule: details?.WhatToExpectNext ? summarizeDescription(details.WhatToExpectNext, 120) : undefined,
        };
      })
      .filter((job): job is JobListing => Boolean(job))
      .map((job) => finalizeJobListing(job, filters))
      .filter((job): job is JobListing => Boolean(job));

    return [...new Map(listings.map((job) => [job.id, job])).values()];
  },
};
