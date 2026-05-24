import type { JobSearchFilters } from "@/types/job";

export type AppUser = {
  id: string;
  email: string;
  createdAt: string;
};

export type UserSettings = {
  defaultLocation: string;
  searchRadius: number;
  remotePreference: Array<"remote" | "hybrid" | "onsite">;
  minimumPay?: number;
  preferredJobCategories: string[];
  desiredTitles: string[];
  jobTypes: Array<"full-time" | "part-time" | "contract">;
  experienceLevel: "entry" | "mid" | "senior" | "open";
};
