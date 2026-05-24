import { CoverLetterStudio } from "@/components/platform/cover-letter-studio";
import { PageShell } from "@/components/platform/page-shell";

export default function CoverLetterPage() {
  return (
    <PageShell
      eyebrow="Cover Letters"
      title="Generate polished cover letters from the same resume intelligence."
      description="Build internship-specific letters quickly while keeping technical experience and motivation crisp and credible."
    >
      <CoverLetterStudio />
    </PageShell>
  );
}
