import { sampleAnalysis } from "@/data/mock";
import type { ResumeAnalysis } from "@/types";
import { percentageFromText, tokenize } from "@/lib/utils";

const knownSkills = [
  "react",
  "next",
  "typescript",
  "python",
  "c++",
  "ros2",
  "opencv",
  "linux",
  "testing",
  "firmware",
  "embedded",
  "simulation",
  "gazebo",
  "communication",
  "leadership",
  "sql",
];

export function buildResumeAnalysis(resumeText: string, jobDescription: string): ResumeAnalysis {
  const matchScore = percentageFromText(resumeText, jobDescription);
  const jobTokens = new Set(tokenize(jobDescription));
  const suggestedSkills = knownSkills
    .filter((skill) => jobTokens.has(skill))
    .map((skill) => skill.toUpperCase())
    .slice(0, 6);

  return {
    ...sampleAnalysis,
    matchScore,
    suggestedSkills: suggestedSkills.length > 0 ? suggestedSkills : sampleAnalysis.suggestedSkills,
    improvedSummary: `Match-ready summary for the role: ${jobDescription.slice(0, 110).trim()}...`,
  };
}

export function buildCoverLetter(company: string, role: string, resumeHighlights: string[]) {
  const highlights = resumeHighlights.length > 0 ? resumeHighlights : sampleAnalysis.rewrittenBullets;

  return `Dear ${company} Hiring Team,

I am excited to apply for the ${role} role. My background combines student engineering work with practical delivery across software, systems integration, and project execution.

Recently, I have focused on work that maps closely to your needs:
- ${highlights[0]}
- ${highlights[1]}
- ${highlights[2]}

I am especially motivated by internship environments where I can contribute quickly, learn from strong engineering teams, and bring a hands-on mindset to building reliable systems.

Thank you for your time and consideration.

Sincerely,
Your Name`;
}
