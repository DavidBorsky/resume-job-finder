"use client";

import { useState } from "react";
import { MatchScore } from "@/components/MatchScore";
import { SalaryBadge } from "@/components/SalaryBadge";
import { getSalarySupportText } from "@/lib/salaryUtils";
import type { RankedJobResult, ResumeImprovementSuggestion, TrackedJob } from "@/types";
import type { ResumeProfile } from "@/types/resume";

type JobCardProps = {
  job: RankedJobResult;
  resumeProfile?: ResumeProfile;
  trackerEntry?: TrackedJob;
  onSave?: (job: RankedJobResult) => void;
  onMarkApplied?: (job: RankedJobResult) => void;
  compact?: boolean;
};

export function JobCard({ job, resumeProfile, trackerEntry, onSave, onMarkApplied, compact = false }: JobCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [improvement, setImprovement] = useState<ResumeImprovementSuggestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const salarySupportText = getSalarySupportText(job);
  const cautionFlags = job.cautionFlags ?? [];
  const requiredQualifications = job.requiredQualifications ?? job.requiredSkills;
  const preferredQualifications = job.preferredQualifications ?? job.preferredSkills;

  async function improveResume() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/jobs/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job, resumeProfile }),
      });
      const payload = (await response.json()) as { suggestion?: ResumeImprovementSuggestion; error?: string };

      if (!response.ok || !payload.suggestion) {
        throw new Error(payload.error || "We could not build resume suggestions for this job yet.");
      }

      setImprovement(payload.suggestion);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <article className="panel p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 text-xs text-slate-600">
            <span className="badge">{job.source}</span>
            <span className="badge">{job.remoteType}</span>
            <span className="badge">{job.jobType}</span>
            {job.datePosted ? <span className="badge">Posted {job.datePosted}</span> : null}
            {trackerEntry ? <span className="badge">Tracker: {trackerEntry.status}</span> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl font-semibold text-slate-950">{job.title}</h3>
            <MatchScore score={job.matchScore} />
            <SalaryBadge job={job} />
          </div>
          <p className="text-sm font-medium text-slate-700">
            {job.company} · {job.location}
          </p>
          <p className="max-w-3xl text-sm leading-6 text-slate-600">{job.shortDescription}</p>
          <p className="text-sm text-slate-500">{salarySupportText}</p>
        </div>

        {!compact ? (
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <button className="button-secondary" type="button" onClick={() => onSave?.(job)}>
              {trackerEntry?.status === "Saved" ? "Saved" : "Save"}
            </button>
            <button className="button-secondary" type="button" onClick={() => onMarkApplied?.(job)}>
              {trackerEntry?.status === "Applied" ? "Applied" : "Mark as Applied"}
            </button>
            <a className="button-primary" href={job.sourceUrl} target="_blank" rel="noreferrer">
              Open Posting
            </a>
          </div>
        ) : null}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <h4 className="text-sm font-semibold text-slate-900">Why this job matches</h4>
          <p className="mt-2 text-sm leading-6 text-slate-600">{job.matchReason}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <SkillList title="Matching skills" items={job.matchedSkills} emptyLabel="No direct skill overlap detected yet." />
            <SkillList title="Missing qualifications" items={job.missingSkills} emptyLabel="No major gaps stood out." />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <h4 className="text-sm font-semibold text-slate-900">Quick decision view</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>Recommendation: {job.recommendation}</li>
            <li>Should apply: {job.shouldApply ? "Yes" : "Review first"}</li>
            <li>
              Required experience:{" "}
              {job.experienceRequirementSummary
                ? job.experienceRequirementSummary
                : job.yearsExperienceRequiredMin
                  ? `${job.yearsExperienceRequiredMin}+ years`
                  : job.experienceLevel}
            </li>
            <li>Schedule: {job.schedule || "Not listed"}</li>
            <li>Education: {job.educationRequirements.join(", ") || "Not listed"}</li>
            <li>Certifications: {job.certifications.join(", ") || "Not listed"}</li>
          </ul>
          {cautionFlags.length > 0 ? (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <p className="font-semibold">Possible blockers</p>
              <ul className="mt-2 space-y-1">
                {cautionFlags.map((flag) => (
                  <li key={flag}>• {flag}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-4">
            <SkillList title="Suggested resume keywords" items={job.suggestedKeywords} emptyLabel="No extra keywords suggested." />
          </div>
          <div className="mt-4 grid gap-3">
            <SkillList title="Requirement snapshot" items={requiredQualifications} emptyLabel="No clear requirements were extracted." />
            <SkillList title="Preferred qualifications" items={preferredQualifications} emptyLabel="No preferred qualifications were extracted." />
          </div>
        </div>
      </div>

      <div className="mt-5">
        <button className="text-sm font-semibold text-teal-700" type="button" onClick={() => setExpanded((current) => !current)}>
          {expanded ? "Hide full description" : "Show full description and responsibilities"}
        </button>
        {expanded ? (
          <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
            <p>{job.description}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <SkillList title="Main responsibilities" items={job.responsibilities} emptyLabel="Not listed" />
              <SkillList title="Matching skills" items={job.matchedSkills} emptyLabel="No direct skill overlap detected yet." />
            </div>
            <div className="mt-4">
              <SkillList title="Benefits" items={job.benefits} emptyLabel="Not listed" />
            </div>
          </div>
        ) : null}
      </div>

      {!compact ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">Resume improvement</h4>
              <p className="text-sm text-slate-600">Get practical keyword and wording ideas before you open the posting and apply.</p>
            </div>
            <button className="button-secondary" type="button" onClick={improveResume} disabled={loading || !resumeProfile}>
              {loading ? "Building suggestions..." : "Improve Resume for This Job"}
            </button>
          </div>
          {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}
          {improvement ? (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <SkillList title="Keywords to add" items={improvement.keywordsToAdd} emptyLabel="No extra keywords suggested." />
              <SkillList title="Skills to highlight" items={improvement.skillsToHighlight} emptyLabel="No extra skills suggested." />
              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600 lg:col-span-2">
                <p className="font-semibold text-slate-900">Better bullet points</p>
                <ul className="mt-3 space-y-2">
                  {improvement.betterBulletPoints.map((bullet) => (
                    <li key={bullet}>• {bullet}</li>
                  ))}
                </ul>
                <p className="mt-4 font-semibold text-slate-900">Summary suggestion</p>
                <p className="mt-2">{improvement.summarySuggestion}</p>
                <p className="mt-4 font-semibold text-slate-900">Cover letter starter</p>
                <p className="mt-2">{improvement.coverLetterStarter}</p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function SkillList({ title, items, emptyLabel }: { title: string; items: string[]; emptyLabel: string }) {
  return (
    <div>
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.length > 0 ? (
          items.map((item) => (
            <span key={item} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
              {item}
            </span>
          ))
        ) : (
          <span className="text-sm text-slate-500">{emptyLabel}</span>
        )}
      </div>
    </div>
  );
}
