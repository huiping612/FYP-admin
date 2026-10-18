import { NextRequest, NextResponse } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";

import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { isAdminRole } from "@/lib/requireAdmin";

import {
  hashInvitationToken,
  isValidInvitationToken,
  normalizeAdminEmail,
} from "@/lib/adminInvitations";

export async function POST(request: NextRequest) {
  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON." },
      { status: 400 }
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }

  const input = body as Record<string, unknown>;

  const invitationId = input.invitationId;
  const token = input.token;
  const idToken = input.idToken;

  if (
    typeof invitationId !== "string" ||
    !/^[A-Za-z0-9]{1,128}$/.test(invitationId) ||
    !isValidInvitationToken(token) ||
    typeof idToken !== "string"
  ) {
    return NextResponse.json(
      { error: "Invalid invitation request." },
      { status: 400 }
    );
  }

  try {
    const decoded = await adminAuth.verifyIdToken(
      idToken,
      true
    );

    const authUser = await adminAuth.getUser(decoded.uid);

    if (
      authUser.disabled ||
      !authUser.email ||
      !authUser.emailVerified
    ) {
      return NextResponse.json(
        {
          error:
            "You must verify your email before accepting the invitation.",
        },
        { status: 403 }
      );
    }

    const invitationRef = adminDb
      .collection("adminInvitations")
      .doc(invitationId);

    const adminRef = adminDb
      .collection("admins")
      .doc(decoded.uid);

    // Shared with administrator mutation routes.
    const controlRef = adminDb
      .collection("_system")
      .doc("adminAccessControl");

    await adminDb.runTransaction(async (transaction) => {
      const controlSnapshot = await transaction.get(controlRef);
      const invitationSnapshot = await transaction.get(invitationRef);
      const existingAdmin = await transaction.get(adminRef);

      if (!invitationSnapshot.exists) {
        throw new Error("INVALID_INVITATION");
      }

      const invitation = invitationSnapshot.data()!;

      if (
        invitation.status !== "pending" ||
        invitation.tokenHash !== hashInvitationToken(token) ||
        !isAdminRole(invitation.role) ||
        typeof invitation.email !== "string" ||
        !(
          invitation.expiresAt instanceof Timestamp
        ) ||
        invitation.expiresAt.toMillis() <= Date.now()
      ) {
        throw new Error("INVALID_INVITATION");
      }

      if (
        normalizeAdminEmail(authUser.email!) !==
        normalizeAdminEmail(invitation.email)
      ) {
        throw new Error("EMAIL_MISMATCH");
      }

      if (existingAdmin.exists) {
        throw new Error("ALREADY_ADMIN");
      }

      const revision = controlSnapshot.data()?.revision;

      transaction.set(
        controlRef,
        {
          revision:
            typeof revision === "number" ? revision + 1 : 1,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      transaction.create(adminRef, {
        adminName: invitation.adminName,
        email: normalizeAdminEmail(authUser.email!),
        role: invitation.role,
        isActive: true,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      transaction.update(invitationRef, {
        status: "accepted",
        acceptedBy: decoded.uid,
        acceptedAt: FieldValue.serverTimestamp(),
      });
    });

    return NextResponse.json({
      success: true,
      message: "Administrator invitation accepted.",
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "EMAIL_MISMATCH") {
        return NextResponse.json(
          {
            error:
              "You must sign in using the invited email address.",
          },
          { status: 403 }
        );
      }

      if (error.message === "ALREADY_ADMIN") {
        return NextResponse.json(
          { error: "This account is already an administrator." },
          { status: 409 }
        );
      }

      if (error.message === "INVALID_INVITATION") {
        return NextResponse.json(
          { error: "Invitation is invalid, expired, or already used." },
          { status: 400 }
        );
      }
    }

    console.error("Accept invitation failed:", error);

    return NextResponse.json(
      { error: "Unable to accept invitation." },
      { status: 500 }
    );
  }
}
