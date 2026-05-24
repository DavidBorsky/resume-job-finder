export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function percentageFromText(resumeText: string, jobDescription: string) {
  const resumeTokens = new Set(tokenize(resumeText));
  const jobTokens = tokenize(jobDescription);
  if (jobTokens.length === 0) return 0;
  const matched = jobTokens.filter((token) => resumeTokens.has(token)).length;
  return Math.min(98, Math.max(32, Math.round((matched / jobTokens.length) * 100)));
}

export function tokenize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9+\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2);
}
