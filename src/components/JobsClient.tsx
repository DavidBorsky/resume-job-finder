"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { JobFilters } from "@/components/JobFilters";
import { JobCard } from "@/components/JobCard";
import { DEFAULT_FILTERS, DEFAULT_SETTINGS, PERSISTED_RESULTS_VERSION } from "@/lib/db";
import { getLocationMatch } from "@/lib/locationUtils";
import { getSalarySortValue, hasOfficialSalary } from "@/lib/salaryUtils";
import {
  getLastFilters,
  getPersistedResults,
  getSearchHistory,
  getSettings,
  getTrackerJobs,
  saveLastFilters,
  savePersistedResults,
  saveSearchHistory,
  saveTrackerJobs,
} from "@/lib/browser-store";
import type { JobSearchFilters, RankedJobResult, ResumeRecord, TrackedJob } from "@/types";

type JobsClientProps = {
  initialResume: ResumeRecord | null;
};

type ResultSortOption = "best-match" | "closest" | "highest-pay" | "newest";
type RemotePreference = "remote" | "hybrid" | "onsite";
type JobTypePreference = "full-time" | "part-time" | "contract";

function normalizeFilters(filters: JobSearchFilters): JobSearchFilters {
  return {
    ...filters,
    remotePreference: [filters.remotePreference[0] ?? "hybrid"],
    jobTypes: [filters.jobTypes[0] ?? "full-time"],
    desiredTitles: filters.desiredTitles.filter(Boolean),
  };
}

function hasTechnicalResume(resume: ResumeRecord | null) {
  if (!resume) return false;

  return (
    resume.parsedProfile.possibleJobCategories.some((category) => ["Engineering", "Robotics", "Software"].includes(category)) ||
    resume.parsedProfile.skills.some((skill) => ["Python", "C++", "JavaScript", "MATLAB", "Robotics", "Engineering", "SolidWorks"].includes(skill))
  );
}

function isTechnicalTitle(title: string) {
  return /engineer|engineering|robotics|automation|software|developer|mechanical|electrical|firmware|controls|embedded|cad|manufacturing|mechatronics/i.test(
    title,
  );
}

function deriveResumeDrivenTitles(resume: ResumeRecord | null) {
  if (!resume) return [];

  const technicalResume = hasTechnicalResume(resume);
  const explicitTitles = resume.parsedProfile.pastJobTitles.slice(0, 5);
  const technicalTitles = explicitTitles.filter((title) => isTechnicalTitle(title));
  const technicalSuggestions = [
    "Robotics Engineer",
    "Engineering Intern",
    "Software Engineer Intern",
    "Mechanical Engineer",
    "Controls Engineer",
    "Automation Engineer",
    "Embedded Systems Engineer",
    "Test Engineer",
  ];

  if (technicalResume && technicalTitles.length > 0) {
    return [...new Set([...technicalTitles, ...technicalSuggestions])].slice(0, 6);
  }

  if (!technicalResume && explicitTitles.length > 0) {
    return explicitTitles.slice(0, 3);
  }

  if (technicalResume && resume.parsedProfile.possibleJobCategories.includes("Engineering")) {
    return technicalSuggestions.slice(0, 6);
  }

  if (technicalResume && resume.parsedProfile.possibleJobCategories.includes("Robotics")) {
    return ["Robotics Engineer", "Robotics Intern", "Automation Engineer", "Controls Engineer", "Engineering Intern"];
  }

  if (technicalResume && resume.parsedProfile.possibleJobCategories.includes("Software")) {
    return [
      "Software Engineer",
      "Software Engineer Intern",
      "Frontend Developer Intern",
      "Embedded Software Engineer",
      "Backend Engineer",
    ];
  }

  if (explicitTitles.length > 0) return explicitTitles.slice(0, 3);

  return [];
}

function buildIntegratedInitialFilters(resume: ResumeRecord | null, baseFilters: JobSearchFilters) {
  const normalized = normalizeFilters(baseFilters);
  if (normalized.desiredTitles.length > 0) return normalized;

  const resumeDrivenTitles = deriveResumeDrivenTitles(resume);
  return {
    ...normalized,
    desiredTitles: resumeDrivenTitles,
  };
}

