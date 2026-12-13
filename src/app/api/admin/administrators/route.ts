import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { getCurrentAdmin } from "@/lib/requireAdmin";
import { connection } from "next/server";

export async function GET() {
  await connection();
  
  const currentAdmin = await getCurrentAdmin();

  if (!currentAdmin) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const snapshot = await adminDb
      .collection("admins")
      .limit(300)
      .get();

    const administrators = snapshot.docs.map((doc) => {
      const data = doc.data();

      return {
        uid: doc.id,
        adminName: data.adminName ?? "Administrator",
        email: data.email ?? "",
        role: data.role ?? "admin",
        isActive: data.isActive === true,
      };
    });

    return NextResponse.json({
      administrators,
      canManage: currentAdmin.role === "super_admin",
      currentUid: currentAdmin.uid,
    });
  } catch (error) {
    console.error("Failed to load administrators:", error);

    return NextResponse.json(
      { error: "Unable to load administrators." },
      { status: 500 }
    );
  }
}
