import { deduplicateJobs } from "@/lib/duplicateDetector";
import { filterJobsByExactRadius } from "@/lib/geocoding";
import { buildJobMatch, getMatchSignals } from "@/lib/jobMatcher";
import { getLocationMatch, isLocationAllowedForFilters } from "@/lib/locationUtils";
import { adzunaProvider } from "@/lib/jobProviders/adzunaProvider";
import { companyCareerProvider } from "@/lib/jobProviders/companyCareerProvider";
import { indeedProvider } from "@/lib/jobProviders/indeedProvider";
import { linkedinProvider } from "@/lib/jobProviders/linkedinProvider";
import type { JobProvider } from "@/lib/jobProviders/types";
import { ashbyProvider } from "@/lib/jobProviders/ashbyProvider";
import { remoteJobsProvider } from "@/lib/jobProviders/remoteJobsProvider";
import { usajobsProvider } from "@/lib/jobProviders/usajobsProvider";
import { workableProvider } from "@/lib/jobProviders/workableProvider";
import { zipRecruiterProvider } from "@/lib/jobProviders/zipRecruiterProvider";
import { mockProvider } from "@/lib/jobProviders/mockProvider";
import { estimateSalary } from "@/lib/salaryUtils";
import type { RankedJobResult, SearchRequest } from "@/types";

const PROVIDER_TIMEOUT_MS = 16000;
const RADIUS_FILTER_TIMEOUT_MS = 12000;

const liveProviders: JobProvider[] = [
  workableProvider,
  ashbyProvider,
  adzunaProvider,
  usajobsProvider,
  companyCareerProvider,
  remoteJobsProvider,
  linkedinProvider,
  indeedProvider,
  zipRecruiterProvider,
];

const HAS_BUILTIN_PUBLIC_FEEDS = true;
function getMinimumMatchScore(radius: number) {
  if (radius >= 100) return 36;
  if (radius >= 50) return 44;
  return 58;
}

function hasTechnicalResume(request: SearchRequest) {
  return (
    request.resumeProfile.possibleJobCategories.some((category) => ["Engineering", "Robotics", "Software"].includes(category)) ||
    request.resumeProfile.skills.some((skill) => ["Python", "C++", "JavaScript", "MATLAB", "Robotics", "Engineering", "SolidWorks"].includes(skill))
  );
}

function isTechnicalRole(job: RankedJobResult) {
  return /engineer|engineering|robotics|automation|software|developer|mechanical|electrical|firmware|controls|embedded|cad|manufacturing|mechatronics|systems|technician|qa|quality|validation|applications|field service|sre|site reliability|machine learning|ml|data/i.test(
    `${job.title} ${job.description}`,
  );
}

function isExplicitlyNonTechnicalRole(job: RankedJobResult) {
  return /teacher|elementary|special education|special needs|school aide|paraprofessional|instructional assistant|classroom|daycare|childcare|camp counselor|counselor/i.test(
    `${job.title} ${job.description}`,
  );
}

function getSearchCapacity(radius: number) {
  if (radius >= 100) {
    return {
      minimumResults: 220,
      maximumResults: 420,
      strictTechnicalFloor: 52,
      softTechnicalFloor: 20,
      genericFloor: 18,
    };
  }

  if (radius >= 50) {
    return {
      minimumResults: 140,
      maximumResults: 280,
      strictTechnicalFloor: 58,
      softTechnicalFloor: 28,
      genericFloor: 24,
    };
  }

  return {
    minimumResults: 70,
    maximumResults: 180,
    strictTechnicalFloor: 64,
    softTechnicalFloor: 36,
    genericFloor: 32,
  };
}

export function hasConfiguredJobSources() {
  return Boolean(
    HAS_BUILTIN_PUBLIC_FEEDS ||
    process.env.ENABLE_MOCK_PROVIDER === "true" ||
      (process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY) ||
      (process.env.USAJOBS_API_KEY && process.env.USAJOBS_USER_AGENT) ||
      process.env.GREENHOUSE_BOARD_TOKENS ||
      process.env.LEVER_COMPANY_SLUGS,
  );
}

function recencyBoost(datePosted?: string) {
  if (!datePosted) return 0;
  const then = new Date(datePosted).getTime();
  const now = Date.now();
  const diffDays = Math.max(0, Math.round((now - then) / (1000 * 60 * 60 * 24)));
  return diffDays <= 1 ? 8 : diffDays <= 3 ? 5 : diffDays <= 7 ? 2 : 0;
}

function broaderTechnicalTailMatch(job: RankedJobResult) {
  return /intern|associate engineer|junior engineer|entry level|test engineer|applications engineer|field service|manufacturing|controls|automation|technician|systems/i.test(
    `${job.title} ${job.description}`,
  );
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, fallback: T) {
  return Promise.race<T>([
    promise,
    new Promise<T>((resolve) => {
      setTimeout(() => resolve(fallback), timeoutMs);
    }),
  ]);
}

