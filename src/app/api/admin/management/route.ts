import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebaseAdmin";
import { getCurrentAdmin } from "@/lib/requireAdmin";

type Collection =
  | "badges"
  | "educationModules"
  | "levels"
  | "wasteCategories";

const collectionMap: Record<Collection, string> = {
  badges: "badges",
  educationModules: "educationmodules",
  levels: "levels",
  wasteCategories: "wasteCategories",
};

const allowedFields: Record<Collection, string[]> = {
  badges: [
    "badgeName",
    "requiredScore",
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
    "requiredScore",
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
  badges: ["badgeName", "requiredScore"],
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
  "requiredScore",
  "levelNumber",
  "duration",
]);

const MAX_IMAGE_BYTES = 700 * 1024;

function isCollection(value: unknown): value is Collection {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(collectionMap, value)
  );
}

function validDocumentId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,120}$/.test(id);
}

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

type RequestBody = {
  collection: Collection;
  documentId?: string;
  data: Record<string, unknown>;
  imageBase64?: unknown;
  imageContentType?: unknown;
};

async function readRequest(
  request: Request
): Promise<RequestBody> {
  const body: unknown = await request.json();

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    !("collection" in body) ||
    !isCollection(body.collection) ||
    !("data" in body) ||
    !body.data ||
    typeof body.data !== "object" ||
    Array.isArray(body.data)
  ) {
    throw new Error("Invalid request data.");
  }

  return body as RequestBody;
}

function validateData(
  collection: Collection,
  input: Record<string, unknown>
): Record<string, string | number | boolean> {
  const data: Record<string, string | number | boolean> = {};

  for (const key of Object.keys(input)) {
    if (!allowedFields[collection].includes(key)) {
      throw new Error(`Field ${key} is not allowed.`);
    }
  }

  for (const key of allowedFields[collection]) {
    const value = input[key];

    if (value === undefined || value === null) {
      continue;
    }

    if (key === "isRecyclable") {
      if (typeof value !== "boolean") {
        throw new Error("Invalid recyclable value.");
      }

      data[key] = value;
      continue;
    }

    if (numericFields.has(key)) {
      if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        !Number.isInteger(value) ||
        value < 0
      ) {
        throw new Error(`Invalid value for ${key}.`);
      }

      data[key] = value;
      continue;
    }

    if (typeof value !== "string") {
      throw new Error(`Invalid value for ${key}.`);
    }

    const trimmed = value.trim();

    if (trimmed.length > 2000) {
      throw new Error(`${key} is too long.`);
    }

    data[key] =
      key === "categoryName"
        ? trimmed.toLowerCase()
        : trimmed;
  }

  return data;
}

function validateRequired(
  collection: Collection,
  data: Record<string, unknown>
) {
  for (const key of requiredFields[collection]) {
    if (
      data[key] === undefined ||
      data[key] === null ||
      data[key] === ""
    ) {
      throw new Error(`${key} is required.`);
    }
  }
}

function validateSpecialFields(
  collection: Collection,
  data: Record<string, unknown>
) {
  if (
    data.status !== undefined &&
    data.status !== "active" &&
    data.status !== "inactive"
  ) {
    throw new Error("Invalid status.");
  }

  if (
    collection === "educationModules" &&
    typeof data.youtubeUrl === "string"
  ) {
    let url: URL;

    try {
      url = new URL(data.youtubeUrl);
    } catch {
      throw new Error("Enter a valid YouTube URL.");
    }

    if (
      url.protocol !== "https:" ||
      ![
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "youtu.be",
      ].includes(url.hostname)
    ) {
      throw new Error("Enter a valid HTTPS YouTube URL.");
    }
  }
}

function decodeBadgeImage(
  imageBase64: unknown,
  contentType: unknown
): {
  imageData: Buffer;
  contentType: string;
  updatedAt: ReturnType<typeof FieldValue.serverTimestamp>;
} {
  if (
    typeof imageBase64 !== "string" ||
    typeof contentType !== "string" ||
    !["image/png", "image/jpeg"].includes(contentType)
  ) {
    throw new Error("Invalid badge image.");
  }

  if (
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      imageBase64
    )
  ) {
    throw new Error("Invalid Base64 image data.");
  }

  // Check encoded size before decoding.
  if (imageBase64.length > 1024 * 1024) {
    throw new Error("Badge image is too large.");
  }

  const imageBytes = Buffer.from(imageBase64, "base64");

  if (
    imageBytes.length === 0 ||
    imageBytes.length > MAX_IMAGE_BYTES
  ) {
    throw new Error("Badge image must be 700 KB or smaller.");
  }

  const isPng = imageBytes.subarray(0, 8).equals(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  );

  const isJpeg =
    imageBytes.length >= 3 &&
    imageBytes[0] === 0xff &&
    imageBytes[1] === 0xd8 &&
    imageBytes[2] === 0xff;

  if (
    (contentType === "image/png" && !isPng) ||
    (contentType === "image/jpeg" && !isJpeg)
  ) {
    throw new Error("Image content does not match its format.");
  }

  return {
    imageData: imageBytes,
    contentType,
    updatedAt: FieldValue.serverTimestamp(),
  };
}

