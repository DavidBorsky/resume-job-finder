import type { JobListing } from "@/types/job";

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function descriptionFingerprint(description: string) {
  return normalize(description).slice(0, 180);
}

export function deduplicateJobs(jobs: JobListing[]) {
  const seen = new Set<string>();

  return jobs.filter((job) => {
    const key = [
      normalize(job.title),
      normalize(job.company),
      normalize(job.location),
      normalize(job.sourceUrl),
      descriptionFingerprint(job.description),
    ].join("|");

    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
