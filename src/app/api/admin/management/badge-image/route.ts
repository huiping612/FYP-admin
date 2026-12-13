import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { getCurrentAdmin } from "@/lib/requireAdmin";
import { COLLECTIONS } from "@/config/collections";

export async function GET(request: NextRequest) {
  await connection();

  try {
    const admin = await getCurrentAdmin();

    if (!admin) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    const badgeId =
      request.nextUrl.searchParams.get("badgeId") ?? "";

    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(badgeId)) {
      return NextResponse.json(
        { error: "Invalid badge ID." },
        { status: 400 }
      );
    }

    const snapshot = await adminDb
      .collection(COLLECTIONS.BADGE_IMAGES)
      .doc(badgeId)
      .get();

    if (!snapshot.exists) {
      return NextResponse.json(
        { error: "Badge image not found." },
        { status: 404 }
      );
    }

    const data = snapshot.data();

    const contentType = data?.contentType;

    if (
      contentType !== "image/png" &&
      contentType !== "image/jpeg"
    ) {
      return NextResponse.json(
        { error: "Unsupported image type." },
        { status: 415 }
      );
    }

    const raw = data?.imageData;

    let imageBytes: Buffer;

    if (Buffer.isBuffer(raw)) {
      imageBytes = raw;
    } else if (raw instanceof Uint8Array) {
      imageBytes = Buffer.from(raw);
    } else if (
      raw &&
      typeof raw.toUint8Array === "function"
    ) {
      imageBytes = Buffer.from(raw.toUint8Array());
    } else {
      return NextResponse.json(
        { error: "Invalid stored image." },
        { status: 500 }
      );
    }

    return new NextResponse(new Uint8Array(imageBytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Badge image retrieval failed:", error);

    return NextResponse.json(
      { error: "Unable to load badge image." },
      { status: 500 }
    );
  }
}