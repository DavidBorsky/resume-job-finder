export type Plan = "free" | "pro" | "team";

export type ResumeAnalysis = {
  matchScore: number;
  strengths: string[];
  gaps: string[];
  rewrittenBullets: string[];
  improvedSummary: string;
  suggestedSkills: string[];
  projectDescriptions: string[];
  atsNotes: string[];
};

export type InternshipApplication = {
  id: string;
  company: string;
  role: string;
  status: "Saved" | "Applied" | "Interview" | "Offer";
  date: string;
  focus: string;
};

export type ResumeAsset = {
  id: string;
  title: string;
  specialty: string;
  updatedAt: string;
  score: number;
};

export type PricingTier = {
  name: string;
  price: string;
  description: string;
  features: string[];
  cta: string;
  highlighted?: boolean;
};

export * from "@/types/job";
export * from "@/types/match";
export * from "@/types/resume";
export * from "@/types/user";
