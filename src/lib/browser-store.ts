"use client";

import { DEFAULT_FILTERS, DEFAULT_SETTINGS, PERSISTED_RESULTS_VERSION, STORAGE_KEYS, type PersistedResults } from "@/lib/db";
import type { JobSearchFilters } from "@/types/job";
import type { SearchHistoryEntry, TrackedJob } from "@/types/match";
import type { ResumeRecord } from "@/types/resume";
import type { UserSettings } from "@/types/user";

const STORE_EVENT = "resume-job-finder:storage";
const LEGACY_DEFAULT_CATEGORIES = ["Administrative", "Customer Service", "Healthcare", "Education"];
const LEGACY_DEFAULT_TITLES = ["Administrative Assistant", "Customer Service Representative"];

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;

  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(STORE_EVENT));
}

export function subscribeBrowserStore(onChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleChange = () => onChange();

  window.addEventListener("storage", handleChange);
  window.addEventListener(STORE_EVENT, handleChange);

  return () => {
    window.removeEventListener("storage", handleChange);
    window.removeEventListener(STORE_EVENT, handleChange);
  };
}

export function getResumes() {
  return readJson<ResumeRecord[]>(STORAGE_KEYS.resumes, []);
}

export function saveResumes(resumes: ResumeRecord[]) {
  writeJson(STORAGE_KEYS.resumes, resumes);
}

export function getActiveResumeId() {
  return readJson<string | null>(STORAGE_KEYS.activeResumeId, null);
}

export function setActiveResumeId(resumeId: string) {
  writeJson(STORAGE_KEYS.activeResumeId, resumeId);
}

export function getSettings() {
  const settings = readJson<UserSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);

  const hasLegacyCategories =
    settings.preferredJobCategories.length === LEGACY_DEFAULT_CATEGORIES.length &&
    settings.preferredJobCategories.every((value, index) => value === LEGACY_DEFAULT_CATEGORIES[index]);
  const hasLegacyTitles =
    settings.desiredTitles.length === LEGACY_DEFAULT_TITLES.length &&
    settings.desiredTitles.every((value, index) => value === LEGACY_DEFAULT_TITLES[index]);

  if (!hasLegacyCategories && !hasLegacyTitles) {
    return settings;
  }

  const normalizedSettings = {
    ...settings,
    preferredJobCategories: hasLegacyCategories ? [] : settings.preferredJobCategories,
    desiredTitles: hasLegacyTitles ? [] : settings.desiredTitles,
  };

  writeJson(STORAGE_KEYS.settings, normalizedSettings);
  return normalizedSettings;
}

export function saveSettings(settings: UserSettings) {
  writeJson(STORAGE_KEYS.settings, settings);
}

export function getTrackerJobs() {
  return readJson<TrackedJob[]>(STORAGE_KEYS.tracker, []);
}

export function saveTrackerJobs(jobs: TrackedJob[]) {
  writeJson(STORAGE_KEYS.tracker, jobs);
}

export function getPersistedResults() {
  const results = readJson<PersistedResults | null>(STORAGE_KEYS.results, null);
  if (!results) return null;
  if (results.version !== PERSISTED_RESULTS_VERSION) {
    writeJson(STORAGE_KEYS.results, null);
    return null;
  }
  return results;
}

export function savePersistedResults(results: PersistedResults) {
  writeJson(STORAGE_KEYS.results, results);
}

export function clearPersistedResults() {
  writeJson(STORAGE_KEYS.results, null);
}

export function getSearchHistory() {
  return readJson<SearchHistoryEntry[]>(STORAGE_KEYS.searchHistory, []);
}

export function saveSearchHistory(history: SearchHistoryEntry[]) {
  writeJson(STORAGE_KEYS.searchHistory, history);
}

export function getLastFilters() {
  return readJson<JobSearchFilters>(STORAGE_KEYS.lastFilters, DEFAULT_FILTERS);
}

export function saveLastFilters(filters: JobSearchFilters) {
  writeJson(STORAGE_KEYS.lastFilters, filters);
}
