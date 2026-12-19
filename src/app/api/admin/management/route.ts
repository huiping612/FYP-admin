import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebaseAdmin";
import { getCurrentAdmin } from "@/lib/requireAdmin";

import {
  COLLECTIONS,
  type EditableSection,
  isEditableSection,
} from "@/config/collections";

import {
  ALLOWED_FIELDS,
  REQUIRED_FIELDS,
  NUMERIC_FIELDS,
  MAX_BADGE_IMAGE_BYTES,
} from "@/config/managementConfig";

// ==================================================
// Types and configuration
// ==================================================

type Collection = EditableSection;

type RecordData = Record<
  string,
  string | number | boolean | string[]
>;


type RequestBody = {
  collection: Collection;
  documentId?: string;
  data: Record<string, unknown>;
  imageBase64?: unknown;
  imageContentType?: unknown;
};

const collectionMap: Record<Collection, string> = {
  badges: COLLECTIONS.BADGES,
  educationModules: COLLECTIONS.EDUCATION_MODULES,
  quizQuestions: COLLECTIONS.QUIZ_QUESTIONS,
  levels: COLLECTIONS.LEVELS,
  wasteCategories: COLLECTIONS.WASTE_CATEGORIES,
};

// ==================================================
// Error handling
// ==================================================

class ApiError extends Error {
  constructor(
    message: string,
    public status: number = 400
  ) {
    super(message);
  }
}

function errorResponse(message: string, status = 400) {
  return NextResponse.json(
    { error: message },
    { status }
  );
}

function handleError(error: unknown) {
  console.error("Management API error:", error);

  if (error instanceof ApiError) {
    return errorResponse(error.message, error.status);
  }

  if (error instanceof SyntaxError) {
    return errorResponse("Invalid request data.");
  }

  if (
    error &&
    typeof error === "object" &&
    "code" in error
  ) {
    const code = String(error.code);

    if (code === "6" || code === "already-exists") {
      return errorResponse(
        "This document ID already exists.",
        409
      );
    }

    if (code === "5" || code === "not-found") {
      return errorResponse("Record not found.", 404);
    }
  }

  return errorResponse(
    "Unable to process management request.",
    500
  );
}

// ==================================================
// Administrator authorization
// ==================================================

async function requireAdmin() {
  const admin = await getCurrentAdmin();

  if (!admin) {
    throw new ApiError(
      "Unauthorized administrator.",
      401
    );
  }
}

// ==================================================
// Request validation
// ==================================================

function validDocumentId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,120}$/.test(id);
}

async function readRequest(
  request: Request
): Promise<RequestBody> {
  const body: unknown = await request.json();

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    !("collection" in body) ||
    !isEditableSection(body.collection) ||
    !("data" in body) ||
    !body.data ||
    typeof body.data !== "object" ||
    Array.isArray(body.data)
  ) {
    throw new ApiError("Invalid request data.");
  }

  if (
    "documentId" in body &&
    body.documentId !== undefined &&
    typeof body.documentId !== "string"
  ) {
    throw new ApiError("Invalid document ID.");
  }

  return body as RequestBody;
}

// ==================================================
// Record validation
// ==================================================

function validateData(
  collection: Collection,
  input: Record<string, unknown>
): RecordData {
  const data: RecordData = {};

  for (const key of ALLOWED_FIELDS[collection]) {
    const value = input[key];

    if (value === undefined) {
      continue;
    }

    // Validate quiz answer options
    if (key === "options") {
      if (
        !Array.isArray(value) ||
        value.length !== 3 ||
        !value.every(
          (option): option is string =>
            typeof option === "string" &&
            option.trim().length > 0 &&
            option.trim().length <= 2000
        )
      ) {
        throw new ApiError(
          "Exactly three valid answer options are required."
        );
      }

      const options = value.map((option) => option.trim());

      const uniqueOptions = new Set(
        options.map((option) => option.toLowerCase())
      );

      if (uniqueOptions.size !== 3) {
        throw new ApiError(
          "Answer options must be different."
        );
      }

      data[key] = options;
      continue;
    }

    // Validate numeric fields
    if (NUMERIC_FIELDS.has(key)) {
      if (
        typeof value !== "number" ||
        !Number.isSafeInteger(value) ||
        value < 0
      ) {
        throw new ApiError(
          `Invalid numeric value for ${key}.`
        );
      }

      if (
        key === "correctAnswerIndex" &&
        value > 2
      ) {
        throw new ApiError(
          "Correct answer must be Option A, B or C."
        );
      }

      data[key] = value;
      continue;
    }

    // Validate Boolean fields
    if (
      key === "isRecyclable" ||
      key === "isActive"
    ) {
      if (typeof value !== "boolean") {
        throw new ApiError(
          `Invalid Boolean value for ${key}.`
        );
      }

      data[key] = value;
      continue;
    }

    // Validate text fields
    if (typeof value !== "string") {
      throw new ApiError(
        `Invalid value for ${key}.`
      );
    }

    const trimmed = value.trim();

    if (trimmed.length > 2000) {
      throw new ApiError(`${key} is too long.`);
    }

    data[key] =
      key === "categoryName"
        ? trimmed.toLowerCase()
        : trimmed;
  }

  return data;
}

