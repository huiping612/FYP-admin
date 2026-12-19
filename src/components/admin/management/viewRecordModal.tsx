"use client";

import { X, Pencil, Trash2 } from "lucide-react";

import type { ManagementSection } from "@/config/collections";

import {
  FIELD_CONFIGS,
  SECTION_TITLES,
} from "@/config/managementConfig";

import {
  displayValue,
  getCellValue,
  getStatus,
} from "@/utils/recordUtils";

type Props = {
  section: ManagementSection;
  record: Record<string, unknown>;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

function formatLabel(key: string): string {
  const label = key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ");

  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function ViewRecordModal({
  section,
  record,
  onClose,
  onEdit,
  onDelete,
}: Props) {
  const documentId = String(record.id ?? "");
  const isUser = section === "users";
  const status = getStatus(record);

  const title = isUser
    ? "User Details"
    : `${SECTION_TITLES[section]} Details`;

  const statusLabel =
    status === "active"
      ? "Active"
      : status === "inactive"
        ? "Inactive"
        : "Not specified";

  const fields = isUser
    ? Object.keys(record)
        .filter((key) => key !== "id")
        .filter(
          (key) =>
            !/password|token|secret|credential|session/i.test(key)
        )
        .map((key) => ({
          key,
          label: formatLabel(key),
          fullWidth: displayValue(record[key]).length > 80,
        }))
    : FIELD_CONFIGS[section].map((field) => ({
        key: field.key,
        label: field.label,
        fullWidth:
          field.type === "textarea" ||
          field.key === "youtubeUrl",
      }));

  const imageUrl =
    `/api/admin/management/badge-image?badgeId=${encodeURIComponent(
      documentId
    )}`;

  return (
    <div className="th-modal-overlay">
      <section
        className="th-modal th-record-dialog th-view-record-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-record-title"
      >
        {/* Header */}
        <div className="th-modal-header th-record-header">
          <div className="th-record-heading">
            <h2 id="view-record-title">{title}</h2>

            {!isUser && (
              <span
                className={`th-record-status ${status}`}
              >
                <i />
                {statusLabel}
              </span>
            )}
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

        {/* Record details */}
        <div className="th-modal-body th-record-body">
          {section === "badges" && (
            <div className="th-record-image-panel">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={displayValue(record.badgeName)}
                className="th-record-image"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            </div>
          )}

          <dl className="th-record-details-grid">
            {fields.map(({ key, label, fullWidth }) => {
              const value =
                section === "quizQuestions"
                  ? getCellValue(record, key)
                  : displayValue(record[key]);

              const isCorrectAnswer =
                section === "quizQuestions" &&
                key === "correctAnswerIndex";

              return (
                <div
                  key={key}
                  className={[
                    "th-record-detail",
                    fullWidth ? "th-record-full-width" : "",
                    isCorrectAnswer ? "th-record-correct" : "",
                  ].join(" ")}
                >
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              );
            })}
          </dl>

          {/* Internal record reference */}
          <div className="th-record-reference">
            <span>Document ID</span>
            <code>{documentId}</code>
          </div>
        </div>

        {/* Footer */}
        <div className="th-modal-footer th-record-footer">
          <div className="th-record-footer-actions">
            {!isUser && (
              <>
                <button
                  type="button"
                  className="th-btn-create"
                  onClick={onEdit}
                >
                  <Pencil size={16} />
                  Edit Record
                </button>

                <button
                  type="button"
                  className="th-record-delete"
                  onClick={onDelete}
                >
                  <Trash2 size={16} />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}