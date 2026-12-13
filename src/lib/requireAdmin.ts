import "server-only";

import { cookies } from "next/headers";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { connection } from "next/server";

export const ADMIN_COOKIE_NAME = "trash_hunt_admin_session";

export type AdminRole = "admin" | "super_admin";

export type CurrentAdmin = {
  uid: string;
  email: string;
  adminName: string;
  role: AdminRole;
};

export function isAdminRole(value: unknown): value is AdminRole {
  return value === "admin" || value === "super_admin";
}

export async function getCurrentAdmin(): Promise<CurrentAdmin | null> {
  await connection();

  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!sessionCookie) {
    return null;
  }

  try {

    const decoded = await adminAuth.verifySessionCookie(
      sessionCookie,
      true
    );

    const adminSnapshot = await adminDb
      .collection("admins")
      .doc(decoded.uid)
      .get();

    if (!adminSnapshot.exists) {
      return null;
    }

    const data = adminSnapshot.data();

    if (!data || data.isActive !== true) {
      return null;
    }

    if (!isAdminRole(data.role)) {
      return null;
    }

    const authUser = await adminAuth.getUser(decoded.uid);

    if (authUser.disabled || !authUser.emailVerified) {
      return null;
    }

    return {
      uid: decoded.uid,
      email: authUser.email ?? "",
      adminName: data.adminName ?? "Administrator",
      role: data.role,
    };
  } catch (error) {
    console.error("Admin authorization failed:", error);
    return null;
  }
}

export async function getCurrentSuperAdmin() {
  const admin = await getCurrentAdmin();

  if (!admin || admin.role !== "super_admin") {
    return null;
  }

  return admin;
}
