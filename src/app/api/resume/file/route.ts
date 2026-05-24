import { NextResponse } from "next/server";
import { readUploadedResumeFile } from "@/lib/resumeFiles";
import { RESUME_SESSION_COOKIE, readResumeSession } from "@/lib/resumeSession";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const resumeId = url.searchParams.get("resumeId") ?? "";
  const cookieHeader = request.headers.get("cookie") ?? "";
  const sessionId =
    cookieHeader
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${RESUME_SESSION_COOKIE}=`))
      ?.split("=")[1] ?? "";

  if (!sessionId || !resumeId) {
    return new NextResponse("Not found", { status: 404 });
  }

  const session = await readResumeSession(sessionId);
  const resume = session.resumes.find((entry) => entry.id === resumeId);

  if (!resume?.storedFileId) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const fileBuffer = await readUploadedResumeFile(resume.storedFileId);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": resume.originalMimeType || "application/octet-stream",
        "Content-Disposition": `inline; filename="${encodeURIComponent(resume.fileName)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
