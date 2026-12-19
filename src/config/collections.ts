export const COLLECTIONS = {
  USERS: "users",
  BADGES: "badges",
  BADGE_IMAGES: "badgeImages",
  EDUCATION_MODULES: "educationModules",
  QUIZ_QUESTIONS: "quizQuestions",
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
  COLLECTIONS.QUIZ_QUESTIONS,
  COLLECTIONS.LEVELS,
  COLLECTIONS.WASTE_CATEGORIES,
] as const;

export const EDITABLE_COLLECTIONS = [
  COLLECTIONS.BADGES,
  COLLECTIONS.EDUCATION_MODULES,
  COLLECTIONS.QUIZ_QUESTIONS,
  COLLECTIONS.LEVELS,
  COLLECTIONS.WASTE_CATEGORIES,
] as const;

export type EditableSection =
  (typeof EDITABLE_COLLECTIONS)[number];

export type ManagementSection =
  (typeof MANAGEMENT_COLLECTIONS)[number];

export function isEditableSection(
  value: unknown
): value is EditableSection {
  return (
    typeof value === "string" &&
    EDITABLE_COLLECTIONS.includes(value as EditableSection)
  );
}