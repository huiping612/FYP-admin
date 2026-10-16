
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { getCurrentAdmin } from "@/lib/requireAdmin";


type Collection =
  | "badges"
  | "educationModules"
  | "levels"
  | "wasteCategories";

const collectionMap: Record<Collection, string> = {
  badges: "badges",
  educationModules: "educationModules",
  levels: "levels",
  wasteCategories: "wasteCategories",
};

const allowedFields: Record<Collection, string[]> = {
  badges: [
    "badgeName",
    "target",
    "description",
    "status",
  ],
  educationModules: [
    "videoName",
    "youtubeUrl",
    "categoryId",
    "status",
  ],
  levels: [
    "levelName",
    "gameType",
    "levelNumber",
    "duration",
    "target",
    "status",
  ],
  wasteCategories: [
    "categoryName",
    "description",
    "isRecyclable",
    "didYouKnow",
    "ecoTip",
    "status",
  ],
};

const requiredFields: Record<Collection, string[]> = {
  badges: ["badgeName"],
  educationModules: [
    "videoName",
    "youtubeUrl",
    "categoryId",
  ],
  levels: [
    "levelName",
    "gameType",
    "levelNumber",
  ],
  wasteCategories: ["categoryName", "isRecyclable"],
};

const numericFields = new Set([
  "target",
  "levelNumber",
  "duration",
]);

function isCollection(value: unknown): value is Collection {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(collectionMap, value)
  );
}

export async function POST(request: Request) {
  try {
    const admin = await getCurrentAdmin();

    if (!admin) {
      return NextResponse.json(
        { error: "Unauthorized administrator." },
        { status: 401 }
      );
    }

   const body: unknown = await request.json();

    if (!body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    !("collection" in body) ||
    !isCollection(body.collection) ||
    !("data" in body) ||
    !body.data ||
    typeof body.data !== "object" ||
    Array.isArray(body.data)
    ) {
    return NextResponse.json(
        { error: "Invalid request data." },
        { status: 400 }
    );
    }

    const collection: Collection = body.collection;
    const input = body.data as Record<string, unknown>;
    const data: Record<string, string | number | boolean> = {};

    for (const key of allowedFields[collection]) {
      const value = input[key];

      if (value === undefined || value === null || value === "") {
        continue;
      }

      if (key === "isRecyclable") {
        if (typeof value !== "boolean") {
          return NextResponse.json(
            { error: "Invalid recyclable value." },
            { status: 400 }
          );
        }

        data[key] = value;
        continue;
      }

      if (numericFields.has(key)) {
        if (
          typeof value !== "number" ||
          !Number.isFinite(value) ||
          value < 0 ||
          !Number.isInteger(value)
        ) {
          return NextResponse.json(
            { error: `Invalid value for ${key}.` },
            { status: 400 }
          );
        }

        data[key] = value;
        continue;
      }

      if (typeof value !== "string") {
        return NextResponse.json(
          { error: `Invalid value for ${key}.` },
          { status: 400 }
        );
      }

      const trimmed = value.trim();

      if (trimmed.length > 2000) {
        return NextResponse.json(
          { error: `${key} is too long.` },
          { status: 400 }
        );
      }

      data[key] = trimmed;
    }

    for (const key of requiredFields[collection]) {
      if (data[key] === undefined || data[key] === "") {
        return NextResponse.json(
          { error: `${key} is required.` },
          { status: 400 }
        );
      }
    }

    if (
      data.status !== undefined &&
      data.status !== "active" &&
      data.status !== "inactive"
    ) {
      return NextResponse.json(
        { error: "Invalid status." },
        { status: 400 }
      );
    }

    if (
      collection === "educationModules" &&
      typeof data.youtubeUrl === "string"
    ) {
      try {
        const url = new URL(data.youtubeUrl);

        if (
          url.protocol !== "https:" ||
          ![
            "youtube.com",
            "www.youtube.com",
            "m.youtube.com",
            "youtu.be",
          ].includes(url.hostname)
        ) {
          throw new Error("Invalid YouTube URL");
        }
      } catch {
        return NextResponse.json(
          { error: "Enter a valid HTTPS YouTube URL." },
          { status: 400 }
        );
      }
    }

    const rawDocumentId = (body as { documentId?: unknown }).documentId;
    const documentId =
      typeof rawDocumentId === "string"
        ? rawDocumentId.trim()
        : "";

    if (
      documentId &&
      !/^[a-zA-Z0-9_-]{1,120}$/.test(documentId)
    ) {
      return NextResponse.json(
        { error: "Invalid document ID." },
        { status: 400 }
      );
    }

    // Existing Unity category mappings use stable IDs.
    if (
      collection === "wasteCategories" &&
      !documentId
    ) {
      return NextResponse.json(
        { error: "A waste category document ID is required." },
        { status: 400 }
      );
    }

    const collectionRef = adminDb.collection(
      collectionMap[collection]
    );

    const docRef = documentId
      ? collectionRef.doc(documentId)
      : collectionRef.doc();

    // create() fails if the document already exists.
    // It will never silently overwrite an existing document.
    await docRef.create(data);

    return NextResponse.json(
      {
        success: true,
        id: docRef.id,
        message: "Record created successfully.",
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Create management record error:", error);

    const code =
      error &&
      typeof error === "object" &&
      "code" in error
        ? String(error.code)
        : "";

    if (code === "6" || code === "already-exists") {
      return NextResponse.json(
        { error: "This document ID already exists." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Unable to create record." },
      { status: 500 }
    );
  }
}



export async function DELETE(request: Request) {
  try {
    const admin = await getCurrentAdmin();

    if (!admin) {
      return NextResponse.json(
        { error: "Unauthorized administrator." },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      !("collection" in body) ||
      !isCollection(body.collection) ||
      !("documentId" in body) ||
      typeof body.documentId !== "string"
    ) {
      return NextResponse.json(
        { error: "Invalid delete request." },
        { status: 400 }
      );
    }

    const collection: Collection = body.collection;
    const documentId = body.documentId.trim();

    if (
      !documentId ||
      documentId.includes("/") ||
      documentId === "." ||
      documentId === ".."
    ) {
      return NextResponse.json(
        { error: "Invalid document ID." },
        { status: 400 }
      );
    }

    const docRef = adminDb
      .collection(collectionMap[collection])
      .doc(documentId);

    const snapshot = await docRef.get();

    if (!snapshot.exists) {
      return NextResponse.json(
        { error: "Record not found." },
        { status: 404 }
      );
    }

    await docRef.delete();

    return NextResponse.json({
      success: true,
      message: "Record deleted successfully.",
    });
  } catch (error) {
    console.error("Delete management record error:", error);

    return NextResponse.json(
      { error: "Unable to delete record." },
      { status: 500 }
    );
  }
}
