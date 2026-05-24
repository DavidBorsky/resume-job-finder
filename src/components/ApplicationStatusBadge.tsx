import type { TrackerStatus } from "@/types/match";

const styles: Record<TrackerStatus, string> = {
  Found: "border-slate-200 bg-slate-50 text-slate-700",
  Saved: "border-blue-200 bg-blue-50 text-blue-700",
  Applied: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "Follow-up": "border-amber-200 bg-amber-50 text-amber-700",
  Interview: "border-indigo-200 bg-indigo-50 text-indigo-700",
  Rejected: "border-rose-200 bg-rose-50 text-rose-700",
  Offer: "border-teal-200 bg-teal-50 text-teal-700",
  "Not interested": "border-slate-200 bg-slate-100 text-slate-600",
};

type ApplicationStatusBadgeProps = {
  status: TrackerStatus;
};

export function ApplicationStatusBadge({ status }: ApplicationStatusBadgeProps) {
  return <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${styles[status]}`}>{status}</span>;
}
