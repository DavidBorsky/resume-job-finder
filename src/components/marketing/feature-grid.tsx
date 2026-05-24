const features = [
  {
    title: "Drag-and-drop resume uploads",
    body: "Accept PDF resumes, parse text, and keep multiple versions organized by internship target.",
  },
  {
    title: "AI-style bullet optimization",
    body: "Rewrite experience bullets, improve wording, and generate stronger project descriptions with measurable impact.",
  },
  {
    title: "Job comparison engine",
    body: "Compare resumes against internship descriptions to surface match percentage, missing skills, and ATS risks.",
  },
  {
    title: "Engineering templates",
    body: "Use polished layouts designed for software, embedded systems, mechatronics, and robotics portfolios.",
  },
  {
    title: "Internship tracker",
    body: "Keep applications, follow-ups, and interview stages in a single dashboard built for student workflows.",
  },
  {
    title: "Admin and analytics",
    body: "Support user management, payment verification, and platform metrics from a dedicated operations surface.",
  },
];

export function FeatureGrid() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-200">Platform</p>
          <h2 className="mt-4 text-3xl font-semibold text-white md:text-4xl">Built like a modern SaaS, tuned for student outcomes.</h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.title} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
              <h3 className="text-xl font-semibold text-white">{feature.title}</h3>
              <p className="mt-3 leading-7 text-slate-300">{feature.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
