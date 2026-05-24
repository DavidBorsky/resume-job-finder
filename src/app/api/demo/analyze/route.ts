import { buildResumeAnalysis } from "@/lib/analysis";

export async function POST(request: Request) {
  const { resumeText = "", jobDescription = "" } = (await request.json()) as {
    resumeText?: string;
    jobDescription?: string;
  };

  const analysis = buildResumeAnalysis(resumeText, jobDescription);
  return Response.json(analysis);
}
