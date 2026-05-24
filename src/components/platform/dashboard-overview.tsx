import { internshipTracker, resumeLibrary } from "@/data/mock";

export function DashboardOverview() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-3">
        <MetricCard value="24" label="Applications tracked" />
        <MetricCard value="88%" label="Average resume match" />
        <MetricCard value="7" label="Saved job comparisons" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-cyan-200">Resume library</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">Multiple versions, targeted by role</h2>
            </div>
            <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-sm text-emerald-300">Pro feature</span>
          </div>
          <div className="mt-5 space-y-4">
            {resumeLibrary.map((resume) => (
              <div key={resume.id} className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-slate-950/70 p-4">
                <div>
                  <p className="font-semibold text-white">{resume.title}</p>
                  <p className="text-sm text-slate-400">{resume.specialty}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-300">{resume.updatedAt}</p>
                  <p className="text-lg font-semibold text-cyan-200">{resume.score}% match</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-200">Internship tracker</p>
          <div className="mt-5 space-y-4">
            {internshipTracker.map((application) => (
              <div key={application.id} className="rounded-3xl bg-slate-950/70 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-white">{application.company}</p>
                    <p className="text-sm text-slate-400">{application.role}</p>
                  </div>
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-200">
                    {application.status}
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-300">{application.focus}</p>
                <p className="mt-2 text-xs text-slate-500">Next checkpoint: {application.date}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
      <p className="text-4xl font-semibold text-white">{value}</p>
      <p className="mt-2 text-sm text-slate-400">{label}</p>
    </div>
  );
}
