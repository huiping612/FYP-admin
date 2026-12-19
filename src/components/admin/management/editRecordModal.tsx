"use client";

import { useState, type FormEvent } from "react";
import { X, Save, LoaderCircle, ImagePlus } from "lucide-react";

import type { EditableSection } from "@/config/collections";

import {
  FIELD_CONFIGS,
  SECTION_TITLES,
} from "@/config/managementConfig";

import { managementApi } from "@/services/managementApi";

import {
  prepareData,
  recordToValues,
} from "@/utils/recordUtils";

import {
  readFileAsBase64,
  validateBadgeImage,
} from "@/utils/badgeImageUtils";

import RecordFormFields from "./recordFormFields";

type Props = {
  section: EditableSection;
  record: Record<string, unknown>;
  onClose: () => void;
  onSaved: () => void;
};

export default function EditRecordModal({
  section,
  record,
  onClose,
  onSaved,
}: Props) {
  const documentId = String(record.id ?? "");

  const [values, setValues] = useState<Record<string, string>>(
    () => recordToValues(section, record)
  );

  const [badgeImage, setBadgeImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateValue(key: string, value: string) {
    setValues((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const data = prepareData(section, values);

      // Allow optional text fields to be cleared.
      for (const field of FIELD_CONFIGS[section]) {
        if (
          !field.required &&
          (field.type === "text" || field.type === "textarea") &&
          (values[field.key] ?? "").trim() === ""
        ) {
          data[field.key] = "";
        }
      }

      let imageBase64: string | undefined;
      let imageContentType: string | undefined;

      if (section === "badges" && badgeImage) {
        validateBadgeImage(badgeImage);

        imageBase64 = await readFileAsBase64(badgeImage);
        imageContentType = badgeImage.type;
      }

      await managementApi.update({
        collection: section,
        documentId,
        data,
        ...(imageBase64
          ? { imageBase64, imageContentType }
          : {}),
      });

      onSaved();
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
    <div className="th-modal-overlay">
      <section
        className="th-modal th-record-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-record-title"
      >
        {/* Header */}
        <div className="th-modal-header th-record-header">
          <div className="th-record-heading">
            <h2 id="edit-record-title">
              Edit {SECTION_TITLES[section]}
            </h2>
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

        <form
          className="th-record-form"
          onSubmit={handleSubmit}
        >
          <div className="th-modal-body th-record-body">
            <div className="th-record-form-grid">
              {/* Record fields */}
              <RecordFormFields
                section={section}
                values={values}
                onChange={updateValue}
                prefix="edit"
              />

              {/* Badge image */}
              {section === "badges" && (
                <div className="th-form-group th-record-full-width">
                  <label htmlFor="edit-badge-image">
                    Badge Image
                  </label>

                  <div className="th-record-upload">
                    <ImagePlus size={24} />

                    <div className="th-record-upload-content">
                      <input
                        id="edit-badge-image"
                        type="file"
                        accept="image/png,image/jpeg"
                        onChange={(event) =>
                          setBadgeImage(
                            event.target.files?.[0] ?? null
                          )
                        }
                      />

                      <small>
                        PNG or JPG. Maximum 700 KB.
                        Leave empty to keep the existing image.
                      </small>
                    </div>
                  </div>
                </div>
              )}

              {/* Status */}
              <div className="th-form-group">
                <label htmlFor="edit-status">
                  Status
                </label>

                <select
                  id="edit-status"
                  value={values.status ?? "active"}
                  onChange={(event) =>
                    updateValue("status", event.target.value)
                  }
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div className="th-form-error" role="alert">
                {error}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="th-modal-footer th-record-footer">
            <div className="th-record-footer-actions">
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
                  <Save size={17} />
                )}

                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}