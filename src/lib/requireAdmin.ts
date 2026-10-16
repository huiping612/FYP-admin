
import "server-only";

import { cookies } from "next/headers";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";

const COOKIE_NAME = "trash_hunt_admin_session";

export async function getCurrentAdmin() {
  try {
    const cookieStore = await cookies();

    const sessionCookie =
      cookieStore.get(COOKIE_NAME)?.value;

    if (!sessionCookie) {
      return null;
    }

    const decoded = await adminAuth.verifySessionCookie(
      sessionCookie,
      true
    );

    const adminSnapshot = await adminDb
      .collection("admins")
      .doc(decoded.uid)
      .get();

    if (
      !adminSnapshot.exists ||
      adminSnapshot.data()?.isActive !== true
    ) {
      return null;
    }

    return {
      uid: decoded.uid,
      email: decoded.email ?? "",
      adminName:
        adminSnapshot.data()?.adminName ?? "Administrator",
      role: adminSnapshot.data()?.role ?? "admin",
    };
  } catch {
    return null;
  }
}
