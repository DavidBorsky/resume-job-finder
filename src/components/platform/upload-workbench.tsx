'use client';

import { useMemo, useState } from "react";
import { sampleAnalysis } from "@/data/mock";
import { cn } from "@/lib/utils";

export function UploadWorkbench() {
  const [dragging, setDragging] = useState(false);
  const [jobDescription, setJobDescription] = useState(
    "Software/Robotics Internship: Looking for ROS2, Python, C++, embedded systems, testing, and strong project execution."
  );
  const analysis = useMemo(() => sampleAnalysis, []);

  return (
    <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
      <div className="space-y-6">
        <div
          className={cn(
            "rounded-[2rem] border border-dashed p-8 transition",
            dragging ? "border-cyan-300 bg-cyan-400/10" : "border-white/15 bg-white/5"
          )}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
          }}
        >
          <p className="text-lg font-semibold text-white">Drag and drop resume PDF</p>
          <p className="mt-2 text-slate-300">PDF parsing is wired for production architecture; demo mode uses sample text insights.</p>
          <label className="mt-6 inline-flex cursor-pointer rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950">
            Choose file
            <input type="file" accept=".pdf" className="hidden" />
          </label>
        </div>
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
          <label className="text-sm font-semibold text-slate-200">Internship or job description</label>
          <textarea
            value={jobDescription}
            onChange={(event) => setJobDescription(event.target.value)}
            className="mt-3 min-h-56 w-full rounded-3xl border border-white/10 bg-slate-950/70 px-4 py-4 text-sm text-slate-100 outline-none"
          />
          <button className="mt-4 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950">
            Analyze resume match
          </button>
        </div>
      </div>
      <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Analysis Preview</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">{analysis.matchScore}% match</h2>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-full border border-white/10 px-4 py-2 text-sm text-white"
          >
            Export PDF
          </button>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <InfoCard title="Strengths" items={analysis.strengths} />
          <InfoCard title="Skills to Add" items={analysis.suggestedSkills} />
          <InfoCard title="ATS Notes" items={analysis.atsNotes} />
          <InfoCard title="Project Descriptions" items={analysis.projectDescriptions} />
        </div>
        <div className="mt-4 rounded-3xl bg-slate-950/70 p-5">
          <p className="text-sm text-slate-400">Rewritten bullets</p>
          <ul className="mt-3 space-y-3 text-sm leading-7 text-slate-100">
            {analysis.rewrittenBullets.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function InfoCard({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-3xl bg-slate-950/70 p-5">
      <p className="text-sm text-slate-400">{title}</p>
      <ul className="mt-3 space-y-2 text-sm text-slate-100">
        {items.map((item) => (
          <li key={item}>• {item}</li>
        ))}
      </ul>
    </div>
  );
}
