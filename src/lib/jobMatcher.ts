import type { JobListing, RankedJobResult, ResumeImprovementSuggestion, ResumeProfile } from "@/types";

function normalizedSet(values: string[]) {
  return new Set(values.map((value) => value.toLowerCase()));
}

function locationScore(resumeLocation: string, jobLocation: string, requestedLocation: string) {
  const combined = `${resumeLocation} ${requestedLocation}`.toLowerCase();
  if (combined.includes(jobLocation.toLowerCase())) return 12;
  if (jobLocation.toLowerCase().includes("philadelphia") && combined.includes("south jersey")) return 8;
  return 4;
}

function hasTechnicalProfile(profile: ResumeProfile) {
  return (
    profile.possibleJobCategories.some((category) => ["Engineering", "Robotics", "Software"].includes(category)) ||
    profile.skills.some((skill) => ["Python", "C++", "JavaScript", "MATLAB", "Robotics", "Engineering", "SolidWorks"].includes(skill))
  );
}

function hasMeaningfulLeadershipExperience(profile: ResumeProfile) {
  const leadershipText = `${profile.pastJobTitles.join(" ")} ${profile.workExperience.map((entry) => entry.summary).join(" ")}`.toLowerCase();
  return /manager|management|lead|leadership|supervisor|director|head of|team lead|captain|owner|founder/.test(leadershipText);
}

function leadershipRequirementLevel(job: JobListing) {
  const text = `${job.title} ${job.description} ${job.requiredSkills.join(" ")}`.toLowerCase();
  if (/head of|director|vp|vice president|managing .*teams|recruit, develop|retain top technical talent|executive presence/i.test(text)) {
    return "high";
  }

  if (/manager|management|leadership|team lead|lead\b|people management/i.test(text)) {
    return "medium";
  }

  return "none";
}

function hasRelevantDomainMatch(profile: ResumeProfile, job: JobListing) {
  const resumeText = `${profile.industries.join(" ")} ${profile.skills.join(" ")} ${profile.keywords.join(" ")} ${profile.workExperience
    .map((entry) => entry.summary)
    .join(" ")}`.toLowerCase();
  const jobText = `${job.title} ${job.description} ${job.requiredSkills.join(" ")}`.toLowerCase();

  if (/fintech|payments|pos|ecommerce|mobile payments/i.test(jobText)) {
    return /fintech|payments|pos|ecommerce|mobile payments/i.test(resumeText);
  }

  return true;
}

function requiresBachelors(job: JobListing) {
  const educationText = `${job.educationRequirements.join(" ")} ${job.description}`.toLowerCase();
  return /bachelor|b\.s\.|bs\b|b\.a\.|ba\b|undergraduate degree/i.test(educationText);
}

function hasCompletedBachelors(profile: ResumeProfile) {
  const educationText = profile.education.map((entry) => `${entry.school} ${entry.degree} ${entry.field ?? ""}`).join(" ").toLowerCase();
  if (!educationText) return false;

  const explicitlyExpected = /expected\s+(?:may|june|august|december|spring|summer|fall|winter)?\s*20\d{2}/i.test(educationText);
  if (explicitlyExpected) return false;

  return /bachelor|b\.s\.|bs\b|b\.a\.|ba\b/.test(educationText);
}

function countTechnicalOverlap(profile: ResumeProfile, job: JobListing) {
  const technicalTerms = normalizedSet([
    ...profile.skills,
    ...profile.tools,
    ...profile.keywords.filter((keyword) => keyword.length > 3),
  ]);
  const jobText = `${job.title} ${job.description} ${job.requiredSkills.join(" ")} ${job.preferredSkills.join(" ")}`.toLowerCase();

  let overlap = 0;
  for (const term of technicalTerms) {
    if (
      [
        "python",
        "c++",
        "javascript",
        "matlab",
        "solidworks",
        "autocad",
        "arduino",
        "raspberry pi",
        "ros",
        "robotics",
        "engineering",
        "software",
        "mechanical",
        "electrical",
        "firmware",
        "controls",
        "autonomous",
        "odometry",
        "pid",
      ].includes(term) &&
      jobText.includes(term)
    ) {
      overlap += 1;
    }
  }

  return overlap;
}

