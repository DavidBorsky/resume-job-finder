"use client";

import { useState } from "react";
import { DEFAULT_SETTINGS } from "@/lib/db";
import { getSettings, saveSettings } from "@/lib/browser-store";
import type { UserSettings } from "@/types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings>(() => (typeof window === "undefined" ? DEFAULT_SETTINGS : getSettings()));
  const [saved, setSaved] = useState(false);

  return (
    <div className="container-shell py-12">
      <div className="max-w-3xl">
        <p className="eyebrow">Settings</p>
        <h1 className="section-title mt-5">Choose your default location and job preferences.</h1>
        <p className="mt-4 text-lg text-slate-600">
          These settings prefill future searches so finding today&apos;s jobs takes less work.
        </p>
      </div>

      <form
        className="panel mt-8 max-w-4xl p-6"
        onSubmit={(event) => {
          event.preventDefault();
          saveSettings(settings);
          setSaved(true);
          window.setTimeout(() => setSaved(false), 1500);
        }}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Default location
            <input
              className="input-base"
              value={settings.defaultLocation}
              onChange={(event) => setSettings((current) => ({ ...current, defaultLocation: event.target.value }))}
            />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Search radius
            <input
              className="input-base"
              type="number"
              min={5}
              max={100}
              value={settings.searchRadius}
              onChange={(event) => setSettings((current) => ({ ...current, searchRadius: Number(event.target.value) }))}
            />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Minimum pay
            <input
              className="input-base"
              type="number"
              min={0}
              value={settings.minimumPay ?? ""}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  minimumPay: event.target.value ? Number(event.target.value) : undefined,
                }))
              }
            />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Experience level
            <select
              className="input-base"
              value={settings.experienceLevel}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  experienceLevel: event.target.value as UserSettings["experienceLevel"],
                }))
              }
            >
              <option value="open">Open to all</option>
              <option value="entry">Entry level</option>
              <option value="mid">Mid level</option>
              <option value="senior">Senior level</option>
            </select>
          </label>
        </div>

        <div className="mt-4 grid gap-4">
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Preferred job categories
            <input
              className="input-base"
              value={settings.preferredJobCategories.join(", ")}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  preferredJobCategories: event.target.value
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean),
                }))
              }
            />
          </label>
          <div className="grid gap-2 text-sm font-medium text-slate-700">
            <span>Remote preference</span>
            <div className="flex flex-wrap gap-2">
              {["remote", "hybrid", "onsite"].map((option) => {
                const active = settings.remotePreference.includes(option as (typeof settings.remotePreference)[number]);
                return (
                  <button
                    key={option}
                    type="button"
                    className={`rounded-full px-3 py-2 text-sm font-medium ${
                      active ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600"
                    }`}
                    onClick={() =>
                      setSettings((current) => ({
                        ...current,
                        remotePreference: active
                          ? current.remotePreference.filter((item) => item !== option)
                          : [...current.remotePreference, option as (typeof current.remotePreference)[number]],
                      }))
                    }
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid gap-2 text-sm font-medium text-slate-700">
            <span>Job types</span>
            <div className="flex flex-wrap gap-2">
              {["full-time", "part-time", "contract"].map((option) => {
                const active = settings.jobTypes.includes(option as (typeof settings.jobTypes)[number]);
                return (
                  <button
                    key={option}
                    type="button"
                    className={`rounded-full px-3 py-2 text-sm font-medium ${
                      active ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600"
                    }`}
                    onClick={() =>
                      setSettings((current) => ({
                        ...current,
                        jobTypes: active
                          ? current.jobTypes.filter((item) => item !== option)
                          : [...current.jobTypes, option as (typeof current.jobTypes)[number]],
                      }))
                    }
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Desired job titles
            <input
              className="input-base"
              value={settings.desiredTitles.join(", ")}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  desiredTitles: event.target.value
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean),
                }))
              }
            />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button className="button-primary" type="submit">
            Save Settings
          </button>
          {saved ? <span className="text-sm text-emerald-700">Settings saved.</span> : null}
        </div>
      </form>
    </div>
  );
}
