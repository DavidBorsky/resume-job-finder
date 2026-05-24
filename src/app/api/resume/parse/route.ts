import { NextResponse } from "next/server";
import { parseResumeFile } from "@/lib/serverResumeParser";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please upload a resume file before scanning." }, { status: 400 });
    }

    return NextResponse.json(await parseResumeFile(file));
  } catch (caughtError) {
    return NextResponse.json(
      {
        error:
          caughtError instanceof Error
            ? caughtError.message
            : "We could not read this resume. Please try uploading a PDF, DOCX, TXT, JPG, JPEG, or PNG file.",
      },
      { status: 500 },
    );
  }
}
