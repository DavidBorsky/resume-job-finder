import { NextResponse } from "next/server";
import { buildAppUrl } from "@/lib/requestUrl";
import { saveUploadedResumeFile } from "@/lib/resumeFiles";
import { parseResumeFile } from "@/lib/serverResumeParser";
import { RESUME_SESSION_COOKIE, readResumeSession, writeResumeSession } from "@/lib/resumeSession";
import type { ResumeRecord } from "@/types/resume";

export async function POST(request: Request) {
  const formData = await request.formData();
  const files = formData.getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0);
  const redirectUrl = buildAppUrl(request, "/upload");

  if (files.length === 0) {
    redirectUrl.searchParams.set("error", "missing-files");
    return NextResponse.redirect(redirectUrl, { status: 303 });
  }

  const cookieHeader = request.headers.get("cookie") ?? "";
  const existingSessionId =
    cookieHeader
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${RESUME_SESSION_COOKIE}=`))
      ?.split("=")[1] ?? "";
  const sessionId = existingSessionId || crypto.randomUUID();
  const existingSession = await readResumeSession(sessionId);

  try {
    const newRecords: ResumeRecord[] = [];

    for (const file of files) {
      const resumeId = crypto.randomUUID();
      const storedFileId = crypto.randomUUID();
      await saveUploadedResumeFile(storedFileId, file);
      const parsed = await parseResumeFile(file);
      newRecords.push({
        id: resumeId,
        fileName: file.name,
        fileType: file.type || file.name.split(".").pop() || "unknown",
        originalMimeType: file.type || getMimeTypeFromName(file.name),
        storedFileId,
        extractedText: parsed.extractedText,
        parsedProfile: parsed.parsedProfile,
        createdAt: new Date().toISOString(),
        isPrimary: false,
      });
    }

    const resumes = [...newRecords, ...existingSession.resumes].map((resume, index) => ({
      ...resume,
      isPrimary: index === 0,
    }));
    const activeResumeId = newRecords[0]?.id ?? existingSession.activeResumeId ?? resumes[0]?.id ?? "";

    await writeResumeSession(sessionId, {
      resumes,
      activeResumeId,
    });

    redirectUrl.searchParams.set("uploaded", `${newRecords.length}`);
    const response = NextResponse.redirect(redirectUrl, { status: 303 });
    response.cookies.set(RESUME_SESSION_COOKIE, sessionId, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    redirectUrl.searchParams.set("error", "upload-failed");
    return NextResponse.redirect(redirectUrl, { status: 303 });
  }
}

function getMimeTypeFromName(fileName: string) {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".txt")) return "text/plain; charset=utf-8";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (lower.endsWith(".doc")) return "application/msword";

  return "application/octet-stream";
}
