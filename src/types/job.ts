export type RemoteType = "remote" | "hybrid" | "onsite" | "unknown";
export type JobType = "full-time" | "part-time" | "contract" | "temporary" | "unknown";
export type ExperienceLevel = "entry" | "mid" | "senior" | "open";

export type JobSource =
  | "LinkedIn"
  | "Indeed"
  | "ZipRecruiter"
  | "Glassdoor"
  | "Google Jobs"
  | "Adzuna"
  | "Workable"
  | "Ashby"
  | "Remotive"
  | "RemoteJobs.org"
  | "Company Website"
  | "Hospital Careers"
  | "School District Board"
  | "University Careers"
  | "Government Jobs"
  | "Nonprofit Board"
  | "Mock Provider";

export type JobListing = {
  id: string;
  title: string;
  company: string;
  location: string;
  remoteType: RemoteType;
  jobType: JobType;
  source: JobSource;
  sourceUrl: string;
  description: string;
  shortDescription: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  requiredQualifications?: string[];
  preferredQualifications?: string[];
  educationRequirements: string[];
  certifications: string[];
  benefits: string[];
  salaryMin?: number;
  salaryMax?: number;
  salaryText?: string;
  salaryEstimated?: string;
  yearsExperienceRequiredMin?: number;
  yearsExperienceRequiredMax?: number;
  experienceRequirementSummary?: string;
  experienceLevel: ExperienceLevel;
  datePosted?: string;
  schedule?: string;
};

export type JobSearchFilters = {
  location: string;
  radius: number;
  remotePreference: Array<"remote" | "hybrid" | "onsite">;
  jobTypes: Array<"full-time" | "part-time" | "contract">;
  desiredTitles: string[];
  minimumPay?: number;
  experienceLevel: ExperienceLevel;
};
