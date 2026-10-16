
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { getCurrentAdmin } from "@/lib/requireAdmin";
import { adminDb } from "@/lib/firebaseAdmin";
import ManagementClient, {
  type Dataset,
} from "@/components/admin/managementClient";

const collectionNames = [
  "users",
  "badges",
  "educationmodules",
  "levels",
  "wasteCategories",
];

function serializeValue(value: unknown): unknown {
  if (
    value !== null &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().toISOString();
  }

  if (Array.isArray(value)) {
    return value.map(serializeValue);
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        serializeValue(item),
      ])
    );
  }

  return value;
}

async function ManagementData() {
  await connection();

  const admin = await getCurrentAdmin();

  if (!admin) {
    redirect("/");
  }

  const datasets: Dataset[] = await Promise.all(
    collectionNames.map(async (name) => {
      try {
        const snapshot = await adminDb
          .collection(name)
          .limit(300)
          .get();

        const rows = snapshot.docs.map((doc) => ({
          ...Object.fromEntries(
            Object.entries(doc.data()).map(([key, value]) => [
              key,
              serializeValue(value),
            ])
          ),
          id: doc.id,
        }));

        return {
          name,
          rows,
        };
      } catch (error) {
        console.error(`Failed to load ${name}:`, error);

        return {
          name,
          rows: [],
          error: true,
        };
      }
    })
  );

  return <ManagementClient datasets={datasets} />;
}

export default function ManagementPage() {
  return (
    <Suspense fallback={null}>
      <ManagementData />
    </Suspense>
  );
}
