import { AdminPanels } from "@/components/platform/admin-panels";
import { PageShell } from "@/components/platform/page-shell";

export default function AdminPage() {
  return (
    <PageShell
      eyebrow="Admin"
      title="Operate the platform with user controls, payment checks, and analytics."
      description="This page is structured for admin-only access in production and includes the foundations for support, finance, and compliance workflows."
    >
      <AdminPanels />
    </PageShell>
  );
}
