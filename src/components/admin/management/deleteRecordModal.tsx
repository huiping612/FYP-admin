"use client";

import { useState } from "react";
import { Trash2, LoaderCircle } from "lucide-react";

import type { EditableSection } from "@/config/collections";
import { managementApi } from "@/services/managementApi";

type Props = {
  collection: EditableSection;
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
      await managementApi.delete(collection, documentId);
      onDeleted();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="th-modal-overlay">
      <div
        className="th-modal th-delete-modal th-delete-simple"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-record-title"
        aria-describedby="delete-record-description"
      >
        <div className="th-delete-simple-content">
          <div className="th-delete-simple-icon">
            <Trash2 size={34} />
          </div>

          <h2 id="delete-record-title">Delete Record?</h2>

          <p id="delete-record-description">
            Are you sure you want to delete{" "}
            <strong>{recordName}</strong>?
            <br />
            This action cannot be undone.
          </p>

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
              <LoaderCircle size={17} className="th-spin" />
            ) : (
              <Trash2 size={17} />
            )}
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
