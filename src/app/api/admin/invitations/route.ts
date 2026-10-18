import { NextRequest, NextResponse } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";

import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { sendInvitationEmail } from "@/lib/emailSender";
import {
  getCurrentSuperAdmin,
  isAdminRole,
} from "@/lib/requireAdmin";

import {
  createInvitationToken,
  hashInvitationToken,
  normalizeAdminEmail,
  INVITATION_EXPIRY_HOURS,
} from "@/lib/adminInvitations";

export async function POST(request: NextRequest) {
  const origin = new URL(request.url).origin;

  // Prevent cross-origin requests.
  if (request.headers.get("origin") !== origin) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  // Only Super Admins can invite administrators.
  const currentAdmin = await getCurrentSuperAdmin();

  if (!currentAdmin) {
    return NextResponse.json(
      { error: "Super Admin access required." },
      { status: 403 }
    );
  }

    if (!process.env.AUTH_EMAIL || !process.env.AUTH_PASS) {
    return NextResponse.json(
        {
        error: "Gmail SMTP is not configured.",
        },
        { status: 503 }
    );
    }

  // Read request body.
  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON." },
      { status: 400 }
    );
  }

  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    return NextResponse.json(
      { error: "Invalid invitation details." },
      { status: 400 }
    );
  }

  const body = input as Record<string, unknown>;

  const adminName =
    typeof body.adminName === "string"
      ? body.adminName.trim()
      : "";

  const email =
    typeof body.email === "string"
      ? normalizeAdminEmail(body.email)
      : "";

  const role = body.role;

  // Validate administrator information.
  if (
    adminName.length < 2 ||
    adminName.length > 100 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !isAdminRole(role)
  ) {
    return NextResponse.json(
      { error: "Invalid name, email, or role." },
      { status: 400 }
    );
  }

  try {
    // Check whether this email already belongs to an administrator.
    let existingUser;

    try {
      existingUser = await adminAuth.getUserByEmail(email);
    } catch (error: unknown) {
      if (
        typeof error !== "object" ||
        error === null ||
        !("code" in error) ||
        error.code !== "auth/user-not-found"
      ) {
        throw error;
      }
    }

    if (existingUser) {
      const adminDoc = await adminDb
        .collection("admins")
        .doc(existingUser.uid)
        .get();

      if (adminDoc.exists) {
        return NextResponse.json(
          {
            error:
              "This email already belongs to an administrator. Edit their existing account instead.",
          },
          { status: 409 }
        );
      }
    }

    // Generate secure invitation token.
    const token = createInvitationToken();
    const tokenHash = hashInvitationToken(token);

    const invitationRef = adminDb
      .collection("adminInvitations")
      .doc();

    // Invitation expires after 48 hours.
    const expiresAt = Timestamp.fromMillis(
      Date.now() +
        INVITATION_EXPIRY_HOURS * 60 * 60 * 1000
    );

    // Save invitation in Firestore.
    await invitationRef.set({
      adminName,
      email,
      role,
      tokenHash,
      status: "pending",
      invitedBy: currentAdmin.uid,
      createdAt: FieldValue.serverTimestamp(),
      expiresAt,
      acceptedAt: null,
      emailStatus: "pending",
    });

    // Generate invitation URL.
    const invitationUrl = new URL(
      "/accept-invite",
      origin
    );

    invitationUrl.searchParams.set(
      "id",
      invitationRef.id
    );

    invitationUrl.searchParams.set(
      "token",
      token
    );


    // Send administrator invitation using Nodemailer
    let emailMessageId: string;

    try {
      const emailResult = await sendInvitationEmail({
        to: email,
        adminName,
        role,
        invitationLink: invitationUrl.toString(),
      });

      emailMessageId = emailResult.messageId;
    } catch (emailError) {
      console.error("Invitation email failed:", emailError);

      await invitationRef.update({
        emailStatus: "failed",
        emailError:
          emailError instanceof Error
            ? emailError.message
            : "Unknown email error",
      });

      return NextResponse.json(
        {
          success: false,
          emailSent: false,
          error:
            "Invitation created, but the email could not be sent.",
        },
        { status: 502 }
      );
    }

    // Update Firestore after SMTP accepts the email.
    try {
      await invitationRef.update({
        emailStatus: "sent",
        emailMessageId,
        emailSentAt: FieldValue.serverTimestamp(),
      });
    } catch (trackingError) {
      console.error(
        "Email sent, but Firestore tracking failed:",
        trackingError
      );
    }

    return NextResponse.json(
      {
        success: true,
        emailSent: true,
        email,
        invitationLink: invitationUrl.toString(),
        expiresAt: expiresAt.toDate().toISOString(),
        message: "Administrator invitation sent successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Create administrator invitation failed:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Unable to create or send administrator invitation.",
      },
      { status: 500 }
    );
  }
}
