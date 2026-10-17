"use client";

import { X, Pencil, Trash2 } from "lucide-react";
import {
  type EditableSection,
  fieldConfigs,
  sectionTitles,
} from "./recordFields";

type Section = EditableSection | "users";

type Props = {
  section: Section;
  record: Record<string, unknown>;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

function displayValue(value: unknown): string {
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

export default function ViewRecordModal({
  section,
  record,
  onClose,
  onEdit,
  onDelete,
}: Props) {
  const id = String(record.id ?? "");

  const fields =
    section === "users"
      ? Object.keys(record)
          .filter((key) => key !== "id")
          .filter(
            (key) =>
              !/password|token|secret|credential|session/i.test(key)
          )
          .map((key) => ({ key, label: key }))
      : fieldConfigs[section].map(({ key, label }) => ({
          key,
          label,
        }));

  const imageUrl =
    section === "badges"
      ? `/api/admin/management/badge-image?badgeId=${encodeURIComponent(
          id
        )}`
      : "";

  return (
    <div className="th-modal-overlay">
      <div
        className="th-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-record-title"
      >
        <div className="th-modal-header">
          <div>
            <div className="th-modal-kicker">
              TRASH HUNT MANAGEMENT
            </div>
            <h2 id="view-record-title">
              {section === "users"
                ? "User Details"
                : `${sectionTitles[section]} Details`}
            </h2>
            <p>View the selected Firestore record.</p>
          </div>

          <button
            type="button"
            className="th-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>

        <div className="th-modal-body">
          {section === "badges" && (
            <div className="th-badge-preview">
              {/* Protected same-origin image endpoint */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={displayValue(record.badgeName)}
                className="th-badge-preview-image"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            </div>
          )}

          <div className="th-detail-item">
            <span>Document ID</span>
            <strong>{id}</strong>
          </div>

          {fields.map(({ key, label }) => (
            <div className="th-detail-item" key={key}>
              <span>{label}</span>
              <strong>{displayValue(record[key])}</strong>
            </div>
          ))}

          {section !== "users" && (
            <div className="th-detail-item">
              <span>Status</span>
              <strong>{displayValue(record.status)}</strong>
            </div>
          )}
        </div>

        <div className="th-modal-footer">
          <button
            type="button"
            className="th-btn-cancel"
            onClick={onClose}
          >
            Close
          </button>

          {section !== "users" && (
            <>
              <button
                type="button"
                className="th-btn-create"
                onClick={onEdit}
              >
                <Pencil size={17} />
                Edit
              </button>

              <button
                type="button"
                className="th-btn-delete"
                onClick={onDelete}
              >
                <Trash2 size={17} />
                Delete
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}