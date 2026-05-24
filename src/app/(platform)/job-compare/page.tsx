import { CompareForm } from "@/components/platform/compare-form";
import { PageShell } from "@/components/platform/page-shell";

export default function JobComparePage() {
  return (
    <PageShell
      eyebrow="Job Comparison"
      title="See exactly how a resume maps to a specific internship description."
      description="Score fit, identify missing keywords, improve bullet wording, and produce stronger project summaries for recruiter review."
    >
      <CompareForm />
    </PageShell>
  );
}
