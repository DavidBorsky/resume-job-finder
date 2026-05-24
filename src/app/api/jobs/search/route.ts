import { NextResponse } from "next/server";
import { hasConfiguredJobSources, searchJobs } from "@/lib/jobSearch";
import type { SearchRequest } from "@/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SearchRequest;

    if (!body.resumeProfile || !body.resumeId) {
      return NextResponse.json({ error: "Please select a resume before searching for jobs." }, { status: 400 });
    }

    if (!body.filters?.location) {
      return NextResponse.json({ error: "Please choose a location before searching for jobs." }, { status: 400 });
    }

    if (!hasConfiguredJobSources()) {
      return NextResponse.json(
        {
          error:
            "Live job sources are not configured yet. Add Adzuna, USAJOBS, Greenhouse, or Lever provider settings in .env.local, or temporarily enable the mock provider while you finish setup.",
        },
        { status: 503 },
      );
    }

    const results = await searchJobs(body);

    if (results.length === 0) {
      return NextResponse.json(
        { error: "No matching jobs were found yet. Try widening the location radius or changing the job type." },
        { status: 404 },
      );
    }

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "The job search provider is unavailable right now. Please try again shortly." }, { status: 500 });
  }
}
