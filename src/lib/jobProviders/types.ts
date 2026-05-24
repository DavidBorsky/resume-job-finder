import type { JobListing, JobSearchFilters } from "@/types/job";
import type { ResumeProfile } from "@/types/resume";

export type JobProviderSearchInput = {
  profile: ResumeProfile;
  filters: JobSearchFilters;
};

export type JobProvider = {
  id: string;
  label: string;
  search: (input: JobProviderSearchInput) => Promise<JobListing[]>;
};
