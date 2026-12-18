
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { getCurrentAdmin } from "@/lib/requireAdmin";
import AdministratorManagementClient from "@/components/admin/administrators/administratorManagementClient";

async function AdministratorsContent() {
  await connection();

  const currentAdmin = await getCurrentAdmin();

  if (!currentAdmin) {
    redirect("/");
  }

  return (
    <AdministratorManagementClient
      currentUid={currentAdmin.uid}
      currentRole={currentAdmin.role}
    />
  );
}

export default function AdministratorsPage() {
  return (
    <Suspense 
      fallback={
        <div className="da-loading">
          Loading administrators details...
        </div>
      }
    >
      <AdministratorsContent />
    </Suspense>
  );
}