export function getMatchSignals(profile: ResumeProfile, job: JobListing) {
  const resumeSkills = normalizedSet([...profile.skills, ...profile.tools, ...profile.keywords]);
  const matchedSkills = [...new Set(job.requiredSkills.filter((skill) => resumeSkills.has(skill.toLowerCase())))];
  const missingSkills = job.requiredSkills.filter((skill) => !resumeSkills.has(skill.toLowerCase())).slice(0, 5);
  const categoryMatch = profile.possibleJobCategories.some((category) => job.description.toLowerCase().includes(category.toLowerCase()));
  const titleMatch = profile.pastJobTitles.some((title) => job.title.toLowerCase().includes(title.toLowerCase()));
  const industryMatch = profile.industries.some((industry) => job.description.toLowerCase().includes(industry.toLowerCase()));
  const keywordTitleMatch = profile.keywords.some((keyword) => keyword.length > 5 && job.title.toLowerCase().includes(keyword.toLowerCase()));

  return {
    matchedSkills,
    missingSkills,
    categoryMatch,
    titleMatch,
    industryMatch,
    keywordTitleMatch,
  };
}

export function buildJobMatch(profile: ResumeProfile, job: JobListing, requestedLocation: string) {
  const { matchedSkills, missingSkills, categoryMatch, titleMatch, industryMatch, keywordTitleMatch } = getMatchSignals(profile, job);
  const technicalProfile = hasTechnicalProfile(profile);
  const engineeringJob = /engineer|engineering|robotics|automation|software|developer|mechanical|electrical|firmware|controls|embedded|cad|manufacturing|mechatronics/i.test(
    `${job.title} ${job.description}`,
  );
  const educationServiceJob = /teacher|elementary|special education|special needs|school aide|paraprofessional|counselor|childcare|instructional assistant|classroom/i.test(
    `${job.title} ${job.description}`,
  );
  const technicalOverlap = countTechnicalOverlap(profile, job);
  const yearsRequired = job.yearsExperienceRequiredMin;
  const experienceGap =
    typeof yearsRequired === "number" && yearsRequired > profile.yearsOfExperience ? yearsRequired - profile.yearsOfExperience : 0;
  const cautionFlags: string[] = [];
  const missingRequiredSkillsCount = missingSkills.length;
  const leadershipRequirement = leadershipRequirementLevel(job);
  const leadershipGap = leadershipRequirement !== "none" && !hasMeaningfulLeadershipExperience(profile);
  const domainGap = !hasRelevantDomainMatch(profile, job);
  const bachelorsRequired = requiresBachelors(job);
  const educationGap = bachelorsRequired && !hasCompletedBachelors(profile);

  let score = 24;
  score += Math.min(32, matchedSkills.length * 8);
  score += categoryMatch ? 9 : 0;
  score += titleMatch ? 10 : 0;
  score += industryMatch ? 6 : 0;
  score += keywordTitleMatch ? 10 : 0;
  score += locationScore(profile.location, job.location, requestedLocation);
  score += job.salaryText || typeof job.salaryMin === "number" ? 5 : 2;

  if (technicalProfile) {
    if (engineeringJob) score += 22;
    if (technicalOverlap > 0) score += Math.min(14, technicalOverlap * 4);
    if (!engineeringJob) score -= 18;
    if (technicalOverlap === 0) score -= 12;
    if (educationServiceJob) score -= 34;
  }

  if (missingRequiredSkillsCount >= 5) score -= 22;
  else if (missingRequiredSkillsCount >= 3) score -= 14;
  else if (missingRequiredSkillsCount >= 1) score -= 6;

  if (leadershipRequirement === "high" && leadershipGap) score -= 28;
  else if (leadershipRequirement === "medium" && leadershipGap) score -= 16;

  if (domainGap) score -= 14;
  if (educationGap) score -= 18;

  if (job.experienceLevel === "entry" && profile.yearsOfExperience <= 3) score += 4;
  if (job.experienceLevel === "mid" && profile.yearsOfExperience >= 3) score += 4;
  if (experienceGap >= 4) score -= 34;
  else if (experienceGap >= 2) score -= 22;
  else if (experienceGap === 1) score -= 10;

  if (typeof yearsRequired === "number" && experienceGap > 0) {
    cautionFlags.push(
      `The posting asks for ${yearsRequired}+ years of experience, while your resume currently suggests about ${profile.yearsOfExperience} years.`,
    );
  }

  if (missingRequiredSkillsCount >= 3) {
    cautionFlags.push(
      `Several listed requirements are still missing from your resume, including ${missingSkills.slice(0, 3).join(", ")}.`,
    );
  }

  if (leadershipRequirement === "high" && leadershipGap) {
    cautionFlags.push("This role expects established leadership or people-management experience that your resume does not clearly show yet.");
  } else if (leadershipRequirement === "medium" && leadershipGap) {
    cautionFlags.push("This role appears to expect management or team-lead experience that is not obvious on your resume.");
  }

  if (domainGap) {
    cautionFlags.push("This job prefers industry background such as FinTech, payments, POS, or eCommerce, which is not a clear match with your resume.");
  }

  if (educationGap) {
    cautionFlags.push("This role requires a completed bachelor’s degree, and your resume currently reads more like a degree in progress.");
  }

  let matchScore = Math.max(8, Math.min(98, score));

  if (experienceGap >= 4) {
    matchScore = Math.min(matchScore, 54);
  } else if (experienceGap >= 2) {
    matchScore = Math.min(matchScore, 64);
  } else if (experienceGap === 1) {
    matchScore = Math.min(matchScore, 74);
  }

  if (missingRequiredSkillsCount >= 5) {
    matchScore = Math.min(matchScore, 58);
  } else if (missingRequiredSkillsCount >= 3) {
    matchScore = Math.min(matchScore, 70);
  }

  if (leadershipRequirement === "high" && leadershipGap) {
    matchScore = Math.min(matchScore, 42);
  } else if (leadershipRequirement === "medium" && leadershipGap) {
    matchScore = Math.min(matchScore, 60);
  }

  if (domainGap) {
    matchScore = Math.min(matchScore, 68);
  }

  if (educationGap) {
    matchScore = Math.min(matchScore, 62);
  }

  if (experienceGap >= 2 && missingRequiredSkillsCount >= 3) {
    matchScore = Math.min(matchScore, 48);
  }

  if ((experienceGap >= 2 || leadershipGap || educationGap) && domainGap) {
    matchScore = Math.min(matchScore, 40);
  }

  const shouldApply = matchScore >= 76 && experienceGap < 2 && !leadershipGap && !domainGap && !educationGap;

  return {
    matchScore,
    matchReason: `This role matches because it lines up with ${summarizeReasons(profile, matchedSkills, job)}.`,
    matchedSkills,
    missingSkills,
    shouldApply,
    suggestedKeywords: [...new Set([...matchedSkills, ...missingSkills, job.title])].slice(0, 6),
    recommendation: shouldApply
      ? "This looks like a good job to apply for."
      : experienceGap >= 2 || leadershipGap || domainGap || educationGap
        ? "This one is a stretch because the listed experience requirement is meaningfully above your current resume."
        : "Review this one carefully. It may still be worth applying if the location, pay, or employer fit your goals.",
    cautionFlags,
  };
}

