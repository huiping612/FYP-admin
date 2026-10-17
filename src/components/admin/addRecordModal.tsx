"use client";

import { useState, type FormEvent } from "react";
import { X, Plus, LoaderCircle } from "lucide-react";

import {
  type EditableSection,
  fieldConfigs,
  sectionTitles,
  prepareData,
  readFileAsBase64,
  validateBadgeImage,
} from "./recordFields";

type Props = {
  section: EditableSection;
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
  const [badgeImage, setBadgeImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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
      const data = prepareData(section, values);

      let imageBase64: string | undefined;

      if (section === "badges") {
        if (!badgeImage) {
          throw new Error("Please select a badge image.");
        }

        validateBadgeImage(badgeImage);
        imageBase64 = await readFileAsBase64(badgeImage);
      }

      const response = await fetch("/api/admin/management", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          collection: section,
          documentId: documentId.trim(),
          data,
          ...(section === "badges"
            ? {
                imageBase64,
                imageContentType: badgeImage?.type,
              }
            : {}),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to create record.");
      }

      onCreated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="th-modal-overlay">
      <div
        className="th-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-record-title"
      >
        <div className="th-modal-header">
          <div>
            <div className="th-modal-kicker">
              TRASH HUNT MANAGEMENT
            </div>
            <h2 id="add-record-title">
              Add New {sectionTitles[section]}
            </h2>
            <p>Enter the information below.</p>
          </div>

          <button
            type="button"
            className="th-modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="th-modal-body">
            <div className="th-form-group">
              <label htmlFor="add-document-id">
                Document ID
                {section === "wasteCategories" && (
                  <span className="th-required"> *</span>
                )}
              </label>
              <input
                id="add-document-id"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                placeholder={
                  section === "wasteCategories"
                    ? "e.g. category_11"
                    : "Leave blank for automatic ID"
                }
                required={section === "wasteCategories"}
                pattern="[a-zA-Z0-9_-]+"
                maxLength={120}
              />
            </div>

            {fieldConfigs[section].map((field) => (
              <div className="th-form-group" key={field.key}>
                <label htmlFor={`add-${field.key}`}>
                  {field.label}
                  {field.required && (
                    <span className="th-required"> *</span>
                  )}
                </label>

                {field.type === "textarea" ? (
                  <textarea
                    id={`add-${field.key}`}
                    value={values[field.key] ?? ""}
                    onChange={(e) =>
                      updateValue(field.key, e.target.value)
                    }
                    placeholder={field.placeholder}
                    required={field.required}
                    rows={3}
                    maxLength={2000}
                  />
                ) : field.type === "select" ? (
                  <select
                    id={`add-${field.key}`}
                    value={
                      values[field.key] ??
                      (field.key === "isRecyclable" ? "true" : "")
                    }
                    onChange={(e) =>
                      updateValue(field.key, e.target.value)
                    }
                    required={field.required}
                  >
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`add-${field.key}`}
                    type={field.type}
                    value={values[field.key] ?? ""}
                    onChange={(e) =>
                      updateValue(field.key, e.target.value)
                    }
                    placeholder={field.placeholder}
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

            {section === "badges" && (
              <div className="th-form-group">
                <label htmlFor="add-badge-image">
                  Badge Image <span className="th-required">*</span>
                </label>
                <input
                  id="add-badge-image"
                  type="file"
                  accept="image/png,image/jpeg"
                  required
                  onChange={(e) =>
                    setBadgeImage(e.target.files?.[0] ?? null)
                  }
                />
                {badgeImage && (
                  <small>Selected: {badgeImage.name}</small>
                )}
                <small>PNG/JPG, maximum 700 KB.</small>
              </div>
            )}

            <div className="th-form-group">
              <label htmlFor="add-status">Status</label>
              <select
                id="add-status"
                value={values.status ?? "active"}
                onChange={(e) =>
                  updateValue("status", e.target.value)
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
                <LoaderCircle size={17} className="th-spin" />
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