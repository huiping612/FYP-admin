
"use client";

import { useState, type FormEvent } from "react";
import { X, Plus, LoaderCircle } from "lucide-react";

export type AddSection =
  | "badges"
  | "educationModules"
  | "levels"
  | "wasteCategories";

type FieldType = "text" | "number" | "select" | "textarea";

type FieldConfig = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  options?: { label: string; value: string }[];
};

const fieldConfigs: Record<AddSection, FieldConfig[]> = {
  badges: [
    {
      key: "badgeName",
      label: "Badge Name",
      type: "text",
      required: true,
      placeholder: "Enter badge name",
    },
    {
      key: "description",
      label: "Description",
      type: "textarea",
      placeholder: "Describe how the badge is earned",
    },
    {
      key: "target",
      label: "Target",
      type: "number",
      placeholder: "Enter target value",
    },
  ],

  educationModules: [
    {
      key: "videoName",
      label: "Video Name",
      type: "text",
      required: true,
      placeholder: "Enter video title",
    },
    {
      key: "youtubeUrl",
      label: "YouTube URL",
      type: "text",
      required: true,
      placeholder: "https://www.youtube.com/watch?v=...",
    },
    {
      key: "categoryId",
      label: "Waste Category ID",
      type: "select",
      required: true,
      options: [
        { label: "Select a category", value: "" },
        { label: "Plastic", value: "category_01" },
        { label: "Paper", value: "category_02" },
        { label: "Metal", value: "category_03" },
        { label: "E-Waste", value: "category_06" },
        { label: "Organic", value: "category_08" },
        { label: "Glass", value: "category_09" },
      ],
    },
  ],

  levels: [
    {
      key: "levelName",
      label: "Level Name",
      type: "text",
      required: true,
      placeholder: "Enter level name",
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
      placeholder: "Enter level number",
    },
    {
      key: "duration",
      label: "Duration (seconds)",
      type: "number",
      placeholder: "Enter duration",
    },
    {
      key: "target",
      label: "Target",
      type: "number",
      placeholder: "Enter target value",
    },
  ],

  wasteCategories: [
    {
      key: "categoryName",
      label: "Category Name",
      type: "text",
      required: true,
      placeholder: "Enter category name",
    },
    {
      key: "description",
      label: "Description",
      type: "textarea",
      placeholder: "Describe this waste category",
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
      placeholder: "Enter an educational fact",
    },
    {
      key: "ecoTip",
      label: "Eco Tip",
      type: "textarea",
      placeholder: "Enter an environmental tip",
    },
  ],
};

const titles: Record<AddSection, string> = {
  badges: "Add New Badge",
  educationModules: "Add Education Content",
  levels: "Add Game Level",
  wasteCategories: "Add Waste Category",
};

type Props = {
  section: AddSection;
  onClose: () => void;
  onCreated: () => void;
};

export default function AddRecordModal({
  section,
  onClose,
  onCreated,
}: Props) {
  const [values, setValues] = useState<Record<string, string>>({
    status: "active",
    isRecyclable: "true",
  });

  const [documentId, setDocumentId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fields = fieldConfigs[section];

  function updateValue(key: string, value: string) {
    setValues((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const data: Record<string, string | number | boolean> = {
        status: values.status || "active",
      };

      for (const field of fields) {
        const raw = values[field.key] ?? "";

        if (raw.trim() === "") continue;

        if (field.type === "number") {
          const numberValue = Number(raw);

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
          data[field.key] = raw === "true";
        } else if (field.key === "categoryName") {
          data[field.key] = raw.trim().toLowerCase();
        } else {
          data[field.key] = raw.trim();
        }
      }

      if (section === "wasteCategories") {
        data.isRecyclable = values.isRecyclable !== "false";
      }

      const response = await fetch(
        "/api/admin/management",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          body: JSON.stringify({
            collection: section,
            documentId: documentId.trim(),
            data,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to create record."
        );
      }

      onCreated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="th-modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        className="th-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="th-modal-title"
      >
        <div className="th-modal-header">
          <div>
            <div className="th-modal-kicker">
              TRASH HUNT MANAGEMENT
            </div>

            <h2 id="th-modal-title">
              {titles[section]}
            </h2>

            <p>
              Enter the information below to create a
              new Firestore record.
            </p>
          </div>

          <button
            type="button"
            className="th-modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="th-modal-body">
            {/* Optional custom document ID.
                Required for waste categories. */}
            <div className="th-form-group">
              <label htmlFor="new-document-id">
                Document ID
                {section === "wasteCategories" && (
                  <span className="th-required"> *</span>
                )}
              </label>

              <input
                id="new-document-id"
                value={documentId}
                onChange={(event) =>
                  setDocumentId(event.target.value)
                }
                placeholder={
                  section === "wasteCategories"
                    ? "e.g. category_11"
                    : "Leave blank for automatic ID"
                }
                required={section === "wasteCategories"}
                pattern="[a-zA-Z0-9_-]+"
                maxLength={120}
              />

              <small>
                {section === "wasteCategories"
                  ? "Use a new unique category ID. Existing category IDs must not be changed."
                  : "Optional. Firestore will generate an ID if left blank."}
              </small>
            </div>

            {fields.map((field) => (
              <div className="th-form-group" key={field.key}>
                <label htmlFor={`field-${field.key}`}>
                  {field.label}
                  {field.required && (
                    <span className="th-required"> *</span>
                  )}
                </label>

                {field.type === "textarea" ? (
                  <textarea
                    id={`field-${field.key}`}
                    value={values[field.key] ?? ""}
                    placeholder={field.placeholder}
                    onChange={(event) =>
                      updateValue(field.key, event.target.value)
                    }
                    required={field.required}
                    rows={3}
                    maxLength={2000}
                  />
                ) : field.type === "select" ? (
                  <select
                    id={`field-${field.key}`}
                    value={
                      values[field.key] ??
                      (field.key === "isRecyclable"
                        ? "true"
                        : "")
                    }
                    onChange={(event) =>
                      updateValue(field.key, event.target.value)
                    }
                    required={field.required}
                  >
                    {field.options?.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`field-${field.key}`}
                    type={field.type}
                    value={values[field.key] ?? ""}
                    placeholder={field.placeholder}
                    onChange={(event) =>
                      updateValue(field.key, event.target.value)
                    }
                    required={field.required}
                    min={field.type === "number" ? 0 : undefined}
                    step={field.type === "number" ? 1 : undefined}
                    maxLength={
                      field.type === "text" ? 2000 : undefined
                    }
                  />
                )}
              </div>
            ))}

            {/* Status */}
            <div className="th-form-group">
              <label htmlFor="new-status">
                Status <span className="th-required">*</span>
              </label>

              <select
                id="new-status"
                value={values.status ?? "active"}
                onChange={(event) =>
                  updateValue("status", event.target.value)
                }
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {error && (
              <div className="th-form-error" role="alert">
                {error}
              </div>
            )}
          </div>

          <div className="th-modal-footer">
            <button
              type="button"
              className="th-btn-cancel"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="th-btn-create"
              disabled={saving}
            >
              {saving ? (
                <LoaderCircle
                  size={17}
                  className="th-spin"
                />
              ) : (
                <Plus size={17} />
              )}

              {saving ? "Creating..." : "Create Record"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