function buildProviderScopeFilters(filters: JobSearchFilters): JobSearchFilters {
  return {
    ...normalizeFilters(filters),
    remotePreference: ["remote", "hybrid", "onsite"],
    jobTypes: ["full-time", "part-time", "contract"],
    minimumPay: undefined,
    experienceLevel: "open",
  };
}

function getSearchScopeSignature(resumeId: string, filters: JobSearchFilters) {
  const providerScope = buildProviderScopeFilters(filters);
  return JSON.stringify({
    resumeId,
    location: providerScope.location.trim().toLowerCase(),
    radius: providerScope.radius,
    desiredTitles: [...providerScope.desiredTitles].map((title) => title.toLowerCase()).sort(),
  });
}

function matchesAppliedFilters(job: RankedJobResult, filters: JobSearchFilters) {
  const requestedRemote = filters.remotePreference[0] ?? "hybrid";
  const requestedJobType = filters.jobTypes[0] ?? "full-time";

  const remoteMatch = job.remoteType === requestedRemote || job.remoteType === "unknown";
  const jobTypeMatch =
    job.jobType === requestedJobType ||
    job.jobType === "unknown" ||
    (requestedJobType === "full-time" && job.jobType === "temporary");
  const minimumPayMatch =
    !filters.minimumPay ||
    typeof job.salaryMin !== "number" ||
    job.salaryMin >= Number(filters.minimumPay) ||
    typeof job.salaryMax === "number" && job.salaryMax >= Number(filters.minimumPay);
  const experienceMatch =
    filters.experienceLevel === "open" ||
    job.experienceLevel === "open" ||
    job.experienceLevel === filters.experienceLevel;

  return remoteMatch && jobTypeMatch && minimumPayMatch && experienceMatch;
}

function formatLabel(value: string) {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("-");
}

