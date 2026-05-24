import { cookies } from "next/headers";
import { JobsClient } from "@/components/JobsClient";
import { ResumeSessionBridge } from "@/components/ResumeSessionBridge";
import { RESUME_SESSION_COOKIE, readResumeSession } from "@/lib/resumeSession";

export default async function JobsPage() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(RESUME_SESSION_COOKIE)?.value ?? "";
  const session = await readResumeSession(sessionId);
  const activeResume = session.resumes.find((resume) => resume.id === session.activeResumeId) ?? session.resumes[0] ?? null;

  return (
    <>
      <ResumeSessionBridge resumes={session.resumes} activeResumeId={session.activeResumeId} />
      <JobsClient initialResume={activeResume} />
    </>
  );
}
