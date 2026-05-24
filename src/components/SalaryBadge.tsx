import type { JobListing } from "@/types/job";
import { getCompactSalaryLabel, hasOfficialSalary } from "@/lib/salaryUtils";

type SalaryBadgeProps = {
  job: JobListing;
};

export function SalaryBadge({ job }: SalaryBadgeProps) {
  const label = getCompactSalaryLabel(job);
  const hasOfficialPay = hasOfficialSalary(job);
  const hasEstimatedPay = !hasOfficialPay && Boolean(job.salaryEstimated);

  return (
    <div
      className={`inline-flex rounded-full border px-3 py-1 text-sm font-medium ${
        hasOfficialPay
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : hasEstimatedPay
            ? "border-amber-200 bg-amber-50 text-amber-700"
            : "border-slate-200 bg-slate-50 text-slate-600"
      }`}
    >
      {label}
    </div>
  );
}
