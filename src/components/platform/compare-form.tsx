'use client';

import { useState, useTransition } from "react";
import type { ResumeAnalysis } from "@/types";
import { sampleAnalysis } from "@/data/mock";

export function CompareForm() {
  const [resumeText, setResumeText] = useState("Robotics engineer with ROS2, Python, embedded systems, and autonomous rover project work.");
  const [jobDescription, setJobDescription] = useState("Looking for a robotics intern with ROS2, C++, simulation, testing, and collaboration skills.");
  const [result, setResult] = useState<ResumeAnalysis>(sampleAnalysis);
  const [isPending, startTransition] = useTransition();

  async function handleAnalyze() {
    startTransition(async () => {
      const response = await fetch("/api/demo/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, jobDescription }),
      });
      const json = (await response.json()) as ResumeAnalysis;
      setResult(json);
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_0.95fr]">
      <div className="space-y-6">
        <textarea
          value={resumeText}
          onChange={(event) => setResumeText(event.target.value)}
          className="min-h-64 w-full rounded-[2rem] border border-white/10 bg-white/5 p-5 text-sm text-slate-100 outline-none"
        />
        <textarea
          value={jobDescription}
          onChange={(event) => setJobDescription(event.target.value)}
          className="min-h-64 w-full rounded-[2rem] border border-white/10 bg-white/5 p-5 text-sm text-slate-100 outline-none"
        />
        <button
          onClick={handleAnalyze}
          className="rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950"
        >
          {isPending ? "Analyzing..." : "Compare Resume"}
        </button>
      </div>
      <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
        <p className="text-sm uppercase tracking-[0.25em] text-cyan-200">Match result</p>
        <h2 className="mt-3 text-5xl font-semibold text-white">{result.matchScore}%</h2>
        <div className="mt-6 grid gap-4">
          <Panel title="Suggested skills" items={result.suggestedSkills} />
          <Panel title="Summary improvement" items={[result.improvedSummary]} />
          <Panel title="Bullet rewrites" items={result.rewrittenBullets} />
        </div>
      </div>
    </div>
  );
}

function Panel({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-3xl bg-slate-950/70 p-5">
      <p className="text-sm text-slate-400">{title}</p>
      <ul className="mt-3 space-y-2 text-sm leading-7 text-slate-100">
        {items.map((item) => (
          <li key={item}>• {item}</li>
        ))}
      </ul>
    </div>
  );
}
