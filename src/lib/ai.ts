import OpenAI from "openai";
import type { RankedJobResult, ResumeImprovementSuggestion } from "@/types";
import type { ResumeProfile } from "@/types/resume";

let client: OpenAI | null = null;

function getClient() {
  if (!process.env.OPENAI_API_KEY) return null;
  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

export async function maybeExtractResumeTextFromImage(buffer: Buffer, mimeType: string) {
  const openai = getClient();
  if (!openai) return null;

  const dataUrl = `data:${mimeType};base64,${buffer.toString("base64")}`;
  const response = await openai.responses.create({
    model: process.env.OPENAI_VISION_MODEL ?? process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text: [
              "You extract resume text from uploaded images.",
              "Return only the visible text from the image.",
              "Keep line breaks where they help preserve resume structure.",
              "Do not add commentary, labels, or markdown.",
              "Do not invent text that is not visible.",
            ].join(" "),
          },
        ],
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: "Extract all visible resume text from this image as faithfully as possible.",
          },
          {
            type: "input_image",
            image_url: dataUrl,
            detail: "high",
          },
        ],
      },
    ],
  });

  const output = response.output_text.trim();
  return output || null;
}

export async function maybeGenerateImprovementSuggestions(
  profile: ResumeProfile,
  job: RankedJobResult,
): Promise<ResumeImprovementSuggestion | null> {
  const openai = getClient();
  if (!openai) return null;

  const response = await openai.responses.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
    input: [
      {
        role: "system",
        content:
          "You help job seekers tailor resumes honestly. Return compact JSON only. Never invent qualifications.",
      },
      {
        role: "user",
        content: JSON.stringify({ profile, job }),
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "resume_improvement",
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            keywordsToAdd: { type: "array", items: { type: "string" } },
            skillsToHighlight: { type: "array", items: { type: "string" } },
            betterBulletPoints: { type: "array", items: { type: "string" } },
            summarySuggestion: { type: "string" },
            coverLetterStarter: { type: "string" },
          },
          required: [
            "keywordsToAdd",
            "skillsToHighlight",
            "betterBulletPoints",
            "summarySuggestion",
            "coverLetterStarter",
          ],
        },
      },
    },
  });

  const output = response.output_text;
  return JSON.parse(output) as ResumeImprovementSuggestion;
}
