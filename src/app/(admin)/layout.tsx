
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { getCurrentAdmin } from "@/lib/requireAdmin";
import AdminShell from "@/components/admin/adminShell";

interface AdminLayoutProps {
  children: ReactNode;
}

async function AdminAuthGuard({
  children,
}: AdminLayoutProps) {
  await connection();

  const admin = await getCurrentAdmin();

  if (!admin) {
    redirect("/");
  }

  return (
  <AdminShell
    adminName={admin.adminName}
    adminRole={admin.role}
  >
    {children}
  </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: AdminLayoutProps) {
  return (
    <Suspense fallback={null}>
      <AdminAuthGuard>{children}</AdminAuthGuard>
    </Suspense>
  );
}
