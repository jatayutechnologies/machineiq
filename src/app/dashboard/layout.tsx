import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { getStore, scopeByOrg, ensureStoreReady } from "@/lib/db";
import { AppShell } from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  const store = await ensureStoreReady();
  const unreadAlerts = scopeByOrg(store.alerts, session.organisationId).filter(
    (a) => a.status !== "resolved"
  ).length;

  return (
    <AppShell session={session} unreadAlerts={unreadAlerts}>
      {children}
    </AppShell>
  );
}