function validateRequiredFields(
  collection: Collection,
  data: Record<string, unknown>
) {
  for (const key of REQUIRED_FIELDS[collection]) {
    const value = data[key];

    if (
      value === undefined ||
      value === null ||
      value === ""
    ) {
      throw new ApiError(`${key} is required.`);
    }
  }
}

function validateSpecialFields(
  collection: Collection,
  data: RecordData
) {
  // Validate status
  if (
    data.status !== undefined &&
    data.status !== "active" &&
    data.status !== "inactive"
  ) {
    throw new ApiError("Invalid status.");
  }

  // Validate YouTube URL
  if (
    collection === "educationModules" &&
    typeof data.youtubeUrl === "string"
  ) {
    let url: URL;

    try {
      url = new URL(data.youtubeUrl);
    } catch {
      throw new ApiError(
        "Enter a valid YouTube URL."
      );
    }

    const allowedHosts = [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "youtu.be",
    ];

    if (
      url.protocol !== "https:" ||
      !allowedHosts.includes(url.hostname)
    ) {
      throw new ApiError(
        "Enter a valid HTTPS YouTube URL."
      );
    }
  }
}

// ==================================================
// Badge image handling
// ==================================================

function decodeBadgeImage(
  imageBase64: unknown,
  contentType: unknown
) {
  if (
    typeof imageBase64 !== "string" ||
    typeof contentType !== "string" ||
    !["image/png", "image/jpeg"].includes(contentType)
  ) {
    throw new ApiError(
      "Please select a valid PNG or JPG badge image."
    );
  }

  if (
    imageBase64.length >
    Math.ceil(MAX_BADGE_IMAGE_BYTES / 3) * 4
  ) {
    throw new ApiError(
      "Badge image must be 700 KB or smaller."
    );
  }

  const base64Pattern =
    /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

  if (!base64Pattern.test(imageBase64)) {
    throw new ApiError("Invalid image data.");
  }

  const imageData = Buffer.from(
    imageBase64,
    "base64"
  );

  if (
    imageData.length === 0 ||
    imageData.length > MAX_BADGE_IMAGE_BYTES
  ) {
    throw new ApiError(
      "Badge image must be 700 KB or smaller."
    );
  }

  const isPng = imageData.subarray(0, 8).equals(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  );

  const isJpeg =
    imageData[0] === 0xff &&
    imageData[1] === 0xd8 &&
    imageData[2] === 0xff;

  if (
    (contentType === "image/png" && !isPng) ||
    (contentType === "image/jpeg" && !isJpeg)
  ) {
    throw new ApiError(
      "Image content does not match its format."
    );
  }

  return {
    imageData,
    contentType,
    updatedAt: FieldValue.serverTimestamp(),
  };
}

// ==================================================
// POST — Create new record
// ==================================================

