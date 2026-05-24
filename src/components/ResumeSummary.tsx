import type { ResumeProfile } from "@/types/resume";

type ResumeSummaryProps = {
  profile: ResumeProfile;
};

export function ResumeSummary({ profile }: ResumeSummaryProps) {
  const profileSignals = [
    { label: "Skills detected", value: profile.skills.length },
    { label: "Past titles", value: profile.pastJobTitles.length },
    { label: "Industries", value: profile.industries.length },
    { label: "Tools", value: profile.tools.length },
  ];

  return (
    <div className="panel p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <p className="eyebrow">Resume Profile</p>
          <h3 className="mt-4 text-2xl font-semibold text-slate-950">{profile.name || "Resume Summary"}</h3>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {profile.summary || "Upload a resume to see the extracted profile summary."}
          </p>
        </div>
        <div className="grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 sm:text-right">
          <span>{profile.location || "Philadelphia / South Jersey"}</span>
          <span>{profile.email || "No email detected yet"}</span>
          <span>{profile.phone || "No phone detected yet"}</span>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {profileSignals.map((signal) => (
          <div key={signal.label} className="subtle-card">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{signal.label}</p>
            <p className="mt-3 text-2xl font-semibold text-slate-950">{signal.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryList title="Skills" items={profile.skills} />
        <SummaryList title="Past Job Titles" items={profile.pastJobTitles} />
        <SummaryList title="Industries" items={profile.industries} />
        <SummaryList title="Possible Job Categories" items={profile.possibleJobCategories} />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <SummaryList title="Tools and Software" items={profile.tools} />
        <SummaryList title="Strengths" items={profile.strengths} />
      </div>
    </div>
  );
}

function SummaryList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="subtle-card">
      <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.length > 0 ? (
          items.map((item) => (
            <span key={item} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
              {item}
            </span>
          ))
        ) : (
          <span className="text-sm text-slate-500">Nothing detected yet.</span>
        )}
      </div>
    </div>
  );
}
