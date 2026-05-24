import { NextResponse } from "next/server";
import { buildAppUrl } from "@/lib/requestUrl";
import { RESUME_SESSION_COOKIE, readResumeSession, writeResumeSession } from "@/lib/resumeSession";

export async function POST(request: Request) {
  const formData = await request.formData();
  const resumeId = String(formData.get("resumeId") ?? "");
  const redirectUrl = buildAppUrl(request, "/upload");
  const cookieHeader = request.headers.get("cookie") ?? "";
  const sessionId =
    cookieHeader
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${RESUME_SESSION_COOKIE}=`))
      ?.split("=")[1] ?? "";

  if (!sessionId || !resumeId) {
    return NextResponse.redirect(redirectUrl, { status: 303 });
  }

  const session = await readResumeSession(sessionId);
  const resumes = session.resumes
    .filter((resume) => resume.id !== resumeId)
    .map((resume, index) => ({ ...resume, isPrimary: index === 0 }));
  const activeResumeId = resumes[0]?.id ?? "";

  await writeResumeSession(sessionId, {
    resumes,
    activeResumeId,
  });

  const response = NextResponse.redirect(redirectUrl, { status: 303 });
  response.cookies.set(RESUME_SESSION_COOKIE, sessionId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