export function JobsClient({ initialResume }: JobsClientProps) {
  const searchParams = useSearchParams();
  const [resume] = useState<ResumeRecord | null>(initialResume);
  const serverSafeInitialFilters = useMemo(
    () =>
      buildIntegratedInitialFilters(initialResume, {
        ...DEFAULT_FILTERS,
        location: DEFAULT_SETTINGS.defaultLocation || DEFAULT_FILTERS.location,
        radius: DEFAULT_SETTINGS.searchRadius || DEFAULT_FILTERS.radius,
        desiredTitles: DEFAULT_SETTINGS.desiredTitles,
        minimumPay: DEFAULT_SETTINGS.minimumPay,
        experienceLevel: DEFAULT_SETTINGS.experienceLevel,
        remotePreference: DEFAULT_SETTINGS.remotePreference,
        jobTypes: DEFAULT_SETTINGS.jobTypes,
      }),
    [initialResume],
  );
  const [currentFilters, setCurrentFilters] = useState<JobSearchFilters>(serverSafeInitialFilters);
  const [results, setResults] = useState<RankedJobResult[]>([]);
  const [lastRunFilters, setLastRunFilters] = useState<JobSearchFilters | null>(null);
  const [tracker, setTracker] = useState<TrackedJob[]>([]);
  const [error, setError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [sortBy, setSortBy] = useState<ResultSortOption>("best-match");
  const [lastSearchScopeSignature, setLastSearchScopeSignature] = useState<string | null>(null);
  const [hasHydratedStore, setHasHydratedStore] = useState(false);
  const hasAutoRun = useRef(false);
  const resultsRef = useRef<HTMLElement | null>(null);
  const suggestedTitles = useMemo(() => deriveResumeDrivenTitles(resume), [resume]);

  const filteredResults = useMemo(
    () => results.filter((job) => matchesAppliedFilters(job, lastRunFilters ?? currentFilters)),
    [results, lastRunFilters, currentFilters],
  );
  const sortedResults = useMemo(() => sortResults(filteredResults, sortBy, lastRunFilters), [filteredResults, sortBy, lastRunFilters]);
  const activeFilterPills = useMemo(() => {
    const filters = lastRunFilters ?? currentFilters;
    return [
      filters.location,
      `${filters.radius} mile radius`,
      formatLabel(filters.remotePreference[0] ?? "hybrid"),
      formatLabel(filters.jobTypes[0] ?? "full-time"),
      filters.minimumPay ? `$${filters.minimumPay}+ pay` : "",
      filters.experienceLevel !== "open" ? `${formatLabel(filters.experienceLevel)} level` : "",
      ...filters.desiredTitles.slice(0, 2),
    ].filter(Boolean);
  }, [lastRunFilters, currentFilters]);

  useEffect(() => {
    const settings = getSettings();
    const latestResults = getPersistedResults();
    const latestFilters = latestResults && latestResults.resumeId === initialResume?.id ? latestResults.filters : undefined;
    const nextFilters = buildIntegratedInitialFilters(initialResume, {
      ...DEFAULT_FILTERS,
      ...getLastFilters(),
      ...latestFilters,
      location: settings.defaultLocation || DEFAULT_SETTINGS.defaultLocation,
      radius: settings.searchRadius || DEFAULT_SETTINGS.searchRadius,
      desiredTitles: settings.desiredTitles,
      minimumPay: settings.minimumPay,
      experienceLevel: settings.experienceLevel,
      remotePreference: settings.remotePreference,
      jobTypes: settings.jobTypes,
    });
    const frame = window.requestAnimationFrame(() => {
      setCurrentFilters(nextFilters);
      setTracker(getTrackerJobs());

      if (latestResults && latestResults.resumeId === initialResume?.id) {
        setResults(latestResults.results);
        setLastRunFilters(latestResults.filters);
        setLastSearchScopeSignature(getSearchScopeSignature(initialResume.id, latestResults.filters));
      }

      setHasHydratedStore(true);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [initialResume, initialResume?.id]);

  function updateAppliedSingleSelect(field: "remotePreference" | "jobTypes", value: RemotePreference | JobTypePreference) {
    setCurrentFilters((previous) => normalizeFilters({ ...previous, [field]: [value] } as JobSearchFilters));
    setLastRunFilters((previous) =>
      previous ? normalizeFilters({ ...previous, [field]: [value] } as JobSearchFilters) : previous,
    );
  }

  function upsertTrackerEntry(job: TrackedJob["job"], status: TrackedJob["status"]) {
    const nextTracker = [
      {
        id: crypto.randomUUID(),
        job,
        status,
        notes: "",
        dateFound: new Date().toISOString(),
        dateApplied: status === "Applied" ? new Date().toISOString() : undefined,
      },
      ...tracker.filter((item) => item.job.id !== job.id),
    ];
    setTracker(nextTracker);
    saveTrackerJobs(nextTracker);
  }

  async function handleSearch(filters: JobSearchFilters) {
    if (!resume) {
      setError("Please upload and select a resume before searching for jobs.");
      return;
    }

    const normalizedFilters = normalizeFilters(filters);
    const nextScopeSignature = getSearchScopeSignature(resume.id, normalizedFilters);

    setError("");
    saveLastFilters(normalizedFilters);

    if (results.length > 0 && lastSearchScopeSignature === nextScopeSignature) {
      setLastRunFilters(normalizedFilters);
      savePersistedResults({
        version: PERSISTED_RESULTS_VERSION,
        resumeId: resume.id,
        createdAt: new Date().toISOString(),
        filters: normalizedFilters,
        results,
      });
      return;
    }

    setIsSearching(true);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      const providerScopeFilters = buildProviderScopeFilters(normalizedFilters);
      const response = await fetch("/api/jobs/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          resumeId: resume.id,
          resumeProfile: resume.parsedProfile,
          filters: providerScopeFilters,
        }),
      });
      clearTimeout(timeoutId);

      const payload = (await response.json()) as { results?: RankedJobResult[]; error?: string };
      if (!response.ok || !payload.results) {
        setResults([]);
        setLastRunFilters(normalizedFilters);
        setError(payload.error || "The job search provider is unavailable right now. Please try again shortly.");
        return;
      }

      setResults(payload.results);
      setLastRunFilters(normalizedFilters);
      setLastSearchScopeSignature(nextScopeSignature);
      savePersistedResults({
        version: PERSISTED_RESULTS_VERSION,
        resumeId: resume.id,
        createdAt: new Date().toISOString(),
        filters: normalizedFilters,
        results: payload.results,
      });

      const history = getSearchHistory();
      saveSearchHistory([
        {
          id: crypto.randomUUID(),
          resumeId: resume.id,
          filters: normalizedFilters,
          createdAt: new Date().toISOString(),
          resultsCount: payload.results.length,
        },
        ...history,
      ]);

      window.requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      setResults([]);
      setLastRunFilters(normalizedFilters);
      setError("The search took too long. Try a smaller radius or different preference and run it again.");
    } finally {
      setIsSearching(false);
    }
  }

  const runAutoSearch = useEffectEvent(async () => {
    await handleSearch(currentFilters);
  });

  useEffect(() => {
    if (!hasHydratedStore || searchParams.get("autorun") !== "1" || hasAutoRun.current) return;
    hasAutoRun.current = true;
    void runAutoSearch();
  }, [searchParams, hasHydratedStore]);

  return (
    <div className="container-shell py-12">
      <div className="max-w-4xl">
        <p className="eyebrow">Job Search</p>
        <h1 className="section-title mt-5">Search with your resume, then refine the results on the same page.</h1>
        <p className="mt-4 text-lg text-slate-600">
          The selected resume sets the direction. Your filters narrow the pool. The results below should feel like one guided search workspace, not a separate page.
        </p>
      </div>

      <div className="mt-8 grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="stat-card">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Selected Resume</p>
          {resume ? (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="text-lg font-semibold text-slate-950">{resume.fileName}</p>
                <span className="badge">{resume.parsedProfile.name || "Resume loaded"}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  ...resume.parsedProfile.possibleJobCategories.slice(0, 3),
                  ...deriveResumeDrivenTitles(resume).slice(0, 2),
                ]
                  .filter(Boolean)
                  .map((item) => (
                    <span key={item} className="badge">
                      {item}
                    </span>
                  ))}
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Upload a resume first so the search has something real to work from.</p>
          )}
        </div>
        <div className="stat-card">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Current Search Snapshot</p>
          <p className="mt-3 text-3xl font-semibold text-slate-950">{sortedResults.length}</p>
          <p className="mt-1 text-sm text-slate-600">visible jobs after the current filters are applied</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {activeFilterPills.slice(0, 5).map((pill) => (
              <span key={pill} className="badge">
                {pill}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8">
        <JobFilters
          filters={currentFilters}
          onChange={setCurrentFilters}
          onSubmit={handleSearch}
          suggestedTitles={suggestedTitles}
          loading={isSearching}
        />
        {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
        {searchParams.get("autorun") === "1" && !error ? (
          <p className="mt-4 text-sm text-slate-500">Finding today&apos;s best matches with your selected resume and saved preferences...</p>
        ) : null}
      </div>

      <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600">
        {resume ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900">What is driving this search</p>
              <p className="mt-1">{resume.fileName}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  ...resume.parsedProfile.possibleJobCategories.slice(0, 3),
                  ...deriveResumeDrivenTitles(resume).slice(0, 2),
                ]
                  .filter(Boolean)
                  .map((item) => (
                    <span key={item} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
                      {item}
                    </span>
                  ))}
              </div>
            </div>
            <div className="text-right">
              <p>{resume.parsedProfile.name || "Name not detected yet"}</p>
              <p className="mt-1">{resume.parsedProfile.location || "Location not detected yet"}</p>
            </div>
          </div>
        ) : (
          <div>
            <p className="font-semibold text-slate-900">No resume selected yet</p>
            <p className="mt-1">Upload a resume first so the app can search for roles based on your background.</p>
          </div>
        )}
      </div>

      <section ref={resultsRef} className="mt-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="eyebrow">Results</p>
            <h2 className="section-title mt-5">Your matching jobs stay right here after you search.</h2>
            <p className="mt-4 text-lg text-slate-600">
              Keep refining the same search workspace until the list feels right, then save or apply without bouncing around the site.
            </p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600">
            {resume ? `Using resume: ${resume.fileName}` : "No resume selected"}
          </div>
        </div>

        {lastRunFilters ? (
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600">
              <p className="font-semibold text-slate-900">{sortedResults.length} jobs visible</p>
              <p className="mt-1">Search location: {lastRunFilters.location}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600">
              <p className="font-semibold text-slate-900">Applied filters</p>
              <p className="mt-1">
                {formatLabel(lastRunFilters.remotePreference[0] ?? "hybrid")} · {formatLabel(lastRunFilters.jobTypes[0] ?? "full-time")} · {lastRunFilters.radius} mile radius
              </p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600">
              <p className="font-semibold text-slate-900">Sorted by</p>
              <p className="mt-1">
                {sortBy === "best-match"
                  ? "Best match"
                  : sortBy === "closest"
                    ? "Closest"
                    : sortBy === "highest-pay"
                      ? "Highest pay"
                      : "Newest first"}
              </p>
            </div>
          </div>
        ) : null}

        <div className="mt-8 space-y-6">
          {results.length > 0 ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4">
                <div className="max-w-2xl">
                  <p className="text-sm font-semibold text-slate-900">Visible filters and sorting</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Adjust remote preference, job type, or sorting here without losing the current search context.
                  </p>
                </div>
                <div className="flex flex-wrap items-end justify-end gap-4">
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  Results remote preference
                  <select
                    className="input-base min-w-44"
                    value={lastRunFilters?.remotePreference[0] ?? currentFilters.remotePreference[0] ?? "hybrid"}
                    onChange={(event) => updateAppliedSingleSelect("remotePreference", event.target.value as RemotePreference)}
                  >
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">On-site</option>
                  </select>
                </label>
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  Results job type
                  <select
                    className="input-base min-w-44"
                    value={lastRunFilters?.jobTypes[0] ?? currentFilters.jobTypes[0] ?? "full-time"}
                    onChange={(event) => updateAppliedSingleSelect("jobTypes", event.target.value as JobTypePreference)}
                  >
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="contract">Contract</option>
                  </select>
                </label>
                <label className="grid gap-2 text-sm font-medium text-slate-700">
                  Sort by
                  <select className="input-base min-w-52" value={sortBy} onChange={(event) => setSortBy(event.target.value as ResultSortOption)}>
                    <option value="best-match">Best match</option>
                    <option value="closest">Closest</option>
                    <option value="highest-pay">Highest pay</option>
                    <option value="newest">Newest</option>
                  </select>
                </label>
                </div>
              </div>
              {sortedResults.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                resumeProfile={resume?.parsedProfile}
                trackerEntry={tracker.find((entry) => entry.job.id === job.id)}
                onSave={(selectedJob) => upsertTrackerEntry(selectedJob, "Saved")}
                onMarkApplied={(selectedJob) => upsertTrackerEntry(selectedJob, "Applied")}
              />
              ))}
            </>
          ) : (
            <div className="panel p-8">
              <h2 className="text-lg font-semibold text-slate-950">No job results yet</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Use the filters above and click search. The results will appear here on the same page so you can keep refining without jumping around.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function sortResults(results: RankedJobResult[], sortBy: ResultSortOption, filters: JobSearchFilters | null) {
  const nextResults = [...results];

  nextResults.sort((a, b) => {
    if (sortBy === "closest") {
      const aLocation = filters ? getLocationMatch(filters.location, a.location, filters.radius) : { relevanceScore: 0, milesAway: undefined };
      const bLocation = filters ? getLocationMatch(filters.location, b.location, filters.radius) : { relevanceScore: 0, milesAway: undefined };
      return (
        (aLocation.milesAway ?? Number.MAX_SAFE_INTEGER) - (bLocation.milesAway ?? Number.MAX_SAFE_INTEGER) ||
        bLocation.relevanceScore - aLocation.relevanceScore ||
        b.matchScore - a.matchScore
      );
    }

    if (sortBy === "highest-pay") {
      return (
        Number(hasOfficialSalary(b)) - Number(hasOfficialSalary(a)) ||
        getSalarySortValue(b) - getSalarySortValue(a) ||
        b.matchScore - a.matchScore
      );
    }

    if (sortBy === "newest") {
      return (
        new Date(b.datePosted ?? 0).getTime() - new Date(a.datePosted ?? 0).getTime() ||
        b.matchScore - a.matchScore
      );
    }

    return b.matchScore - a.matchScore;
  });

  return nextResults;
}
