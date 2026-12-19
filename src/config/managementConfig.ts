import type {
  EditableSection,
  ManagementSection,
} from "./collections";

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

export const MAX_BADGE_IMAGE_BYTES = 700 * 1024;

export const BADGE_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
];

export const CATEGORY_OPTIONS = [
  { label: "Select category", value: "" },
  { label: "Plastic", value: "category_01" },
  { label: "Paper", value: "category_02" },
  { label: "Metal", value: "category_03" },
  { label: "E-Waste", value: "category_06" },
  { label: "Organic", value: "category_08" },
  { label: "Glass", value: "category_09" },
];

export const GAME_OPTIONS = [
  { label: "Select game", value: "" },
  { label: "Waste Sorting", value: "sort" },
  { label: "Waste Match", value: "match" },
];

export const STATUS_OPTIONS = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

export const QUIZ_OPTION_KEYS = [
  "optionA",
  "optionB",
  "optionC",
] as const;

export const QUIZ_ANSWER_OPTIONS = [
  { label: "Select correct answer", value: "" },
  { label: "Option A", value: "0" },
  { label: "Option B", value: "1" },
  { label: "Option C", value: "2" },
];

export const SECTION_TITLES: Record<
  EditableSection,
  string
> = {
  badges: "Badge",
  educationModules: "Education Content",
  quizQuestions: "Quiz Questions",
  levels: "Player Level",
  wasteCategories: "Waste Category",
};

export const SECTION_INFO: Record<
  ManagementSection,
  { label: string }
> = {
  users: {
    label: "Users",
  },
  badges: {
    label: "Badges",
  },
  educationModules: {
    label: "Education Content",
  },
  quizQuestions: {
    label: "Quiz Questions",
  },
  levels: {
    label: "Player Levels",
  },
  wasteCategories: {
    label: "Waste categories",
  },
};

export const COLUMN_MAP: Record<
  ManagementSection,
  { label: string; key: string }[]
> = {
  users: [
    { label: "Record", key: "id" },
    { label: "Name", key: "username" },
    { label: "Email", key: "email" },
    { label: "Actions", key: "actions" },
  ],
  badges: [
    { label: "Record", key: "id" },
    { label: "Name", key: "badgeName" },
    { label: "Required Score", key: "requiredScore" },
    { label: "Description", key: "description"},
    { label: "Status", key: "status" },
    { label: "Actions", key: "actions" },
  ],
  educationModules: [
    { label: "Record", key: "id" },
    { label: "Video Name", key: "videoName" },
    { label: "URL", key: "youtubeUrl" },
    { label: "Duration", key: "videoDuration" },
    { label: "Status", key: "status" },
    { label: "Actions", key: "actions" },
  ],

  quizQuestions: [
    { label: "Record", key: "id" },
    { label: "Question", key: "question" },
    { label: "Correct Answer", key: "correctAnswerIndex" },
    { label: "Status", key: "status" },
    { label: "Actions", key: "actions" },
  ],
  levels: [
    { label: "Record", key: "id" },
    { label: "Name", key: "levelName" },
    { label: "Level", key: "level" },
    { label: "Required XP", key: "requiredXP" },
    { label: "Status", key: "status" },
    { label: "Actions", key: "actions" },
  ],
  wasteCategories: [
    { label: "Record", key: "id" },
    { label: "Name", key: "categoryName" },
    { label: "Status", key: "status" },
    { label: "Actions", key: "actions" },
  ],
};

export const FIELD_CONFIGS: Record<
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
    {
      key: "description",
      label: "Description",
      type: "textarea",
      placeholder: "Enter the description for this badge.",
      required: false,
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
      options: CATEGORY_OPTIONS,
    },
    {
      key: "videoDuration",
      label: "Video Duration",
      type: "text",
      placeholder: "e.g. 3:45",
    },
  ],

    quizQuestions: [
    {
      key: "question",
      label: "Question",
      type: "textarea",
      required: true,
      placeholder: "Enter the quiz question.",
    },
    {
      key: "optionA",
      label: "Option A",
      type: "text",
      required: true,
      placeholder: "Enter the first answer option.",
    },
    {
      key: "optionB",
      label: "Option B",
      type: "text",
      required: true,
      placeholder: "Enter the second answer option.",
    },
    {
      key: "optionC",
      label: "Option C",
      type: "text",
      required: true,
      placeholder: "Enter the third answer option.",
    },
    {
      key: "correctAnswerIndex",
      label: "Correct Answer",
      type: "select",
      required: true,
      options: QUIZ_ANSWER_OPTIONS,
    },
    {
      key: "explanation",
      label: "Explanation",
      type: "textarea",
      placeholder: "Explain why the answer is correct.",
    },
  ],

  levels: [
    {
      key: "levelName",
      label: "Level Name",
      type: "text",
      required: true,
      placeholder: "e.g. Level 2",
    },
    {
      key: "level",
      label: "Level",
      type: "number",
      required: true,
      placeholder: "e.g. 2",
    },
    {
      key: "requiredXP",
      label: "Required XP",
      type: "number",
      placeholder: "e.g. 100",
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

export const ALLOWED_FIELDS: Record<
  EditableSection,
  string[]
> = {
  badges: [
    "badgeName", 
    "requiredScore",
    "description", 
    "status"],
  educationModules: [
    "videoName",
    "youtubeUrl",
    "categoryId",
    "videoDuration",
    "status",
  ],
  quizQuestions: [
    "question",
    "options",
    "correctAnswerIndex",
    "explanation",
    "isActive",
  ],
  levels: [
    "levelName",
    "level",
    "requiredXP",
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

export const REQUIRED_FIELDS: Record<
  EditableSection,
  string[]
> = {
  badges: ["badgeName", "requiredScore"],
  educationModules: ["videoName", "youtubeUrl"],
  quizQuestions: ["question", "options", "correctAnswerIndex", "isActive"],
  levels: ["levelName", "level", "requiredXP"],
  wasteCategories: ["categoryName", "isRecyclable"],
};

export const NUMERIC_FIELDS = new Set([
  "requiredScore",
  "requiredXP",
  "level",
  "correctAnswerIndex"
]);
