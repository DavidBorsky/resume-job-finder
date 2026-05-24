import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const FILE_DIR = path.join("/tmp", "resume-job-finder-files");

async function ensureFileDir() {
  await mkdir(FILE_DIR, { recursive: true });
}

function getStoredFilePath(storedFileId: string) {
  return path.join(FILE_DIR, storedFileId);
}

export async function saveUploadedResumeFile(storedFileId: string, file: File) {
  await ensureFileDir();
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(getStoredFilePath(storedFileId), buffer);
}

export async function readUploadedResumeFile(storedFileId: string) {
  await ensureFileDir();
  return readFile(getStoredFilePath(storedFileId));
}
