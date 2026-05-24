import { pricingTiers } from "@/data/mock";
import { PageShell } from "@/components/platform/page-shell";

export default function PricingPage() {
  return (
    <PageShell
      eyebrow="Pricing"
      title="Start free, upgrade when optimization becomes part of your weekly workflow."
      description="The architecture is ready for subscription billing, plan enforcement, and team-level admin capabilities."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {pricingTiers.map((tier) => (
          <article
            key={tier.name}
            className={`rounded-[2rem] border p-6 ${
              tier.highlighted ? "border-cyan-300/30 bg-cyan-400/10" : "border-white/10 bg-white/5"
            }`}
          >
            <p className="text-sm uppercase tracking-[0.2em] text-cyan-200">{tier.name}</p>
            <p className="mt-4 text-4xl font-semibold text-white">{tier.price}</p>
            <p className="mt-3 text-slate-300">{tier.description}</p>
            <ul className="mt-5 space-y-3 text-sm text-slate-100">
              {tier.features.map((feature) => (
                <li key={feature}>• {feature}</li>
              ))}
            </ul>
            <button className="mt-6 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950">{tier.cta}</button>
          </article>
        ))}
      </div>
    </PageShell>
  );
}
