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
