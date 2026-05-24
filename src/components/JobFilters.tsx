"use client";

import { DEFAULT_NEARBY_AREAS } from "@/lib/db";
import type { JobSearchFilters } from "@/types/job";

type JobFiltersProps = {
  filters: JobSearchFilters;
  onChange: (filters: JobSearchFilters) => void;
  onSubmit: (filters: JobSearchFilters) => Promise<void> | void;
  suggestedTitles?: string[];
  loading?: boolean;
};

export function JobFilters({ filters, onChange, onSubmit, suggestedTitles = [], loading = false }: JobFiltersProps) {
  function setSingleSelectValue<T extends string>(field: "remotePreference" | "jobTypes", value: T) {
    onChange({ ...filters, [field]: [value] } as JobSearchFilters);
  }

  function setRadius(radius: number) {
    onChange({ ...filters, radius });
  }

  function addSuggestedTitle(title: string) {
    if (filters.desiredTitles.includes(title)) return;
    onChange({
      ...filters,
      desiredTitles: [...filters.desiredTitles, title].slice(0, 6),
    });
  }

  return (
    <form
      className="panel p-6"
      onSubmit={async (event) => {
        event.preventDefault();
        await onSubmit({
          ...filters,
          desiredTitles: filters.desiredTitles.filter(Boolean),
        });
      }}
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Location
          <input
            className="input-base"
            value={filters.location}
            onChange={(event) => onChange({ ...filters, location: event.target.value })}
            list="nearby-locations"
            placeholder="Philadelphia, PA or any city, state"
          />
          <span className="text-xs text-slate-500">Search any city, county, or city/state pair.</span>
          <datalist id="nearby-locations">
            {DEFAULT_NEARBY_AREAS.map((area) => (
              <option key={area} value={area} />
            ))}
          </datalist>
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Search radius
          <input
            className="input-base"
            type="number"
            min={5}
            max={250}
            value={filters.radius}
            onChange={(event) => onChange({ ...filters, radius: Number(event.target.value) })}
          />
          <div className="flex flex-wrap gap-2">
            {[15, 25, 50, 100].map((radius) => (
              <button
                key={radius}
                type="button"
                className={filters.radius === radius ? "button-primary px-3 py-2 text-xs" : "button-secondary px-3 py-2 text-xs"}
                style={filters.radius === radius ? { color: "#ffffff" } : { color: "#334155" }}
                onClick={() => setRadius(radius)}
              >
                {radius} miles
              </button>
            ))}
          </div>
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Minimum pay
          <input
            className="input-base"
            type="number"
            min={0}
            value={filters.minimumPay ?? ""}
            onChange={(event) =>
              onChange({
                ...filters,
                minimumPay: event.target.value ? Number(event.target.value) : undefined,
              })
            }
          />
          <span className="text-xs text-slate-500">Leave blank if pay is not a hard requirement.</span>
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700 md:col-span-2 xl:col-span-3">
          Desired job titles
          <input
            className="input-base"
            value={filters.desiredTitles.join(", ")}
            onChange={(event) =>
              onChange({
                ...filters,
                desiredTitles: event.target.value
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean),
              })
            }
            placeholder="Robotics Engineer, Software Engineer Intern"
          />
          <span className="text-xs text-slate-500">
            Use a few titles you would genuinely apply for. These titles now actively widen and steer the search instead of only acting like a passive keyword box.
          </span>
          {suggestedTitles.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {suggestedTitles.slice(0, 5).map((title) => (
                <button
                  key={title}
                  type="button"
                  className={filters.desiredTitles.includes(title) ? "button-primary px-3 py-2 text-xs" : "button-secondary px-3 py-2 text-xs"}
                  style={filters.desiredTitles.includes(title) ? { color: "#ffffff" } : { color: "#334155" }}
                  onClick={() => addSuggestedTitle(title)}
                >
                  {filters.desiredTitles.includes(title) ? `Added: ${title}` : title}
                </button>
              ))}
            </div>
          ) : null}
        </label>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Remote preference
          <select
            className="input-base"
            value={filters.remotePreference[0] ?? "hybrid"}
            onChange={(event) => setSingleSelectValue("remotePreference", event.target.value)}
          >
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Job type
          <select
            className="input-base"
            value={filters.jobTypes[0] ?? "full-time"}
            onChange={(event) => setSingleSelectValue("jobTypes", event.target.value)}
          >
            <option value="full-time">Full-time</option>
            <option value="part-time">Part-time</option>
            <option value="contract">Contract</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Experience level
          <select
            className="input-base"
            value={filters.experienceLevel}
            onChange={(event) =>
              onChange({
                ...filters,
                experienceLevel: event.target.value as JobSearchFilters["experienceLevel"],
              })
            }
          >
            <option value="open">Open to all</option>
            <option value="entry">Entry level</option>
            <option value="mid">Mid level</option>
            <option value="senior">Senior level</option>
          </select>
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button className="button-primary" type="submit" disabled={loading}>
          {loading ? "Searching..." : "Find Jobs That Match My Resume"}
        </button>
      </div>
    </form>
  );
}
