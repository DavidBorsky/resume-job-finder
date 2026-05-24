'use client';

import { useState, useTransition } from "react";

export function CoverLetterStudio() {
  const [company, setCompany] = useState("Boston Dynamics");
  const [role, setRole] = useState("Robotics Software Intern");
  const [content, setContent] = useState("");
  const [isPending, startTransition] = useTransition();

  async function generate() {
    startTransition(async () => {
      const response = await fetch("/api/demo/cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, role }),
      });
      const data = (await response.json()) as { content: string };
      setContent(data.content);
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
      <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
        <div className="space-y-4">
          <label className="block text-sm text-slate-300">
            Company
            <input
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none"
            />
          </label>
          <label className="block text-sm text-slate-300">
            Role
            <input
              value={role}
              onChange={(event) => setRole(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none"
            />
          </label>
        </div>
        <button
          onClick={generate}
          className="mt-5 rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950"
        >
          {isPending ? "Generating..." : "Generate Cover Letter"}
        </button>
      </div>
      <div className="rounded-[2rem] border border-white/10 bg-slate-950/70 p-6">
        <p className="text-sm uppercase tracking-[0.25em] text-cyan-200">Generated draft</p>
        <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-7 text-slate-100">
          {content || "Your generated cover letter will appear here."}
        </pre>
      </div>
    </div>
  );
}
