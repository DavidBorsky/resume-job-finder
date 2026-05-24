import Link from "next/link";

const links = [
  { href: "/upload", label: "Upload" },
  { href: "/jobs", label: "Search & Results" },
  { href: "/tracker", label: "Tracker" },
  { href: "/settings", label: "Settings" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/90 backdrop-blur">
      <div className="container-shell flex items-center justify-between py-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-600 text-sm font-semibold text-white">
            RJ
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900">Resume Job Finder</p>
            <p className="text-xs text-slate-500">Upload your resume. Find matching jobs faster.</p>
          </div>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="transition hover:text-slate-950">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/auth" className="text-sm text-slate-500 transition hover:text-slate-950">
            Sign In
          </Link>
        </div>
      </div>
    </header>
  );
}
