import { NextRequest, NextResponse } from "next/server";

import {
  FieldValue,
  Timestamp,
} from "firebase-admin/firestore";

import {
  adminAuth,
  adminDb,
} from "@/lib/firebaseAdmin";

export const maxDuration = 60;

// COLLECTIONS CONTAINING USER DATA

const ownedCollections = [
  "gameSessions",
  "quizSessions",
  "scannerResults",
  "userBadges",
  "dailyActivities",
] as const;

const reply = (status: number, message: string) =>
  NextResponse.json(
    { success: false, message },
    { status }
  );

export async function POST(request: NextRequest) {

  // VERIFY FIREBASE AUTHENTICATION TOKEN

  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer ([^\s]+)$/i)?.[1];

  if (!token) {
    return reply(
      401,
      "Please sign in and confirm your password."
    );
  }

  let uid: string;

  try {

    const decoded = await adminAuth.verifyIdToken(
      token,
      true
    );

    const now = Math.floor(Date.now() / 1000);

    // REQUIRE RECENT AUTHENTICATION

    if (
      !decoded.auth_time ||
      decoded.auth_time > now + 30 ||
      now - decoded.auth_time > 300
    ) {
      return reply(
        401,
        "Please confirm your password again."
      );
    }

    uid = decoded.uid;

  } catch {

    return reply(
      401,
      "Your session is not valid. Please sign in again."
    );

  }

  const marker = adminDb
    .collection("accountDeletionRequests")
    .doc(uid);

  const user = adminDb
    .collection("users")
    .doc(uid);

  try {

    // PREVENT ADMINISTRATOR ACCOUNT DELETION

    const admin = await adminDb
      .collection("admins")
      .doc(uid)
      .get();

    if (admin.exists) {
      return reply(
        403,
        "Administrator accounts cannot be deleted here."
      );
    }

    // MARK ACCOUNT AS BEING DELETED

    const allowed = await adminDb.runTransaction(
      async (transaction) => {

        const [profile, pending] = await Promise.all([
          transaction.get(user),
          transaction.get(marker),
        ]);

        if (!profile.exists && !pending.exists) {
          return false;
        }

        if (!pending.exists) {
          transaction.set(marker, {
            startedAt: FieldValue.serverTimestamp(),
          });
        }

        return true;
      }
    );

    if (!allowed) {
      return reply(404, "Player profile not found.");
    }

    const deadline = Date.now() + 40_000;

    // DELETE USER-OWNED COLLECTION RECORDS

    for (const collectionName of ownedCollections) {

      while (true) {

        if (Date.now() >= deadline) {
          throw new Error("Deletion time budget exceeded");
        }

        const snapshot = await adminDb
          .collection(collectionName)
          .where("userId", "==", uid)
          .limit(200)
          .get();

        if (snapshot.empty) {
          break;
        }

        const batch = adminDb.batch();

        snapshot.docs.forEach((document) => {
          batch.delete(document.ref);
        });

        await batch.commit();
      }
    }

    // DELETE USER STREAK

    await adminDb.recursiveDelete(
      adminDb.collection("userStreaks").doc(uid)
    );

    // DELETE USER PROFILE

    await adminDb.recursiveDelete(user);

    // DELETE FIREBASE AUTHENTICATION ACCOUNT

    try {

      await adminAuth.deleteUser(uid);

    } catch (error) {

      if (
        (error as { code?: string })?.code !==
        "auth/user-not-found"
      ) {
        throw error;
      }
    }

    // SCHEDULE TEMPORARY MARKER EXPIRATION

    try {

      await marker.set({
        expiresAt: Timestamp.fromMillis(
          Date.now() + 24 * 60 * 60 * 1000
        ),
      });

    } catch {

      console.error(
        "Account deleted; marker expiry needs attention."
      );

    }

    return NextResponse.json({
      success: true,
    });

  } catch (error) {

    console.error("Account deletion did not finish.", error);

    return reply(
      503,
      "Deletion could not be completed. " +
      "Please retry with your password. " +
      "Some records may already have been removed."
    );

  }
}