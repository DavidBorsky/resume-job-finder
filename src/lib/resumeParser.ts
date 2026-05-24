import type { ResumeEducation, ResumeProfile, ResumeWorkExperience } from "@/types/resume";

const SKILL_KEYWORDS = [
  "python",
  "c++",
  "c",
  "javascript",
  "matlab",
  "customer service",
  "scheduling",
  "microsoft office",
  "excel",
  "word",
  "outlook",
  "google workspace",
  "data entry",
  "calendar management",
  "reception",
  "phone support",
  "administrative support",
  "communication",
  "organization",
  "billing",
  "medical records",
  "front desk",
  "childcare",
  "teaching",
  "case management",
  "salesforce",
  "crm",
  "quickbooks",
  "patient scheduling",
  "multitasking",
  "conflict resolution",
  "solidworks",
  "autocad",
  "arduino",
  "raspberry pi",
  "ros",
  "robotics",
  "engineering",
  "3d printing",
  "pid",
  "odometry",
  "pure pursuit",
  "ramsete",
  "autonomous navigation",
];

const TOOL_KEYWORDS = [
  "python",
  "c++",
  "javascript",
  "matlab",
  "microsoft office",
  "excel",
  "word",
  "outlook",
  "google workspace",
  "salesforce",
  "quickbooks",
  "slack",
  "zoom",
  "teams",
  "solidworks",
  "autocad",
  "arduino",
  "raspberry pi",
  "ros",
  "3d printing",
];

const CERTIFICATION_KEYWORDS = [
  "cpr",
  "aed",
  "first aid",
  "cna",
  "cma",
  "notary",
  "teacher certification",
  "paraprofessional certification",
];

const INDUSTRY_KEYWORDS = [
  "engineering",
  "robotics",
  "software",
  "technology",
  "healthcare",
  "education",
  "nonprofit",
  "customer service",
  "administration",
  "childcare",
  "school",
  "medical office",
];

const CATEGORY_RULES: Array<{ category: string; keywords: string[] }> = [
  { category: "Engineering", keywords: ["engineering", "robot", "cad", "mechanical", "electrical", "design"] },
  { category: "Robotics", keywords: ["robotics", "arduino", "raspberry pi", "ros", "autonomous", "odometry"] },
  { category: "Software", keywords: ["python", "javascript", "c++", "matlab", "software", "web-based"] },
  { category: "Administrative", keywords: ["administrative", "office", "assistant", "reception", "calendar"] },
  { category: "Customer Service", keywords: ["customer service", "phone", "front desk", "support"] },
  { category: "Healthcare", keywords: ["medical", "patient", "healthcare", "clinic", "hospital"] },
  { category: "Education", keywords: ["school", "teacher", "student", "childcare", "classroom"] },
  { category: "Nonprofit", keywords: ["nonprofit", "community", "outreach", "family services"] },
];

const DECORATIVE_LINES = new Set([
  "about me",
  "skills summary",
  "other",
  "references",
  "education",
  "work experience",
  "contact me",
  "accomplishments",
  "problem solving",
  "teamwork",
  "creativity",
  "leadership",
  "communication",
  "designing",
  "coming soon",
  "trainable",
  "work ethic",
  "fast learner",
  "kind",
]);

