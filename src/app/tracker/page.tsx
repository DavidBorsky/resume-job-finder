"use client";

import { useState } from "react";
import { ApplicationStatusBadge } from "@/components/ApplicationStatusBadge";
import { SalaryBadge } from "@/components/SalaryBadge";
import { getTrackerJobs, saveTrackerJobs } from "@/lib/browser-store";
import type { TrackerStatus, TrackedJob } from "@/types";

const statuses: TrackerStatus[] = ["Found", "Saved", "Applied", "Follow-up", "Interview", "Rejected", "Offer", "Not interested"];

export default function TrackerPage() {
  const [jobs, setJobs] = useState<TrackedJob[]>(() => (typeof window === "undefined" ? [] : getTrackerJobs()));

  function updateJob(jobId: string, changes: Partial<TrackedJob>) {
    const nextJobs = jobs.map((job) => (job.id === jobId ? { ...job, ...changes } : job));
    setJobs(nextJobs);
    saveTrackerJobs(nextJobs);
  }

  return (
    <div className="container-shell py-12">
      <div className="max-w-3xl">
        <p className="eyebrow">Application Tracker</p>
        <h1 className="section-title mt-5">Keep every saved and applied job in one simple place.</h1>
        <p className="mt-4 text-lg text-slate-600">
          Track status, add notes, and stay organized as you work through daily applications.
        </p>
      </div>

      <div className="mt-8 space-y-5">
        {jobs.length > 0 ? (
          jobs.map((trackedJob) => (
            <article key={trackedJob.id} className="panel p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-semibold text-slate-950">{trackedJob.job.title}</h2>
                    <ApplicationStatusBadge status={trackedJob.status} />
                    <SalaryBadge job={trackedJob.job} />
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    {trackedJob.job.company} · {trackedJob.job.location}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                    <span>Source: {trackedJob.job.source}</span>
                    <span>Date found: {new Date(trackedJob.dateFound).toLocaleDateString()}</span>
                    {trackedJob.dateApplied ? <span>Date applied: {new Date(trackedJob.dateApplied).toLocaleDateString()}</span> : null}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{trackedJob.job.shortDescription}</p>
                </div>
                <a className="button-primary" href={trackedJob.job.sourceUrl} target="_blank" rel="noreferrer">
                  Apply Link
                </a>
              </div>

              <div className="mt-5 grid gap-4 lg:grid-cols-[220px_1fr]">
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  Status
                  <select
                    className="input-base"
                    value={trackedJob.status}
                    onChange={(event) =>
                      updateJob(trackedJob.id, {
                        status: event.target.value as TrackerStatus,
                        dateApplied: event.target.value === "Applied" ? new Date().toISOString() : trackedJob.dateApplied,
                      })
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  Notes
                  <textarea
                    className="input-base min-h-28"
                    value={trackedJob.notes}
                    onChange={(event) => updateJob(trackedJob.id, { notes: event.target.value })}
                    placeholder="Interview contact, follow-up date, application details, or reminders."
                  />
                </label>
              </div>
            </article>
          ))
        ) : (
          <div className="panel p-8">
            <h2 className="text-lg font-semibold text-slate-950">Nothing tracked yet</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Save a job or mark one as applied from the results page to start building your tracker.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