function getErrorStatus(error: unknown): number {
  if (
    error &&
    typeof error === "object" &&
    "code" in error
  ) {
    const code = String(error.code);

    if (code === "6" || code === "already-exists") {
      return 409;
    }
  }

  if (error instanceof SyntaxError) return 400;

  if (
    error instanceof Error &&
    /invalid|required|allowed|too large|700 KB|URL|format/i.test(
      error.message
    )
  ) {
    return 400;
  }

  return 500;
}

function handleError(error: unknown) {
  console.error("Management API error:", error);

  const status = getErrorStatus(error);

  return errorResponse(
    status === 409
      ? "This document ID already exists."
      : status === 400 && error instanceof Error
        ? error.message
        : "Unable to process management request.",
    status
  );
}

export async function POST(request: Request) {
  try {
    const admin = await getCurrentAdmin();

    if (!admin) {
      return errorResponse("Unauthorized administrator.", 401);
    }

    const body = await readRequest(request);
    const collection = body.collection;
    const data = validateData(collection, body.data);

    validateRequired(collection, data);
    validateSpecialFields(collection, data);

    const documentId =
      typeof body.documentId === "string"
        ? body.documentId.trim()
        : "";

    if (documentId && !validDocumentId(documentId)) {
      return errorResponse("Invalid document ID.");
    }

    if (
      collection === "wasteCategories" &&
      !documentId
    ) {
      return errorResponse(
        "A waste category document ID is required."
      );
    }

    const collectionRef = adminDb.collection(
      collectionMap[collection]
    );

    const docRef = documentId
      ? collectionRef.doc(documentId)
      : collectionRef.doc();

    if (collection === "badges") {
      const image = decodeBadgeImage(
        body.imageBase64,
        body.imageContentType
      );

      const imageRef = adminDb
        .collection("badgeImages")
        .doc(docRef.id);

      const batch = adminDb.batch();

      batch.create(docRef, {
        ...data,
        badgeImagePath: docRef.id,
      });

      batch.create(imageRef, image);

      await batch.commit();
    } else {
      await docRef.create(data);
    }

    return NextResponse.json(
      {
        success: true,
        id: docRef.id,
        message: "Record created successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await getCurrentAdmin();

    if (!admin) {
      return errorResponse("Unauthorized administrator.", 401);
    }

    const body = await readRequest(request);
    const collection = body.collection;

    const documentId =
      typeof body.documentId === "string"
        ? body.documentId.trim()
        : "";

    if (!validDocumentId(documentId)) {
      return errorResponse("Invalid document ID.");
    }

    const docRef = adminDb
      .collection(collectionMap[collection])
      .doc(documentId);

    const data = validateData(collection, body.data);

    if (Object.keys(data).length === 0) {
      return errorResponse("No fields to update.");
    }

    validateSpecialFields(collection, data);

    const imageProvided =
      body.imageBase64 !== undefined ||
      body.imageContentType !== undefined;

    if (imageProvided && collection !== "badges") {
      return errorResponse(
        "Image uploads are only supported for badges."
      );
    }

    const image =
      imageProvided
        ? decodeBadgeImage(
            body.imageBase64,
            body.imageContentType
          )
        : null;

    await adminDb.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(docRef);

      if (!snapshot.exists) {
        throw new Error("Record not found.");
      }

      const existing = snapshot.data() ?? {};

      validateRequired(collection, {
        ...existing,
        ...data,
      });

      if (collection === "badges" && image) {
        const imageRef = adminDb
          .collection("badgeImages")
          .doc(documentId);

        transaction.set(imageRef, image);
      }

      transaction.update(docRef, {
        ...data,
        ...(collection === "badges"
          ? { badgeImagePath: documentId }
          : {}),
      });
    });

    return NextResponse.json({
      success: true,
      message: "Record updated successfully.",
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Record not found."
    ) {
      return errorResponse(error.message, 404);
    }

    return handleError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await getCurrentAdmin();

    if (!admin) {
      return errorResponse("Unauthorized administrator.", 401);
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
      return errorResponse("Invalid delete request.");
    }

    const collection = body.collection;
    const documentId = body.documentId.trim();

    if (!validDocumentId(documentId)) {
      return errorResponse("Invalid document ID.");
    }

    const docRef = adminDb
      .collection(collectionMap[collection])
      .doc(documentId);

    const snapshot = await docRef.get();

    if (!snapshot.exists) {
      return errorResponse("Record not found.", 404);
    }

    if (collection === "badges") {
      const imageRef = adminDb
        .collection("badgeImages")
        .doc(documentId);

      const batch = adminDb.batch();

      batch.delete(docRef);
      batch.delete(imageRef);

      await batch.commit();
    } else {
      await docRef.delete();
    }

    return NextResponse.json({
      success: true,
      message: "Record deleted successfully.",
    });
  } catch (error) {
    return handleError(error);
  }
}