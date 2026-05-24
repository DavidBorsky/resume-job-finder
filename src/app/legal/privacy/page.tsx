export default function PrivacyPage() {
  return (
    <section className="container-shell py-16">
      <div className="mx-auto max-w-4xl panel p-8">
        <h1 className="text-4xl font-semibold text-slate-950">Privacy Policy</h1>
        <div className="mt-8 space-y-6 leading-8 text-slate-600">
          <p>
            Resume Job Finder stores resume text, search filters, saved jobs, and tracker notes only to deliver the features requested by the user.
          </p>
          <p>
            Production deployments should provide clear consent language, deletion controls, data-retention windows, and transparent disclosures for any third-party AI or job-search providers.
          </p>
          <p>
            The app should never submit job applications automatically without user approval, and sensitive resume data should be protected with restricted access, audit logging, and role-based controls.
          </p>
        </div>
      </div>
    </section>
  );
}
