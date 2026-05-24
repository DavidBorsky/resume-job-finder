import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-4xl flex-col items-center justify-center px-6 text-center">
      <p className="text-sm uppercase tracking-[0.35em] text-cyan-200">404</p>
      <h1 className="mt-4 text-5xl font-semibold text-white">That page drifted out of the internship pipeline.</h1>
      <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
        The route could not be found. Head back to the dashboard or run a new resume scan.
      </p>
      <div className="mt-8 flex gap-4">
        <Link href="/" className="rounded-full bg-cyan-400 px-5 py-3 font-semibold text-slate-950">
          Home
        </Link>
        <Link href="/dashboard" className="rounded-full border border-white/10 px-5 py-3 font-semibold text-white">
          Dashboard
        </Link>
      </div>
    </section>
  );
}
