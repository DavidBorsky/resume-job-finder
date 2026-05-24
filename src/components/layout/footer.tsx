import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="container-shell flex flex-col gap-6 py-10 text-sm text-slate-500 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-semibold text-slate-900">Resume Job Finder</p>
          <p>Simple resume-to-job matching for faster daily applications.</p>
        </div>
        <div className="flex gap-4">
          <Link href="/upload">Upload</Link>
          <Link href="/jobs">Search Jobs</Link>
          <Link href="/tracker">Tracker</Link>
          <Link href="/legal/privacy">Privacy</Link>
          <Link href="/legal/terms">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
