import type { JobListing } from "@/types/job";

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function getSalaryLabel(job: JobListing) {
  if (job.salaryText) return job.salaryText;
  if (typeof job.salaryMin === "number" && typeof job.salaryMax === "number") {
    return `${formatCurrency(job.salaryMin)} - ${formatCurrency(job.salaryMax)}`;
  }
  if (typeof job.salaryMin === "number") {
    return `${formatCurrency(job.salaryMin)}+`;
  }
  if (job.salaryEstimated) return job.salaryEstimated;
  return "Pay not listed";
}

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function sanitizeSalaryText(value: string) {
  return normalizeWhitespace(value)
    .replace(/\s*•\s*Offers Equity.*$/i, "")
    .replace(/\s*•\s*Cash Range.*$/i, "")
    .replace(/\s*•\s*Base.*$/i, "")
    .replace(/\s*This role.*$/i, "")
    .trim();
}

function extractCompactSalaryRange(value: string) {
  const normalized = sanitizeSalaryText(value);
  const explicitRangeMatch = normalized.match(/\$[\d,.]+(?:K|M)?\s*(?:-|–|to)\s*\$[\d,.]+(?:K|M)?(?:\s*(?:per|\/)\s*(?:hour|hr|year))?/i);
  if (explicitRangeMatch) {
    return explicitRangeMatch[0].replace(/\s+/g, " ").trim();
  }

  const explicitSingleMatch = normalized.match(/\$[\d,.]+(?:K|M)?(?:\+)?(?:\s*(?:per|\/)\s*(?:hour|hr|year))?/i);
  if (explicitSingleMatch) {
    return explicitSingleMatch[0].replace(/\s+/g, " ").trim();
  }

  return normalized;
}

export function getCompactSalaryLabel(job: JobListing) {
  if (job.salaryText) return extractCompactSalaryRange(job.salaryText);
  if (typeof job.salaryMin === "number" && typeof job.salaryMax === "number") {
    return `${formatCurrency(job.salaryMin)} - ${formatCurrency(job.salaryMax)}`;
  }
  if (typeof job.salaryMin === "number") {
    return `${formatCurrency(job.salaryMin)}+`;
  }
  if (job.salaryEstimated) {
    return extractCompactSalaryRange(job.salaryEstimated).replace(/^Estimated pay:\s*/i, "Est. ");
  }
  return "Pay not listed";
}

export function getSalarySupportText(job: JobListing) {
  if (job.salaryText) {
    const cleaned = sanitizeSalaryText(job.salaryText);
    return cleaned === getCompactSalaryLabel(job) ? "Official pay from the job source." : `Official pay from the source: ${cleaned}`;
  }

  if (typeof job.salaryMin === "number" || typeof job.salaryMax === "number") {
    return "Official pay from the job source.";
  }

  if (job.salaryEstimated) {
    return job.salaryEstimated;
  }

  return "Pay not listed by the source.";
}

function parseFirstEstimatedNumber(value: string) {
  const match = value.match(/\$([\d,]+)/);
  return match ? Number.parseInt(match[1].replace(/,/g, ""), 10) : 0;
}

export function getSalarySortValue(job: JobListing) {
  if (typeof job.salaryMax === "number") return job.salaryMax;
  if (typeof job.salaryMin === "number") return job.salaryMin;
  if (job.salaryEstimated) return parseFirstEstimatedNumber(job.salaryEstimated);
  return 0;
}

export function hasOfficialSalary(job: JobListing) {
  return Boolean(job.salaryText || typeof job.salaryMin === "number" || typeof job.salaryMax === "number");
}

export function estimateSalary(job: JobListing) {
  if (job.salaryText || typeof job.salaryMin === "number") return undefined;

  const title = job.title.toLowerCase();
  if (title.includes("reception")) return "Estimated pay: $18-$23/hour based on similar local listings.";
  if (title.includes("customer service")) return "Estimated pay: $17-$22/hour based on similar local listings.";
  if (title.includes("coordinator")) return "Estimated pay: $22-$30/hour based on similar local listings.";
  if (title.includes("assistant")) return "Estimated pay: $18-$25/hour based on similar local listings.";
  return "Estimated pay: $18-$24/hour based on similar local listings.";
}
