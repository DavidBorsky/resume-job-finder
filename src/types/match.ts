import type { JobListing, JobSearchFilters } from "@/types/job";
import type { ResumeProfile } from "@/types/resume";

export type JobMatch = {
  matchScore: number;
  matchReason: string;
  matchedSkills: string[];
  missingSkills: string[];
  shouldApply: boolean;
  suggestedKeywords: string[];
  recommendation: string;
  cautionFlags: string[];
};

export type RankedJobResult = JobListing & JobMatch;

export type ResumeImprovementSuggestion = {
  keywordsToAdd: string[];
  skillsToHighlight: string[];
  betterBulletPoints: string[];
  summarySuggestion: string;
  coverLetterStarter: string;
};

export type TrackerStatus =
  | "Found"
  | "Saved"
  | "Applied"
  | "Follow-up"
  | "Interview"
  | "Rejected"
  | "Offer"
  | "Not interested";

export type TrackedJob = {
  id: string;
  job: RankedJobResult;
  status: TrackerStatus;
  notes: string;
  dateFound: string;
  dateApplied?: string;
};

export type SearchHistoryEntry = {
  id: string;
  resumeId: string;
  filters: JobSearchFilters;
  createdAt: string;
  resultsCount: number;
};

export type SearchRequest = {
  resumeId: string;
  resumeProfile: ResumeProfile;
  filters: JobSearchFilters;
};
