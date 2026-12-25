import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (!session.isPlatformAdmin && session.roleCode !== "platform_super_admin") {
    redirect("/dashboard");
  }

  return (
    <AppShell session={session} isAdminShell>
      {children}
    </AppShell>
  );
}
