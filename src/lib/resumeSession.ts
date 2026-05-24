import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ResumeRecord } from "@/types/resume";

export const RESUME_SESSION_COOKIE = "resume_job_finder_session";

export type ResumeSessionData = {
  resumes: ResumeRecord[];
  activeResumeId: string;
};

const EMPTY_SESSION: ResumeSessionData = {
  resumes: [],
  activeResumeId: "",
};

const SESSION_DIR = path.join("/tmp", "resume-job-finder-sessions");

async function ensureSessionDir() {
  await mkdir(SESSION_DIR, { recursive: true });
}

function getSessionPath(sessionId: string) {
  return path.join(SESSION_DIR, `${sessionId}.json`);
}

export async function readResumeSession(sessionId: string): Promise<ResumeSessionData> {
  if (!sessionId) return EMPTY_SESSION;

  try {
    await ensureSessionDir();
    const raw = await readFile(getSessionPath(sessionId), "utf8");
    const parsed = JSON.parse(raw) as Partial<ResumeSessionData>;

    return {
      resumes: Array.isArray(parsed.resumes) ? parsed.resumes : [],
      activeResumeId: typeof parsed.activeResumeId === "string" ? parsed.activeResumeId : "",
    };
  } catch {
    return EMPTY_SESSION;
  }
}

export async function writeResumeSession(sessionId: string, data: ResumeSessionData) {
  await ensureSessionDir();
  await writeFile(getSessionPath(sessionId), JSON.stringify(data, null, 2), "utf8");
}
