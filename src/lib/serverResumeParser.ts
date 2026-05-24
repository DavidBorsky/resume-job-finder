import mammoth from "mammoth";
import pdf from "pdf-parse";
import { buildResumeProfile } from "@/lib/resumeParser";
import type { ResumeParseResult } from "@/types/resume";

const IMAGE_OCR_TIMEOUT_MS = 18000;

async function readImageTextWithOcr(buffer: Buffer) {
  const { createWorker, PSM } = await import("tesseract.js");
  const worker = await createWorker("eng");

  try {
    await worker.setParameters({
      preserve_interword_spaces: "1",
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    });

    const {
      data: { text },
    } = await worker.recognize(buffer);
    return text;
  } finally {
    await worker.terminate();
  }
}

function isImageFile(fileName: string) {
  return fileName.endsWith(".jpg") || fileName.endsWith(".jpeg") || fileName.endsWith(".png");
}

async function readImageTextWithTimeout(buffer: Buffer) {
  return Promise.race([
    readImageTextWithOcr(buffer),
    new Promise<string>((_, reject) => {
      setTimeout(() => reject(new Error("Image OCR timed out")), IMAGE_OCR_TIMEOUT_MS);
    }),
  ]);
}

function buildImageFallbackResult(): ResumeParseResult {
  const fallbackText =
    "Image resume uploaded. The original file preview is available, but we could not extract enough text from the picture to build a strong job-search profile. For the best results, upload a PDF, DOCX, or TXT resume, or try a clearer image.";

  return {
    extractedText: fallbackText,
    parsedProfile: {
      name: "",
      email: "",
      phone: "",
      location: "Philadelphia / South Jersey",
      summary:
        "The original image resume was saved successfully, but we could not extract enough text from the picture to build a strong search profile. You can still preview the uploaded file here.",
      workExperience: [],
      pastJobTitles: [],
      skills: [],
      education: [],
      certifications: [],
      industries: [],
      yearsOfExperience: 0,
      keywords: [],
      tools: [],
      strengths: [],
      possibleJobCategories: [],
    },
  };
}

async function readResumeText(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith(".txt")) {
    return buffer.toString("utf8");
  }

  if (fileName.endsWith(".pdf")) {
    const parsed = await pdf(buffer);
    return parsed.text;
  }

  if (fileName.endsWith(".docx") || fileName.endsWith(".doc")) {
    const parsed = await mammoth.extractRawText({ buffer });
    return parsed.value;
  }

  if (isImageFile(fileName)) {
    return readImageTextWithTimeout(buffer);
  }

  throw new Error("We could not read this resume. Please try uploading a PDF, DOCX, TXT, JPG, JPEG, or PNG file.");
}

export async function parseResumeFile(file: File): Promise<ResumeParseResult> {
  const fileName = file.name.toLowerCase();

  try {
    const extractedText = (await readResumeText(file)).replace(/\u0000/g, " ").trim();

    if (!extractedText) {
      throw new Error("We could not read this resume. Please try uploading a clearer PDF, DOCX, TXT, JPG, JPEG, or PNG file.");
    }

    return {
      extractedText,
      parsedProfile: buildResumeProfile(extractedText),
    };
  } catch (error) {
    if (isImageFile(fileName)) {
      return buildImageFallbackResult();
    }

    throw error;
  }
}
