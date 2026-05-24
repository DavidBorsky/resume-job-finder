import { cookies } from "next/headers";
import { ResumeUploader } from "@/components/ResumeUploader";
import { ResumeSessionBridge } from "@/components/ResumeSessionBridge";
import { RESUME_SESSION_COOKIE, readResumeSession } from "@/lib/resumeSession";

type UploadPageProps = {
  searchParams?: Promise<{
    uploaded?: string;
    error?: string;
  }>;
};

export default async function UploadPage({ searchParams }: UploadPageProps) {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(RESUME_SESSION_COOKIE)?.value ?? "";
  const session = await readResumeSession(sessionId);
  const resolvedSearchParams = (await searchParams) ?? {};
  const uploadedCount = Number.parseInt(resolvedSearchParams.uploaded ?? "", 10);

  return (
    <div className="container-shell py-12">
      <div className="max-w-3xl">
        <p className="eyebrow">Resume Upload</p>
        <h1 className="section-title mt-5">Upload, review, and choose the resume you want driving your search.</h1>
        <p className="mt-4 text-lg text-slate-600">
          The app reads the file, builds a resume profile, and keeps the original document visible so you can confirm what the site is actually using.
        </p>
      </div>
      <div className="mt-8 grid gap-3 lg:grid-cols-3">
        {[
          {
            title: "1. Upload the file",
            text: "PDF, DOCX, TXT, JPG, JPEG, and PNG are supported.",
          },
          {
            title: "2. Review what we read",
            text: "Check the extracted text, summary, and original-file preview side by side.",
          },
          {
            title: "3. Choose the resume",
            text: "Set the version you want to use before opening the job search page.",
          },
        ].map((step) => (
          <div key={step.title} className="stat-card">
            <p className="text-sm font-semibold text-slate-950">{step.title}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{step.text}</p>
          </div>
        ))}
      </div>
      <ResumeSessionBridge resumes={session.resumes} activeResumeId={session.activeResumeId} />
      <div className="mt-8">
        <ResumeUploader
          resumes={session.resumes}
          activeResumeId={session.activeResumeId}
          uploadedCount={Number.isNaN(uploadedCount) ? undefined : uploadedCount}
          errorCode={resolvedSearchParams.error}
        />
      </div>
    </div>
  );
}
