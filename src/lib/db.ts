import type { JobSearchFilters } from "@/types/job";
import type { SearchHistoryEntry, TrackedJob } from "@/types/match";
import type { ResumeRecord } from "@/types/resume";
import type { UserSettings } from "@/types/user";

export const DEFAULT_LOCATION = "Philadelphia / South Jersey";

export const DEFAULT_NEARBY_AREAS = [
  "Philadelphia, PA",
  "Cherry Hill, NJ",
  "Camden, NJ",
  "Voorhees, NJ",
  "Marlton, NJ",
  "Mount Laurel, NJ",
  "Moorestown, NJ",
  "Haddonfield, NJ",
  "Collingswood, NJ",
  "Deptford, NJ",
  "Glassboro, NJ",
  "Burlington County, NJ",
  "Camden County, NJ",
  "Gloucester County, NJ",
];

export const DEFAULT_FILTERS: JobSearchFilters = {
  location: DEFAULT_LOCATION,
  radius: 25,
  remotePreference: ["hybrid"],
  jobTypes: ["full-time"],
  desiredTitles: [],
  minimumPay: 18,
  experienceLevel: "open",
};

export const DEFAULT_SETTINGS: UserSettings = {
  defaultLocation: DEFAULT_LOCATION,
  searchRadius: 25,
  remotePreference: ["hybrid"],
  minimumPay: 18,
  preferredJobCategories: [],
  desiredTitles: [],
  jobTypes: ["full-time"],
  experienceLevel: "open",
};

export const STORAGE_KEYS = {
  resumes: "resume-job-finder/resumes",
  activeResumeId: "resume-job-finder/active-resume-id",
  settings: "resume-job-finder/settings",
  tracker: "resume-job-finder/tracker",
  results: "resume-job-finder/results",
  searchHistory: "resume-job-finder/search-history",
  lastFilters: "resume-job-finder/last-filters",
} as const;

export const PERSISTED_RESULTS_VERSION = 5;

export type PersistedResults = {
  version: number;
  resumeId: string;
  createdAt: string;
  filters: JobSearchFilters;
  results: TrackedJob["job"][];
};

export type PersistedState = {
  resumes: ResumeRecord[];
  activeResumeId?: string;
  settings: UserSettings;
  tracker: TrackedJob[];
  results?: PersistedResults;
  searchHistory: SearchHistoryEntry[];
};

export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
