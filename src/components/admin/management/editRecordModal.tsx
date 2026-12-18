"use client";

import { useState, type FormEvent } from "react";
import { X, Save, LoaderCircle } from "lucide-react";

import type { EditableSection } from "@/config/collections";
import { FIELD_CONFIGS, SECTION_TITLES,} from "@/config/managementConfig";
import { managementApi } from "@/services/managementApi";
import { prepareData, recordToValues } from "@/utils/recordUtils";
import { readFileAsBase64, validateBadgeImage } from "@/utils/badgeImageUtils";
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
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const data = prepareData(section, values);

      // Preserve existing behavior: clearing an optional
      // field saves an empty string to Firestore.
      for (const field of FIELD_CONFIGS[section]) {
        if (
          !field.required &&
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
        aria-labelledby="edit-record-title"
      >
        <div className="th-modal-header">
          <div>
            <div className="th-modal-kicker">
              TRASH HUNT MANAGEMENT
            </div>
            <h2 id="edit-record-title">
              Edit {SECTION_TITLES[section]}
            </h2>
            <p>Update the information below.</p>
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
              <label>Document ID</label>
              <input value={documentId} disabled />
              <small>Document ID cannot be changed.</small>
            </div>

            <RecordFormFields
              section={section}
              values={values}
              onChange={updateValue}
              prefix="edit"
            />

            {section === "badges" && (
              <div className="th-form-group">
                <label htmlFor="edit-badge-image">
                  Replace Badge Image
                </label>
                <input
                  id="edit-badge-image"
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(e) =>
                    setBadgeImage(e.target.files?.[0] ?? null)
                  }
                />
                <small>
                  Optional. Leave empty to keep the existing image.
                  Maximum 700 KB.
                </small>
              </div>
            )}

            <div className="th-form-group">
              <label htmlFor="edit-status">Status</label>
              <select
                id="edit-status"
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
                <Save size={17} />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