export async function searchJobs(request: SearchRequest): Promise<RankedJobResult[]> {
  const technicalResume = hasTechnicalResume(request);
  const minimumMatchScore = getMinimumMatchScore(request.filters.radius);
  const searchCapacity = getSearchCapacity(request.filters.radius);
  const collected = await Promise.all(
    liveProviders.map((provider) =>
      withTimeout(provider.search({ profile: request.resumeProfile, filters: request.filters }), PROVIDER_TIMEOUT_MS, []),
    ),
  );
  let jobs = deduplicateJobs(collected.flat());

  if (jobs.length === 0 && process.env.ENABLE_MOCK_PROVIDER === "true") {
    jobs = deduplicateJobs(await mockProvider.search({ profile: request.resumeProfile, filters: request.filters }));
  }

  const looselyFilteredJobs = jobs.filter((job) =>
    isLocationAllowedForFilters(
      request.filters.location,
      job.location,
      request.filters.radius,
      job.remoteType,
      request.filters.remotePreference,
    ),
  );

  const exactRadiusJobs = await withTimeout(
    filterJobsByExactRadius({
      requestedLocation: request.filters.location,
      radius: request.filters.radius,
      remotePreferences: request.filters.remotePreference,
      jobs,
    }),
    RADIUS_FILTER_TIMEOUT_MS,
    looselyFilteredJobs,
  );

  jobs =
    exactRadiusJobs.length === 0 && looselyFilteredJobs.length > 0
      ? looselyFilteredJobs
      : request.filters.radius >= 50 && exactRadiusJobs.length > 0
        ? deduplicateJobs([...exactRadiusJobs, ...looselyFilteredJobs])
        : exactRadiusJobs.length > 0 && exactRadiusJobs.length < looselyFilteredJobs.length / 4
        ? deduplicateJobs([...exactRadiusJobs, ...looselyFilteredJobs])
        : exactRadiusJobs;

  const scoredJobs = jobs
    .map((job) => {
      const match = buildJobMatch(request.resumeProfile, job, request.filters.location);
      const signals = getMatchSignals(request.resumeProfile, job);
      const locationMatch = getLocationMatch(request.filters.location, job.location, request.filters.radius);

      return {
        ...job,
        ...match,
        _matchSignalCount:
          signals.matchedSkills.length +
          Number(signals.categoryMatch) +
          Number(signals.titleMatch) +
          Number(signals.industryMatch) +
          Number(signals.keywordTitleMatch),
        salaryEstimated: job.salaryEstimated ?? estimateSalary(job),
        _locationRelevanceScore: locationMatch.relevanceScore,
        _payScore: job.salaryText || job.salaryEstimated || typeof job.salaryMin === "number" ? 1 : 0,
        _recencyScore: recencyBoost(job.datePosted),
      };
    })
    .sort((a, b) => {
      return (
        b.matchScore - a.matchScore ||
        ((b as typeof b & { _locationRelevanceScore: number })._locationRelevanceScore -
          (a as typeof a & { _locationRelevanceScore: number })._locationRelevanceScore) ||
        ((b as typeof b & { _payScore: number })._payScore - (a as typeof a & { _payScore: number })._payScore) ||
        ((b as typeof b & { _recencyScore: number })._recencyScore - (a as typeof a & { _recencyScore: number })._recencyScore)
      );
    });

  const strictResults = scoredJobs.filter((job) => {
    const matchSignalCount = (job as typeof job & { _matchSignalCount: number })._matchSignalCount;
    const passesBaseThreshold =
      job.matchScore >= minimumMatchScore || (job.shouldApply && matchSignalCount >= 1) || matchSignalCount >= 2;

    if (!technicalResume) return passesBaseThreshold;

    return (
      passesBaseThreshold &&
      !isExplicitlyNonTechnicalRole(job) &&
      (job.matchScore >= searchCapacity.strictTechnicalFloor || isTechnicalRole(job) || job.matchedSkills.length >= 2)
    );
  });

  let finalResults = strictResults;

  if (strictResults.length < searchCapacity.minimumResults) {
    const seenIds = new Set(strictResults.map((job) => job.id));
    const supplementalResults = scoredJobs.filter((job) => {
      if (seenIds.has(job.id)) return false;

      const matchSignalCount = (job as typeof job & { _matchSignalCount: number })._matchSignalCount;
      if (!technicalResume) {
        return job.matchScore >= searchCapacity.genericFloor || matchSignalCount >= 1;
      }

      if (isExplicitlyNonTechnicalRole(job)) return false;

      return (
        job.matchScore >= searchCapacity.softTechnicalFloor ||
        isTechnicalRole(job) ||
        broaderTechnicalTailMatch(job) ||
        job.matchedSkills.length >= 1 ||
        matchSignalCount >= 1
      );
    });

    finalResults = [...strictResults, ...supplementalResults].slice(0, searchCapacity.maximumResults);
  }

  return finalResults.map(({ _locationRelevanceScore, _payScore, _recencyScore, _matchSignalCount, ...job }) => job);
}