function summarizeReasons(profile: ResumeProfile, matchedSkills: string[], job: JobListing) {
  const reasons = [
    matchedSkills.length > 0 ? `your ${matchedSkills.slice(0, 3).join(", ")} experience` : "",
    profile.possibleJobCategories[0] ? `your ${profile.possibleJobCategories[0].toLowerCase()} background` : "",
    profile.industries[0] ? `your work in ${profile.industries[0].toLowerCase()} settings` : "",
    job.remoteType !== "unknown" ? `${job.remoteType} work preferences` : "",
  ].filter(Boolean);

  return reasons.slice(0, 3).join(", ");
}

export function buildImprovementSuggestion(profile: ResumeProfile, job: RankedJobResult): ResumeImprovementSuggestion {
  const keywordsToAdd = job.missingSkills.slice(0, 5);
  const skillsToHighlight = job.matchedSkills.slice(0, 5);

  return {
    keywordsToAdd,
    skillsToHighlight,
    betterBulletPoints: [
      `Supported ${job.company} style workflows using ${skillsToHighlight[0] ?? "customer service"} and clear communication.`,
      `Handled fast-moving scheduling, documentation, and follow-up tasks while keeping records accurate.`,
      `Worked with clients, families, patients, or internal teams to solve problems quickly and professionally.`,
    ],
    summarySuggestion: `Professional support specialist with ${profile.yearsOfExperience}+ years of experience in ${profile.possibleJobCategories.slice(0, 2).join(" and ").toLowerCase()} work, known for ${profile.strengths.slice(0, 2).join(" and ").toLowerCase()}.`,
    coverLetterStarter: `I am interested in the ${job.title} role at ${job.company} because it closely matches my experience with ${job.matchedSkills.slice(0, 3).join(", ")} and my background supporting people-facing operations.`,
  };
}
