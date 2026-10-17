export type EditableSection =
  | "badges"
  | "educationModules"
  | "levels"
  | "wasteCategories";

export type FieldType =
  | "text"
  | "number"
  | "select"
  | "textarea";

export type FieldConfig = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  options?: { label: string; value: string }[];
};

export const fieldConfigs: Record<
  EditableSection,
  FieldConfig[]
> = {
  badges: [
    {
      key: "badgeName",
      label: "Badge Name",
      type: "text",
      required: true,
    },
    {
      key: "requiredScore",
      label: "Required Score",
      type: "number",
      required: true,
    },
  ],

  educationModules: [
    {
      key: "videoName",
      label: "Video Name",
      type: "text",
      required: true,
    },
    {
      key: "youtubeUrl",
      label: "YouTube URL",
      type: "text",
      required: true,
    },
    {
      key: "categoryId",
      label: "Waste Category",
      type: "select",
      required: true,
      options: [
        { label: "Select category", value: "" },
        { label: "Plastic", value: "category_01" },
        { label: "Paper", value: "category_02" },
        { label: "Metal", value: "category_03" },
        { label: "E-Waste", value: "category_06" },
        { label: "Organic", value: "category_08" },
        { label: "Glass", value: "category_09" },
      ],
    },
    {
      key: "videoDuration",
      label: "Video Duration",
      type: "text",
      placeholder: "e.g. 3:45",
    },
  ],

  levels: [
    {
      key: "levelName",
      label: "Level Name",
      type: "text",
      required: true,
    },
    {
      key: "gameType",
      label: "Game Type",
      type: "select",
      required: true,
      options: [
        { label: "Select game", value: "" },
        { label: "Waste Sorting", value: "sort" },
        { label: "Clean Up", value: "clean" },
        { label: "Waste Match", value: "match" },
      ],
    },
    {
      key: "levelNumber",
      label: "Level Number",
      type: "number",
      required: true,
    },
    {
      key: "duration",
      label: "Duration (seconds)",
      type: "number",
    },
    {
      key: "requiredScore",
      label: "Required Score",
      type: "number",
    },
  ],

  wasteCategories: [
    {
      key: "categoryName",
      label: "Category Name",
      type: "text",
      required: true,
    },
    {
      key: "description",
      label: "Description",
      type: "textarea",
    },
    {
      key: "isRecyclable",
      label: "Recyclable",
      type: "select",
      required: true,
      options: [
        { label: "Yes", value: "true" },
        { label: "No", value: "false" },
      ],
    },
    {
      key: "didYouKnow",
      label: "Did You Know?",
      type: "textarea",
    },
    {
      key: "ecoTip",
      label: "Eco Tip",
      type: "textarea",
    },
  ],
};

export const sectionTitles: Record<
  EditableSection,
  string
> = {
  badges: "Badge",
  educationModules: "Education Content",
  levels: "Game Level",
  wasteCategories: "Waste Category",
};

export function prepareData(
  section: EditableSection,
  values: Record<string, string>
): Record<string, string | number | boolean> {
  const data: Record<string, string | number | boolean> = {
    status: values.status || "active",
  };

  for (const field of fieldConfigs[section]) {
    const raw = values[field.key] ?? "";
    const trimmed = raw.trim();

    if (trimmed === "") {
      if (field.required) {
        throw new Error(`${field.label} is required.`);
      }
      continue;
    }

    if (field.type === "number") {
      const numberValue = Number(trimmed);

      if (
        !Number.isInteger(numberValue) ||
        numberValue < 0
      ) {
        throw new Error(
          `${field.label} must be a non-negative whole number.`
        );
      }

      data[field.key] = numberValue;
    } else if (field.key === "isRecyclable") {
      data[field.key] = trimmed === "true";
    } else if (field.key === "categoryName") {
      data[field.key] = trimmed.toLowerCase();
    } else {
      data[field.key] = trimmed;
    }
  }

  return data;
}

export function recordToValues(
  section: EditableSection,
  record: Record<string, unknown>
): Record<string, string> {
  const values: Record<string, string> = {
    status: String(record.status ?? "active"),
  };

  for (const field of fieldConfigs[section]) {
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

export function readFileAsBase64(
  file: File
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.split(",")[1] ?? "");
    };

    reader.onerror = () =>
      reject(reader.error ?? new Error("File read failed."));

    reader.readAsDataURL(file);
  });
}

export const MAX_BADGE_IMAGE_BYTES = 700 * 1024;

export function validateBadgeImage(file: File) {
  if (!["image/png", "image/jpeg"].includes(file.type)) {
    throw new Error("Only PNG and JPG images are supported.");
  }

  if (file.size === 0 || file.size > MAX_BADGE_IMAGE_BYTES) {
    throw new Error("Badge image must be 700 KB or smaller.");
  }
}