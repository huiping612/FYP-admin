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

type Collection = EditableSection;

const collectionMap: Record<Collection, string> = {
  badges: COLLECTIONS.BADGES,
  educationModules: COLLECTIONS.EDUCATION_MODULES,
  levels: COLLECTIONS.LEVELS,
  wasteCategories: COLLECTIONS.WASTE_CATEGORIES,
};

const allowedFields = ALLOWED_FIELDS;
const requiredFields = REQUIRED_FIELDS;
const numericFields = NUMERIC_FIELDS;

const MAX_IMAGE_BYTES = MAX_BADGE_IMAGE_BYTES;

function isCollection(value: unknown): value is Collection {
  return isEditableSection(value);
}

export async function PATCH(request: Request) {
  try {
    // Verify administrator access
    const admin = await getCurrentAdmin();

    if (!admin) {
      return NextResponse.json(
        { error: "Unauthorized administrator." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const { collection, documentId, data } = body;

    // Validate collection
    if (!isCollection(collection)) {
      return NextResponse.json(
        { error: "Invalid collection." },
        { status: 400 }
      );
    }

    // Validate document ID
    if (
      typeof documentId !== "string" ||
      !/^[a-zA-Z0-9_-]{1,120}$/.test(documentId)
    ) {
      return NextResponse.json(
        { error: "Invalid document ID." },
        { status: 400 }
      );
    }

    // Validate submitted data
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return NextResponse.json(
        { error: "Invalid record data." },
        { status: 400 }
      );
    }

    const updateData: Record<string, string | number | boolean> = {};

    // Only accept configured fields
    for (const key of allowedFields[collection]) {
      const value = data[key];

      if (value === undefined) {
        continue;
      }

      if (numericFields.has(key)) {
        if (
          typeof value !== "number" ||
          !Number.isFinite(value) ||
          !Number.isInteger(value) ||
          value < 0
        ) {
          return NextResponse.json(
            { error: `Invalid numeric value for ${key}.` },
            { status: 400 }
          );
        }

        updateData[key] = value;
        continue;
      }

      if (key === "isRecyclable") {
        if (typeof value !== "boolean") {
          return NextResponse.json(
            { error: "Invalid recyclable value." },
            { status: 400 }
          );
        }

        updateData[key] = value;
        continue;
      }

      if (typeof value !== "string") {
        return NextResponse.json(
          { error: `Invalid value for ${key}.` },
          { status: 400 }
        );
      }

      updateData[key] = value.trim();
    }

    // Prevent empty updates
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update." },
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

    // Validate required fields against the combined record
    const mergedData = {
      ...snapshot.data(),
      ...updateData,
    };

    for (const key of requiredFields[collection]) {
      if (
        mergedData[key] === undefined ||
        mergedData[key] === null ||
        mergedData[key] === ""
      ) {
        return NextResponse.json(
          { error: `${key} is required.` },
          { status: 400 }
        );
      }
    }

    // Update existing Firestore document
    await docRef.update({
      ...updateData,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      id: documentId,
      message: "Record updated successfully.",
    });
  } catch (error) {
    console.error("Update management record error:", error);

    return NextResponse.json(
      { error: "Unable to update record." },
      { status: 500 }
    );
  }
}