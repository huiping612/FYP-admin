
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";

import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import {
  getCurrentSuperAdmin,
  isAdminRole,
} from "@/lib/requireAdmin";

type Context = {
  params: Promise<{ uid: string }>;
};

type AdminUpdate = {
  adminName: string;
  role: "admin" | "super_admin";
  isActive: boolean;
};

const adminsCollection = adminDb.collection("admins");

// All administrator mutation endpoints should use this same lock.
const accessControlRef = adminDb
  .collection("_system")
  .doc("adminAccessControl");

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");

  return origin === new URL(request.url).origin;
}

function isValidUid(uid: string): boolean {
  return (
    uid.length > 0 &&
    uid.length <= 128 &&
    !uid.includes("/")
  );
}

function parseUpdate(value: unknown): AdminUpdate | null {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return null;
  }

  const input = value as Record<string, unknown>;

  if (
    typeof input.adminName !== "string" ||
    input.adminName.trim().length < 2 ||
    input.adminName.trim().length > 100 ||
    !isAdminRole(input.role) ||
    typeof input.isActive !== "boolean"
  ) {
    return null;
  }

  return {
    adminName: input.adminName.trim(),
    role: input.role,
    isActive: input.isActive,
  };
}

function getErrorResponse(error: unknown, action: string) {
  if (error instanceof Error) {
    if (error.message === "ADMIN_NOT_FOUND") {
      return jsonError("Administrator not found.", 404);
    }

    if (error.message === "LAST_SUPER_ADMIN") {
      return jsonError(
        "At least one active Super Admin must remain.",
        400
      );
    }

    if (error.message === "SELF_ACCESS_CHANGE") {
      return jsonError(
        "You cannot remove your own Super Admin access.",
        400
      );
    }

    if (error.message === "INVALID_ADMIN_ROLE") {
      return jsonError("Invalid existing administrator role.", 400);
    }
  }

  console.error(`Administrator ${action} failed:`, error);

  return jsonError(`Unable to ${action} administrator.`, 500);
}

// PATCH: Edit administrator
export async function PATCH(
  request: NextRequest,
  context: Context
) {
  if (!isSameOrigin(request)) {
    return jsonError("Invalid request origin.", 403);
  }

  const currentAdmin = await getCurrentSuperAdmin();

  if (!currentAdmin) {
    return jsonError("Super Admin access required.", 403);
  }

  const { uid } = await context.params;

  if (!isValidUid(uid)) {
    return jsonError("Invalid administrator UID.", 400);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request.", 400);
  }

  const update = parseUpdate(body);

  if (!update) {
    return jsonError("Invalid administrator details.", 400);
  }

  if (
    uid === currentAdmin.uid &&
    (update.role !== "super_admin" || !update.isActive)
  ) {
    return jsonError(
      "You cannot remove your own Super Admin access.",
      400
    );
  }

  try {
    // Verify the Firebase Authentication account exists.
    await adminAuth.getUser(uid);

    const targetRef = adminsCollection.doc(uid);

    let accessChanged = false;

    await adminDb.runTransaction(async (transaction) => {
      // Read the shared control document first.
      const controlSnapshot = await transaction.get(
        accessControlRef
      );

      const targetSnapshot = await transaction.get(targetRef);

      if (!targetSnapshot.exists) {
        throw new Error("ADMIN_NOT_FOUND");
      }

      const target = targetSnapshot.data()!;

      if (!isAdminRole(target.role)) {
        throw new Error("INVALID_ADMIN_ROLE");
      }

      accessChanged =
        target.role !== update.role ||
        target.isActive !== update.isActive;

      const removesActiveSuperAdmin =
        target.role === "super_admin" &&
        target.isActive === true &&
        (update.role !== "super_admin" || !update.isActive);

      if (removesActiveSuperAdmin) {
        const activeSuperAdmins = await transaction.get(
          adminsCollection
            .where("role", "==", "super_admin")
            .where("isActive", "==", true)
        );

        if (activeSuperAdmins.size <= 1) {
          throw new Error("LAST_SUPER_ADMIN");
        }
      }

      // All reads are complete before writes.
      transaction.set(
        accessControlRef,
        {
          revision:
            (controlSnapshot.data()?.revision ?? 0) + 1,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      transaction.update(targetRef, {
        adminName: update.adminName,
        role: update.role,
        isActive: update.isActive,
        updatedAt: FieldValue.serverTimestamp(),
      });
    });

    // Invalidate Firebase refresh tokens when access changes.
    // Existing session cookies are checked with revocation enabled
    // in your getCurrentAdmin() helper.
    if (accessChanged) {
      try {
        await adminAuth.revokeRefreshTokens(uid);
      } catch (error) {
        console.error("Token revocation failed:", error);

        return NextResponse.json(
          {
            success: true,
            warning:
              "Administrator updated, but token revocation failed. Retry revocation.",
          },
          { status: 200 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Administrator updated successfully.",
    });
  } catch (error) {
    return getErrorResponse(error, "update");
  }
}

// DELETE: Remove administrator access
export async function DELETE(
  request: NextRequest,
  context: Context
) {
  if (!isSameOrigin(request)) {
    return jsonError("Invalid request origin.", 403);
  }

  const currentAdmin = await getCurrentSuperAdmin();

  if (!currentAdmin) {
    return jsonError("Super Admin access required.", 403);
  }

  const { uid } = await context.params;

  if (!isValidUid(uid)) {
    return jsonError("Invalid administrator UID.", 400);
  }

  if (uid === currentAdmin.uid) {
    return jsonError(
      "You cannot remove your own administrator access.",
      400
    );
  }

  try {
    const targetRef = adminsCollection.doc(uid);

    await adminDb.runTransaction(async (transaction) => {
      const controlSnapshot = await transaction.get(
        accessControlRef
      );

      const targetSnapshot = await transaction.get(targetRef);

      if (!targetSnapshot.exists) {
        throw new Error("ADMIN_NOT_FOUND");
      }

      const target = targetSnapshot.data()!;

      if (target.role === "super_admin" && target.isActive === true) {
        const activeSuperAdmins = await transaction.get(
          adminsCollection
            .where("role", "==", "super_admin")
            .where("isActive", "==", true)
        );

        if (activeSuperAdmins.size <= 1) {
          throw new Error("LAST_SUPER_ADMIN");
        }
      }

      transaction.set(
        accessControlRef,
        {
          revision:
            (controlSnapshot.data()?.revision ?? 0) + 1,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      // Remove only the administrator record.
      // Keep the Firebase Authentication account.
      transaction.delete(targetRef);
    });

    try {
      await adminAuth.revokeRefreshTokens(uid);
    } catch (error) {
      console.error("Token revocation failed:", error);

      return NextResponse.json({
        success: true,
        warning:
          "Administrator access removed, but token revocation failed.",
      });
    }

    return NextResponse.json({
      success: true,
      message: "Administrator access removed successfully.",
    });
  } catch (error) {
    return getErrorResponse(error, "delete");
  }
}
