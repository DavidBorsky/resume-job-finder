"use client";

import { useState } from "react";
import Link from "next/link";
import { getPersistedResults, getResumes, getTrackerJobs } from "@/lib/browser-store";

export default function DashboardPage() {
  const [metrics] = useState(() => ({
    resumeCount: typeof window === "undefined" ? 0 : getResumes().length,
    trackerCount: typeof window === "undefined" ? 0 : getTrackerJobs().length,
    latestResultCount: typeof window === "undefined" ? 0 : getPersistedResults()?.results.length ?? 0,
  }));

  return (
    <div className="container-shell py-12">
      <div className="max-w-3xl">
        <p className="eyebrow">Dashboard</p>
        <h1 className="section-title mt-5">Your daily job search launchpad.</h1>
        <p className="mt-4 text-lg text-slate-600">
          Keep the process simple: choose a resume, search today&apos;s jobs, save strong matches, and track where you&apos;ve applied.
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          { label: "Uploaded resumes", value: metrics.resumeCount },
          { label: "Tracked jobs", value: metrics.trackerCount },
          { label: "Latest search results", value: metrics.latestResultCount },
        ].map((metric) => (
          <div key={metric.label} className="panel p-6">
            <p className="text-sm text-slate-500">{metric.label}</p>
            <p className="mt-3 text-4xl font-semibold text-slate-950">{metric.value}</p>
          </div>
        ))}
      </div>

      <div className="panel mt-6 p-8">
        <h2 className="text-2xl font-semibold text-slate-950">Open Job Search</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
          Use your selected resume, search the Philadelphia / South Jersey area or your preferred location, and refine the results on one page.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/jobs" className="button-primary" style={{ color: "#ffffff" }}>
            Open Job Search
          </Link>
          <Link href="/upload" className="button-secondary" style={{ color: "#334155" }}>
            Upload or Change Resume
          </Link>
        </div>
      </div>
    </div>
  );
}
