
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { getCurrentAdmin } from "@/lib/requireAdmin";
import { adminDb } from "@/lib/firebaseAdmin";

import { MANAGEMENT_COLLECTIONS } from "@/config/collections";
import { serializeFirestoreValue } from "@/utils/recordUtils";

import ManagementClient, {
  type Dataset,
} from "@/components/admin/management/managementClient";

async function ManagementData() {
  await connection();

  const admin = await getCurrentAdmin();

  if (!admin) {
    redirect("/");
  }

  const datasets: Dataset[] = await Promise.all(
    MANAGEMENT_COLLECTIONS.map(async (name) => {
      try {
        const snapshot = await adminDb
          .collection(name)
          .limit(300)
          .get();

        const rows = snapshot.docs.map((doc) => ({
          ...Object.fromEntries(
            Object.entries(doc.data()).map(([key, value]) => [
              key,
              serializeFirestoreValue(value),
            ])
          ),
          id: doc.id,
        }));

        return { name, rows };
      } catch (error) {
        console.error(`Failed to load ${name}:`, error);
        return { name, rows: [], error: true };
      }
    })
  );

  return <ManagementClient datasets={datasets} />;
}

export default function ManagementPage() {
  return (
    <Suspense 
      fallback={
        <div className="da-loading">
          Loading management details...
        </div>
      }
    >
      <ManagementData />
    </Suspense>
  );
}
