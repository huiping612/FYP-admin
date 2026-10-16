
"use client";

import { useState } from "react";
import {
  Trash2,
  X,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

type Props = {
  collection: string;
  documentId: string;
  recordName: string;
  onClose: () => void;
  onDeleted: () => void;
};

export default function DeleteRecordModal({
  collection,
  documentId,
  recordName,
  onClose,
  onDeleted,
}: Props) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    if (deleting) return;

    setDeleting(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/management",
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          body: JSON.stringify({
            collection,
            documentId,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to delete record."
        );
      }

      onDeleted();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="th-modal-overlay">
      <div
        className="th-modal th-delete-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="th-delete-title"
        aria-describedby="th-delete-description"
      >
        <div className="th-modal-header">
          <div>
            <div className="th-delete-icon">
              <AlertTriangle size={23} />
            </div>

            <h2 id="th-delete-title">
              Delete Record?
            </h2>

            <p id="th-delete-description">
              Are you sure you want to delete
              <strong> {recordName}</strong>?
            </p>
          </div>

          <button
            type="button"
            className="th-modal-close"
            onClick={onClose}
            disabled={deleting}
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>

        <div className="th-delete-body">
          <p>
            This action will permanently remove the
            selected record from Firebase Firestore.
            It cannot be undone.
          </p>

          <div className="th-delete-record-info">
            <span>Document ID</span>
            <strong>{documentId}</strong>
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
            disabled={deleting}
          >
            Cancel
          </button>

          <button
            type="button"
            className="th-btn-delete"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? (
              <LoaderCircle
                size={17}
                className="th-spin"
              />
            ) : (
              <Trash2 size={17} />
            )}

            {deleting ? "Deleting..." : "Delete Record"}
          </button>
        </div>
      </div>
    </div>
  );
}
