export type ResumeWorkExperience = {
  company: string;
  title: string;
  startDate?: string;
  endDate?: string;
  summary: string;
};

export type ResumeEducation = {
  school: string;
  degree: string;
  field?: string;
};

export type ResumeProfile = {
  name: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  workExperience: ResumeWorkExperience[];
  pastJobTitles: string[];
  skills: string[];
  education: ResumeEducation[];
  certifications: string[];
  industries: string[];
  yearsOfExperience: number;
  keywords: string[];
  tools: string[];
  strengths: string[];
  possibleJobCategories: string[];
};

export type ResumeRecord = {
  id: string;
  fileName: string;
  fileType: string;
  originalMimeType: string;
  storedFileId: string;
  extractedText: string;
  parsedProfile: ResumeProfile;
  createdAt: string;
  isPrimary: boolean;
};

export type ResumeParseResult = {
  extractedText: string;
  parsedProfile: ResumeProfile;
};
