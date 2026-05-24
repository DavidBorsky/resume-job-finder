import { MatchScore } from "@/components/MatchScore";
import { SalaryBadge } from "@/components/SalaryBadge";
import { mockJobs } from "@/lib/jobProviders/mockProvider";
import Link from "next/link";

export default function LandingPage() {
  const exampleJob = {
    ...mockJobs[0],
    matchScore: 84,
    matchReason:
      "This role matches your resume because it uses customer service, scheduling, communication, and office coordination experience.",
    matchedSkills: ["Customer Service", "Scheduling", "Microsoft Office", "Communication"],
    missingSkills: ["Medical Records"],
    shouldApply: true,
    suggestedKeywords: ["Patient Scheduling", "Front Desk", "Insurance Verification"],
    recommendation: "This looks like a good job to apply for.",
  };

  return (
    <div className="pb-20">
      <section className="container-shell grid gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div>
          <p className="eyebrow">Free Resume-To-Job Search</p>
          <h1 className="mt-6 max-w-3xl text-5xl font-semibold tracking-tight text-slate-950 sm:text-6xl">
            Turn one resume into a focused, faster job search.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Resume Job Finder reads your resume, builds a search profile from it, looks for matching roles, explains
            why each one fits, and helps you move through more applications with less manual searching.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/upload" className="button-primary">
              Start With a Resume
            </Link>
            <Link href="/jobs" className="button-secondary">
              Open Job Search
            </Link>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Supported uploads", value: "PDF, DOCX, TXT, JPG, PNG" },
              { label: "Default search area", value: "Philadelphia / South Jersey" },
              { label: "Built for", value: "Free day-to-day job searching" },
            ].map((item) => (
              <div key={item.label} className="stat-card">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{item.label}</p>
                <p className="mt-3 text-sm leading-6 text-slate-700">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="panel overflow-hidden p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Example Job Match</p>
              <p className="mt-2 text-sm text-slate-600">What the site should feel like after one search.</p>
            </div>
            <span className="badge">Why it fits</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold text-slate-950">{exampleJob.title}</h2>
            <MatchScore score={exampleJob.matchScore} />
            <SalaryBadge job={exampleJob} />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-700">
            {exampleJob.company} · {exampleJob.location}
          </p>
          <p className="mt-4 text-sm leading-6 text-slate-600">{exampleJob.shortDescription}</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Why this matches</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{exampleJob.matchReason}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Matching skills</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {exampleJob.matchedSkills.map((skill) => (
                  <span key={skill} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <a className="button-primary mt-6" href={exampleJob.sourceUrl} target="_blank" rel="noreferrer">
            Example Apply Button
          </a>
        </div>
      </section>

      <section className="container-shell py-10">
        <div className="panel p-8">
          <p className="eyebrow">How It Works</p>
          <h2 className="section-title mt-5">A simple workflow built around what your resume already says.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              "Upload a resume and let the site extract experience, skills, education, tools, and likely job categories.",
              "Review the original file, the extracted text, and the resume summary so you know exactly what the app is using.",
              "Search by location, radius, work style, pay, titles, and experience level without leaving the main results page.",
              "Save promising jobs, mark applications, and keep your search moving without opening ten different tabs first.",
            ].map((step, index) => (
              <div key={step} className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
                <p className="text-sm font-semibold text-teal-700">Step {index + 1}</p>
                <p className="mt-3 text-sm leading-6 text-slate-600">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-10">
        <div className="grid gap-6 lg:grid-cols-3">
          {[
            {
              title: "Designed to stay usable",
              text: "The core flow works in guest mode, so someone can upload a resume and start searching even before account setup is finished.",
            },
            {
              title: "Resume-led matching",
              text: "Jobs should be ranked around the uploaded resume, not random search noise. Match reasons and missing skills stay visible on every card.",
            },
            {
              title: "Free-first architecture",
              text: "The product is being shaped around local parsing, approved public feeds, and clear job links instead of paywalled or auto-apply behavior.",
            },
          ].map((item) => (
            <article key={item.title} className="panel p-6">
              <h3 className="text-lg font-semibold text-slate-950">{item.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">{item.text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
