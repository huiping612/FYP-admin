
import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { isAdminRole } from "@/lib/requireAdmin";


const SESSION_DURATION = 5 * 24 * 60 * 60 * 1000;
const COOKIE_NAME = "trash_hunt_admin_session";

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");

  return origin !== null &&
    origin === new URL(request.url).origin;
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request)) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const idToken = body?.idToken;

    if (typeof idToken !== "string" || !idToken) {
      return NextResponse.json(
        { error: "Firebase ID token is required." },
        { status: 400 }
      );
    }

    // Verify the Firebase ID token.
    const decodedToken = await adminAuth.verifyIdToken(
      idToken,
      true
    );

    // Require a recent login before issuing a session.
    const nowInSeconds = Math.floor(Date.now() / 1000);

    if (
      !decodedToken.auth_time ||
      nowInSeconds - decodedToken.auth_time > 5 * 60
    ) {
      return NextResponse.json(
        { error: "Please sign in again." },
        { status: 401 }
      );
    }

    // Check administrator access in Firestore.
    const adminSnapshot = await adminDb
      .collection("admins")
      .doc(decodedToken.uid)
      .get();

    if (
      !adminSnapshot.exists ||
      adminSnapshot.data()?.isActive !== true
    ) {
      return NextResponse.json(
        { error: "Administrator access denied." },
        { status: 403 }
      );
    }

    const adminData = adminSnapshot.data();

    if (
      !adminSnapshot.exists ||
      adminData?.isActive !== true ||
      !isAdminRole(adminData.role)
    ) {
      return NextResponse.json(
        { error: "Administrator access denied." },
        { status: 403 }
      );
    }

    const authUser = await adminAuth.getUser(decodedToken.uid);

    console.log("========== ADMIN LOGIN DEBUG ==========");

    console.log("Firebase Project:", adminAuth.app.options.projectId);

    console.log("Authenticated UID:", decodedToken.uid);

    console.log("Authenticated Email:", decodedToken.email);

    console.log("Firebase User Email:", authUser.email);

    console.log("Email Verified:", authUser.emailVerified);

    console.log("Account Disabled:", authUser.disabled);

    console.log("Admin Role:", adminData?.role);

    console.log("Admin Active:", adminData?.isActive);

    console.log("=======================================");

    if (authUser.disabled) {
      return NextResponse.json(
        { error: "This administrator account has been disabled." },
        { status: 403 }
      );
    }

    if (!authUser.emailVerified) {
      return NextResponse.json(
        { error: "Please verify your email before signing in." },
        { status: 403 }
      );
    }

    // Create a server-side Firebase session.
    const sessionCookie =
      await adminAuth.createSessionCookie(idToken, {
        expiresIn: SESSION_DURATION,
      });

    const response = NextResponse.json({
      success: true,
      message: "Administrator session created.",
    });

    response.cookies.set({
      name: COOKIE_NAME,
      value: sessionCookie,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION / 1000,
    });

    return response;
  } catch (error) {
    console.error("Admin session error:", error);

    return NextResponse.json(
      { error: "Unable to create administrator session." },
      { status: 401 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  const response = NextResponse.json({
    success: true,
  });

  response.cookies.set({
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}
