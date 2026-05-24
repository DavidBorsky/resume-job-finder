import { buildCoverLetter } from "@/lib/analysis";

export async function POST(request: Request) {
  const { company = "Hiring Team", role = "Intern" } = (await request.json()) as {
    company?: string;
    role?: string;
  };

  return Response.json({
    content: buildCoverLetter(company, role, []),
  });
}