function uniqueNormalized(items: string[]) {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

function pickFirstMatch(text: string, regex: RegExp) {
  const match = text.match(regex);
  return match?.[0]?.trim() ?? "";
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasWholePhrase(text: string, phrase: string) {
  return new RegExp(`\\b${escapeRegex(phrase)}\\b`, "i").test(text);
}

function removeReferencesSection(text: string) {
  return text.replace(/\bReferences\b[\s\S]*$/i, "").trim();
}

function isLikelyDecorativeLine(line: string) {
  const lowered = line.toLowerCase().trim();
  if (!lowered) return true;
  if (DECORATIVE_LINES.has(lowered)) return true;
  if (/^\d+%$/.test(lowered)) return true;
  if (/^[—-].+/.test(lowered)) return true;
  if (/^[A-Z\s]{8,}$/.test(line) && !/@/.test(line)) return true;
  return false;
}

function cleanLines(text: string) {
  return text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .filter((line) => !isLikelyDecorativeLine(line));
}

function countKeywordHits(text: string, keywords: string[]) {
  return keywords.reduce((count, keyword) => count + Number(hasWholePhrase(text, keyword)), 0);
}

function inferCategories(loweredText: string) {
  const categoryScores = CATEGORY_RULES.map((rule) => ({
    category: rule.category,
    score: countKeywordHits(loweredText, rule.keywords),
  }));

  const technicalScore = categoryScores
    .filter((entry) => ["Engineering", "Robotics", "Software"].includes(entry.category))
    .reduce((sum, entry) => sum + entry.score, 0);

  return categoryScores
    .filter((entry) => entry.score > 0)
    .filter((entry) => {
      if (!technicalScore) return true;
      if (["Engineering", "Robotics", "Software"].includes(entry.category)) return true;
      return entry.score >= 2 && entry.score >= technicalScore - 2;
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.category);
}

function inferIndustries(loweredText: string) {
  const detected = uniqueNormalized(INDUSTRY_KEYWORDS.filter((industry) => hasWholePhrase(loweredText, industry)).map(titleCase));
  const hasTechnicalFocus = ["engineering", "robotics", "software", "technology"].some((industry) => hasWholePhrase(loweredText, industry));

  if (!hasTechnicalFocus) return detected;

  return detected.filter((industry) => !["Education", "Customer Service", "Administration", "Childcare"].includes(industry));
}

function parseName(lines: string[]) {
  const directMatch =
    lines.find((line) => /^[A-Z][a-z]+(?:[-'][A-Z][a-z]+)?\s+[A-Z][a-z]+(?:[-'][A-Z][a-z]+)?$/.test(line)) ?? "";
  if (directMatch) return directMatch;

  const emailIndex = lines.findIndex((line) => /@/.test(line));
  if (emailIndex > 0) {
    const nearby = lines.slice(Math.max(0, emailIndex - 3), emailIndex);
    const nearbyMatch = nearby.find((line) => /^[A-Z][a-z]+(?:[-'][A-Z][a-z]+)?\s+[A-Z][a-z]+(?:[-'][A-Z][a-z]+)?$/.test(line));
    if (nearbyMatch) return nearbyMatch;
  }

  return "";
}

function parseJobTitles(lines: string[]) {
  const titleHints = [
    "engineer",
    "developer",
    "robotics",
    "driver",
    "supervisor",
    "counselor",
    "assistant",
    "principal",
    "coordinator",
    "specialist",
    "representative",
    "receptionist",
    "scheduler",
    "associate",
    "manager",
    "clerk",
  ];

  return uniqueNormalized(
    lines
      .filter((line) => line.length < 80)
      .filter((line) => titleHints.some((hint) => hasWholePhrase(line, hint)))
      .filter((line) => !/@/.test(line))
      .slice(0, 8),
  );
}

function parseLocation(lines: string[]) {
  const locationLine = lines.find((line) => {
    if (line.length > 40 || /@|\d{3}[-.\s]?\d{3}/.test(line)) return false;
    if (/javascript|typescript|matlab|solidworks|autocad|python/i.test(line)) return false;
    return /^[A-Z][a-z]+(?:\s[A-Z][a-z]+)*,\s?[A-Z]{2}$/.test(line);
  });

  return locationLine ?? "Philadelphia / South Jersey";
}

function buildGeneratedSummary(profile: {
  education: ResumeEducation[];
  skills: string[];
  tools: string[];
  possibleJobCategories: string[];
  yearsOfExperience: number;
  industries: string[];
}) {
  const educationText = profile.education.map((entry) => `${entry.school} ${entry.degree} ${entry.field ?? ""}`).join(" ");
  const loweredEducation = educationText.toLowerCase();
  const technicalFocus =
    /robotics|engineering|mathematics|physics|software/.test(loweredEducation) ||
    profile.possibleJobCategories.some((category) => ["Engineering", "Robotics", "Software"].includes(category));

  if (technicalFocus) {
    const topTechnicalSkills = [...profile.skills, ...profile.tools]
      .filter((item) =>
        ["Python", "C++", "JavaScript", "MATLAB", "SolidWorks", "AutoCAD", "Arduino", "Raspberry Pi", "ROS", "3D Printing"].includes(
          item,
        ),
      )
      .slice(0, 5);

    const skillPhrase = topTechnicalSkills.length > 0 ? topTechnicalSkills.join(", ") : "robotics, software, and hardware tools";
    return `Robotics engineering student with hands-on experience in ${skillPhrase}, plus project and team experience building autonomous systems and competition robots.`;
  }

  const topCategories = profile.possibleJobCategories.slice(0, 2).join(" and ").toLowerCase();
  const topSkills = profile.skills.slice(0, 4).join(", ");
  return `Professional candidate with ${profile.yearsOfExperience}+ years of experience across ${topCategories || "people-facing support work"}, with strengths in ${topSkills || "communication and organization"}.`;
}

function parseEducation(lines: string[]): ResumeEducation[] {
  return lines
    .filter((line) =>
      ["university", "college", "high school", "bachelor", "associate", "certificate"].some((token) =>
        hasWholePhrase(line, token),
      ),
    )
    .filter((line) => !/\d{2,}/.test(line))
    .slice(0, 4)
    .map((line) => ({
      school: line.trim(),
      degree: line.trim(),
    }));
}

function parseExperienceLines(lines: string[]): ResumeWorkExperience[] {
  const dateRegex = /(20\d{2}|19\d{2})/g;

  return lines
    .filter((line) => line.length > 20 && line.length < 160)
    .filter((line) => !/@/.test(line))
    .filter((line) => !/\b(road|drive|blvd|boulevard|route|township|nj \d{5})\b/i.test(line))
    .filter((line) => dateRegex.test(line) || /\b(assistant|coordinator|representative|reception|specialist|teacher|scheduler|camp|volunteer)\b/i.test(line))
    .slice(0, 5)
    .map((line, index) => ({
      company: `Employer ${index + 1}`,
      title: line.split("-")[0]?.trim() || line.trim(),
      summary: line.trim(),
    }));
}

function parseYearsOfExperience(text: string) {
  const explicit = text.match(/(\d+)\+?\s+years? of experience/i);
  if (explicit) return Number(explicit[1]);

  const normalized = text.replace(/\r/g, " ");
  const currentYear = new Date().getFullYear();
  const isCurrentStudent =
    /expected\s+(?:may|june|august|december|spring|summer|fall|winter)?\s*20\d{2}/i.test(normalized) ||
    /b\.?s\.?|bachelor|university|college/i.test(normalized) && /expected/i.test(normalized);

  const dateRangeMatches = [...normalized.matchAll(/\b(20\d{2}|19\d{2})\s*(?:-|–|to)\s*(present|current|20\d{2}|19\d{2})\b/gi)];
  const durations = dateRangeMatches
    .map((match) => {
      const start = Number(match[1]);
      const end = /present|current/i.test(match[2]) ? currentYear : Number(match[2]);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 0;
      return Math.max(0, end - start);
    })
    .filter((duration) => duration > 0 && duration <= 8);

  if (durations.length > 0) {
    const inferred = Math.max(...durations);
    return isCurrentStudent ? Math.min(2, Math.max(1, inferred)) : Math.max(1, Math.min(12, inferred));
  }

  if (isCurrentStudent) return 1;

  return 1;
}

export function buildResumeProfile(text: string): ResumeProfile {
  const normalizedText = removeReferencesSection(text.replace(/\r/g, ""));
  const lowered = normalizedText.toLowerCase();
  const lines = cleanLines(normalizedText);
  const skills = uniqueNormalized(SKILL_KEYWORDS.filter((skill) => hasWholePhrase(lowered, skill)).map(titleCase));
  const tools = uniqueNormalized(TOOL_KEYWORDS.filter((tool) => hasWholePhrase(lowered, tool)).map(titleCase));
  const certifications = uniqueNormalized(
    CERTIFICATION_KEYWORDS.filter((certification) => hasWholePhrase(lowered, certification)).map(titleCase),
  );
  const industries = inferIndustries(lowered);
  const possibleJobCategories = inferCategories(lowered);
  const workExperience = parseExperienceLines(lines);
  const pastJobTitles = parseJobTitles(lines);
  const strengths = uniqueNormalized([
    skills.includes("Customer Service") ? "Strong customer communication" : "",
    skills.includes("Scheduling") ? "Comfortable managing schedules and calendars" : "",
    tools.length > 0 ? "Uses common office software confidently" : "",
    industries.includes("Healthcare") ? "Experience working in sensitive people-first environments" : "",
    industries.includes("Education") ? "Understands school and family-facing workflows" : "",
    industries.includes("Engineering") || industries.includes("Robotics") ? "Hands-on technical project and build experience" : "",
    skills.includes("Python") || skills.includes("C++") ? "Comfortable learning and applying technical tools quickly" : "",
  ]).slice(0, 5);

  const keywords = uniqueNormalized(
    lines
      .join(" ")
      .split(/[^a-zA-Z0-9+#/. -]+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 3),
  ).slice(0, 25);

  const summarySource = buildGeneratedSummary({
    education: parseEducation(lines),
    skills,
    tools,
    possibleJobCategories,
    yearsOfExperience: parseYearsOfExperience(normalizedText),
    industries,
  });

  return {
    name: parseName(lines),
    email: pickFirstMatch(normalizedText, /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i),
    phone: pickFirstMatch(normalizedText, /(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?){2}\d{4}/),
    location: parseLocation(lines),
    summary: summarySource.slice(0, 260),
    workExperience,
    pastJobTitles,
    skills,
    education: parseEducation(lines),
    certifications,
    industries,
    yearsOfExperience: parseYearsOfExperience(normalizedText),
    keywords,
    tools,
    strengths,
    possibleJobCategories,
  };
}

function titleCase(value: string) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}
