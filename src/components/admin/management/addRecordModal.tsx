"use client";

import { useState, type FormEvent } from "react";
import { X, Plus, LoaderCircle } from "lucide-react";

import type { EditableSection } from "@/config/collections";
import { SECTION_TITLES } from "@/config/managementConfig";
import { managementApi } from "@/services/managementApi";
import { prepareData } from "@/utils/recordUtils";
import { readFileAsBase64, validateBadgeImage } from "@/utils/badgeImageUtils";
import RecordFormFields from "./recordFormFields";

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
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const data = prepareData(section, values);

      let imageBase64: string | undefined;
      let imageContentType: string | undefined;

      if (section === "badges") {
        if (!badgeImage) {
          throw new Error("Please select a badge image.");
        }

        validateBadgeImage(badgeImage);
        imageBase64 = await readFileAsBase64(badgeImage);
        imageContentType = badgeImage.type;
      }

      await managementApi.create({
        collection: section,
        documentId: documentId.trim(),
        data,
        ...(section === "badges"
          ? { imageBase64, imageContentType }
          : {}),
      });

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
              Add New {SECTION_TITLES[section]}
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

            <RecordFormFields
              section={section}
              values={values}
              onChange={updateValue}
              prefix="add"
            />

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
