import type {
  EditableSection,
  ManagementSection,
} from "@/config/collections";

import {
  FIELD_CONFIGS,
  QUIZ_OPTION_KEYS,
} from "@/config/managementConfig";

export function displayValue(value: unknown): string {
  if (value === undefined || value === null || value === "") {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

export function getField(
  record: Record<string, unknown>,
  ...keys: string[]
): string {
  for (const key of keys) {
    if (
      record[key] !== undefined &&
      record[key] !== null &&
      record[key] !== ""
    ) {
      return displayValue(record[key]);
    }
  }

  return "—";
}

function getQuizOption(
  record: Record<string, unknown>,
  index: number
): string {
  const options = record.options;

  if (
    !Array.isArray(options) ||
    typeof options[index] !== "string"
  ) {
    return "";
  }

  return options[index];
}

function getQuizCorrectAnswer(
  record: Record<string, unknown>
): string {
  const index = record.correctAnswerIndex;

  if (
    typeof index !== "number" ||
    !Number.isInteger(index) ||
    index < 0 ||
    index > 2
  ) {
    return "—";
  }

  const option = getQuizOption(record, index);
  const letter = ["A", "B", "C"][index];

  return option ? `${letter}. ${option}` : "—";
}

export function getCellValue(
  record: Record<string, unknown>,
  key: string
): string {
  switch (key) {
    case "username":
      return getField(
        record,
        "username",
        "userName",
        "displayName",
        "name"
      );

    case "badgeName":
      return getField(record, "badgeName", "name", "title");

    case "requiredScore":
      return getField(
        record,
        "requiredScore",
        "target",
        "targetScore"
      );

    case "question":
      return getField(record, "question", "questionText");

    case "correctAnswerIndex":
      return getQuizCorrectAnswer(record);

    case "optionA":
      return displayValue(getQuizOption(record, 0));

    case "optionB":
      return displayValue(getQuizOption(record, 1));

    case "optionC":
      return displayValue(getQuizOption(record, 2));

    case "levelName":
      return getField(record, "levelName", "name");

    case "gameType":
      return getField(record, "gameType", "gameName");

    case "levelNumber":
      return getField(record, "levelNumber", "difficulty");

    case "duration":
      return getField(record, "duration", "durationSeconds");

    default:
      return getField(record, key);
  }
}

export function getStatus(
  record: Record<string, unknown>
): "active" | "inactive" | "unknown" {
  const status = String(record.status ?? "").toLowerCase();

  if (status === "active" || status === "published") {
    return "active";
  }

  if (status === "inactive" || status === "draft") {
    return "inactive";
  }

  if (typeof record.isActive === "boolean") {
    return record.isActive ? "active" : "inactive";
  }

  return "unknown";
}

export function getRecordName(
  section: EditableSection,
  record: Record<string, unknown>
): string {
  const keys: Record<EditableSection, string> = {
    badges: "badgeName",
    educationModules: "videoName",
    quizQuestions: "question",
    levels: "levelName",
    wasteCategories: "categoryName",
  };

  return getCellValue(record, keys[section]);
}

function prepareQuizData(
  values: Record<string, string>
) {
  const question = (values.question ?? "").trim();

  const options = QUIZ_OPTION_KEYS.map(
    (key) => (values[key] ?? "").trim()
  );

  const explanation = (values.explanation ?? "").trim();

  if (!question) {
    throw new Error("Question is required.");
  }

  if (options.some((option) => !option)) {
    throw new Error("All three answer options are required.");
  }

  const uniqueOptions = new Set(
    options.map((option) => option.toLowerCase())
  );

  if (uniqueOptions.size !== 3) {
    throw new Error("Answer options must be different.");
  }

  const answer = values.correctAnswerIndex ?? "";

  if (!["0", "1", "2"].includes(answer)) {
    throw new Error("Please select the correct answer.");
  }

  return {
    question,
    options,
    correctAnswerIndex: Number(answer),
    explanation,
    isActive: (values.status ?? "active") === "active",
  };
}

export function prepareData(
  section: EditableSection,
  values: Record<string, string>
): Record<string, string | number | boolean | string[]> {
  if (section === "quizQuestions") {
    return prepareQuizData(values);
  }

  const data: Record<
    string,
    string | number | boolean | string[]
  > = {
    status: values.status || "active",
  };

  for (const field of FIELD_CONFIGS[section]) {
    const value = (values[field.key] ?? "").trim();

    if (!value) {
      if (field.required) {
        throw new Error(`${field.label} is required.`);
      }
      continue;
    }

    if (field.type === "number") {
      const numberValue = Number(value);

      if (
        !Number.isSafeInteger(numberValue) ||
        numberValue < 0
      ) {
        throw new Error(
          `${field.label} must be a non-negative whole number.`
        );
      }

      data[field.key] = numberValue;
    } else if (field.key === "isRecyclable") {
      data[field.key] = value === "true";
    } else if (field.key === "categoryName") {
      data[field.key] = value.toLowerCase();
    } else {
      data[field.key] = value;
    }
  }

  return data;
}

export function recordToValues(
  section: EditableSection,
  record: Record<string, unknown>
): Record<string, string> {
  if (section === "quizQuestions") {
    return {
      question: String(
        record.question ?? record.questionText ?? ""
      ),
      optionA: getQuizOption(record, 0),
      optionB: getQuizOption(record, 1),
      optionC: getQuizOption(record, 2),
      correctAnswerIndex: String(
        record.correctAnswerIndex ?? ""
      ),
      explanation: String(record.explanation ?? ""),
      status: record.isActive === true
        ? "active"
        : "inactive",
    };
  }

  const values: Record<string, string> = {
    status: String(record.status ?? "active"),
  };

  for (const field of FIELD_CONFIGS[section]) {
    const value = record[field.key];

    values[field.key] =
      value === undefined || value === null
        ? field.key === "isRecyclable"
          ? "true"
          : ""
        : String(value);
  }

  return values;
}

export function serializeFirestoreValue(
  value: unknown
): unknown {
  if (
    value !== null &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().toISOString();
  }

  if (Array.isArray(value)) {
    return value.map(serializeFirestoreValue);
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        serializeFirestoreValue(item),
      ])
    );
  }

  return value;
}
