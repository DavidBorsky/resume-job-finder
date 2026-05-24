import Link from "next/link";

export function Hero() {
  return (
    <section className="relative overflow-hidden px-6 pb-20 pt-16">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.18),_transparent_30%),radial-gradient(circle_at_bottom_right,_rgba(14,165,233,0.16),_transparent_35%)]" />
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-8">
          <div className="inline-flex rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-100">
            Built for software, embedded, and robotics internship applicants
          </div>
          <div className="space-y-5">
            <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-white md:text-7xl">
              Resume optimization that speaks recruiter and engineer.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-slate-300">
              Upload a resume, compare it against real internship descriptions, rewrite bullets, generate ATS-friendly
              versions, and track every application from one focused workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/resume-upload"
              className="rounded-full bg-cyan-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Launch Free Scan
            </Link>
            <Link
              href="/pricing"
              className="rounded-full border border-white/15 px-6 py-3 font-semibold text-white transition hover:border-white/30 hover:bg-white/5"
            >
              View Pricing
            </Link>
          </div>
        </div>
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-2xl shadow-cyan-950/20 backdrop-blur">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Live Match Scan</span>
              <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-sm text-emerald-300">88% match</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-cyan-400 to-sky-300" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl bg-slate-900/80 p-4">
                <p className="text-sm text-slate-400">Detected strengths</p>
                <ul className="mt-3 space-y-2 text-sm text-slate-200">
                  <li>ROS2 and Python alignment</li>
                  <li>Quantified project metrics</li>
                  <li>Embedded systems depth</li>
                </ul>
              </div>
              <div className="rounded-3xl bg-slate-900/80 p-4">
                <p className="text-sm text-slate-400">Suggested additions</p>
                <ul className="mt-3 space-y-2 text-sm text-slate-200">
                  <li>Gazebo simulation</li>
                  <li>CAN bus validation</li>
                  <li>Safety test ownership</li>
                </ul>
              </div>
            </div>
            <div className="rounded-3xl bg-slate-900/80 p-4">
              <p className="text-sm text-slate-400">Rewritten bullet preview</p>
              <p className="mt-3 text-sm leading-7 text-slate-100">
                Built a ROS2 perception pipeline that reduced object detection latency by 27% across indoor robotics
                test runs.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
