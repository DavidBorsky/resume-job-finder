import { PageShell } from "@/components/platform/page-shell";
import { UploadWorkbench } from "@/components/platform/upload-workbench";

export default function ResumeUploadPage() {
  return (
    <PageShell
      eyebrow="Resume Upload"
      title="Upload, scan, and improve resumes for each internship target."
      description="Use a drag-and-drop workflow to upload PDFs, compare against job descriptions, and export ATS-ready improvements."
    >
      <UploadWorkbench />
    </PageShell>
  );
}
