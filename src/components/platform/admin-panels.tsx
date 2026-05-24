const users = [
  { email: "maya@school.edu", plan: "pro", status: "Active" },
  { email: "ryan@school.edu", plan: "free", status: "Awaiting payment review" },
  { email: "teamlead@roboticsclub.org", plan: "team", status: "Active" },
];

const analytics = [
  { label: "MRR", value: "$1,840" },
  { label: "Free-to-Pro Conversion", value: "14.2%" },
  { label: "Weekly Scans", value: "428" },
];

export function AdminPanels() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-3">
        {analytics.map((item) => (
          <div key={item.label} className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-400">{item.label}</p>
            <p className="mt-3 text-3xl font-semibold text-white">{item.value}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
          <h2 className="text-2xl font-semibold text-white">User management</h2>
          <div className="mt-5 space-y-4">
            {users.map((user) => (
              <div key={user.email} className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-slate-950/70 p-4">
                <div>
                  <p className="font-semibold text-white">{user.email}</p>
                  <p className="text-sm text-slate-400">Plan: {user.plan}</p>
                </div>
                <span className="rounded-full border border-white/10 px-3 py-1 text-sm text-slate-200">{user.status}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
          <h2 className="text-2xl font-semibold text-white">Payment verification</h2>
          <div className="mt-5 rounded-3xl bg-slate-950/70 p-5 text-sm leading-7 text-slate-300">
            <p>Wire Stripe webhooks into this panel to reconcile paid plans, refund events, and subscription state changes.</p>
            <ul className="mt-4 space-y-2">
              <li>• Review pending invoices and failed renewals</li>
              <li>• Confirm manual sponsorship payments</li>
              <li>• Export audit logs for support and compliance</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
