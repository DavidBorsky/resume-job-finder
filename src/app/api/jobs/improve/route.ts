import { NextResponse } from "next/server";
import { buildImprovementSuggestion } from "@/lib/jobMatcher";
import type { RankedJobResult } from "@/types";
import type { ResumeProfile } from "@/types/resume";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { job?: RankedJobResult; resumeProfile?: ResumeProfile };

    if (!body.job || !body.resumeProfile) {
      return NextResponse.json({ error: "We need both the resume and the job details to suggest improvements." }, { status: 400 });
    }

    const suggestion = buildImprovementSuggestion(body.resumeProfile, body.job);

    return NextResponse.json({ suggestion });
  } catch {
    return NextResponse.json({ error: "We could not build resume suggestions for this job yet." }, { status: 500 });
  }
}
