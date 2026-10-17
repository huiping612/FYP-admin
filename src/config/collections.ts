export const COLLECTIONS = {
  USERS: "users",
  BADGES: "badges",
  BADGE_IMAGES: "badgeImages",
  EDUCATION_MODULES: "educationModules",
  LEVELS: "levels",
  WASTE_CATEGORIES: "wasteCategories",
  GAME_SESSIONS: "gameSessions",
  SCANNER_RESULTS: "scannerResults",
  USER_STREAKS: "userStreaks",
} as const;


export const MANAGEMENT_COLLECTIONS = [
  COLLECTIONS.USERS,
  COLLECTIONS.BADGES,
  COLLECTIONS.EDUCATION_MODULES,
  COLLECTIONS.LEVELS,
  COLLECTIONS.WASTE_CATEGORIES,
] as const;


export type EditableSection =
  | "badges"
  | "educationModules"
  | "levels"
  | "wasteCategories";


export type ManagementSection = EditableSection | "users";


export const EDITABLE_COLLECTIONS: EditableSection[] = [
  "badges",
  "educationModules",
  "levels",
  "wasteCategories",
];


export function isEditableSection(
  value: unknown
): value is EditableSection {
  return (
    typeof value === "string" &&
    EDITABLE_COLLECTIONS.includes(value as EditableSection)
  );
}