export async function POST(request: Request) {
  try {
    await requireAdmin();

    const body = await readRequest(request);
    const collection = body.collection;

    const data = validateData(
      collection,
      body.data
    );

    validateRequiredFields(collection, data);
    validateSpecialFields(collection, data);

    const documentId =
      body.documentId?.trim() ?? "";

    if (
      documentId &&
      !validDocumentId(documentId)
    ) {
      throw new ApiError("Invalid document ID.");
    }

    // Waste categories require a fixed document ID
    if (
      collection === "wasteCategories" &&
      !documentId
    ) {
      throw new ApiError(
        "Waste category document ID is required."
      );
    }

    const collectionRef = adminDb.collection(
      collectionMap[collection]
    );

    // Use manual ID or generate a Firestore ID
    const docRef = documentId
      ? collectionRef.doc(documentId)
      : collectionRef.doc();

    const recordData = {
      ...data,

      ...(collection !== "quizQuestions"
        ? { status: data.status ?? "active" }
        : {}),

      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    // Create badge and badge image together
    if (collection === "badges") {
      const image = decodeBadgeImage(
        body.imageBase64,
        body.imageContentType
      );

      const imageRef = adminDb
        .collection(COLLECTIONS.BADGE_IMAGES)
        .doc(docRef.id);

      const batch = adminDb.batch();

      batch.create(docRef, {
        ...recordData,
        badgeImagePath: docRef.id,
      });

      batch.create(imageRef, image);

      await batch.commit();
    } else {
      // Create record without overwriting existing data
      await docRef.create(recordData);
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

// ==================================================
// PATCH — Update existing record
// ==================================================

export async function PATCH(request: Request) {
  try {
    await requireAdmin();

    const body = await readRequest(request);
    const collection = body.collection;

    const documentId =
      body.documentId?.trim() ?? "";

    if (!validDocumentId(documentId)) {
      throw new ApiError("Invalid document ID.");
    }

    const data = validateData(
      collection,
      body.data
    );

    validateSpecialFields(collection, data);

    const imageProvided =
      body.imageBase64 !== undefined ||
      body.imageContentType !== undefined;

    if (
      imageProvided &&
      collection !== "badges"
    ) {
      throw new ApiError(
        "Image uploads are only supported for badges."
      );
    }

    const image = imageProvided
      ? decodeBadgeImage(
          body.imageBase64,
          body.imageContentType
        )
      : null;

    if (
      Object.keys(data).length === 0 &&
      !image
    ) {
      throw new ApiError(
        "No valid fields to update."
      );
    }

    const docRef = adminDb
      .collection(collectionMap[collection])
      .doc(documentId);

    await adminDb.runTransaction(
      async (transaction) => {
        const snapshot =
          await transaction.get(docRef);

        if (!snapshot.exists) {
          throw new ApiError(
            "Record not found.",
            404
          );
        }

        const mergedData = {
          ...snapshot.data(),
          ...data,
        };

        const validatedMergedData = validateData(
          collection,
          mergedData
        );

        validateRequiredFields(
          collection,
          validatedMergedData
        );

        validateSpecialFields(
          collection,
          validatedMergedData
        );

        // Replace badge image only when selected
        if (collection === "badges" && image) {
          const imageRef = adminDb
            .collection(COLLECTIONS.BADGE_IMAGES)
            .doc(documentId);

          transaction.set(imageRef, image);
        }

        transaction.update(docRef, {
          ...data,
          ...(collection === "badges" && image
            ? { badgeImagePath: documentId }
            : {}),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    );

    return NextResponse.json({
      success: true,
      id: documentId,
      message: "Record updated successfully.",
    });
  } catch (error) {
    return handleError(error);
  }
}

// ==================================================
// DELETE — Delete existing record
// ==================================================

export async function DELETE(request: Request) {
  try {
    await requireAdmin();

    const body: unknown = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      !("collection" in body) ||
      !isEditableSection(body.collection) ||
      !("documentId" in body) ||
      typeof body.documentId !== "string"
    ) {
      throw new ApiError("Invalid delete request.");
    }

    const collection = body.collection;
    const documentId = body.documentId.trim();

    if (!validDocumentId(documentId)) {
      throw new ApiError("Invalid document ID.");
    }

    const docRef = adminDb
      .collection(collectionMap[collection])
      .doc(documentId);

    await adminDb.runTransaction(
      async (transaction) => {
        const snapshot =
          await transaction.get(docRef);

        if (!snapshot.exists) {
          throw new ApiError(
            "Record not found.",
            404
          );
        }

        transaction.delete(docRef);

        // Delete associated badge image
        if (collection === "badges") {
          const imageRef = adminDb
            .collection(COLLECTIONS.BADGE_IMAGES)
            .doc(documentId);

          transaction.delete(imageRef);
        }
      }
    );

    return NextResponse.json({
      success: true,
      id: documentId,
      message: "Record deleted successfully.",
    });
  } catch (error) {
    return handleError(error);
  }
}