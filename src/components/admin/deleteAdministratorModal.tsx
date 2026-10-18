
"use client";

import { useState } from "react";
import { Trash2, LoaderCircle } from "lucide-react";

type Props = {
  administrator: {
    uid: string;
    adminName: string;
  };
  onClose: () => void;
  onDeleted: () => void;
};

export default function DeleteAdministratorModal({
  administrator,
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
        `/api/admin/administrators/${encodeURIComponent(administrator.uid)}`,
        {
          method: "DELETE",
          credentials: "same-origin",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to delete administrator.");
      }

      onDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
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
        aria-labelledby="delete-admin-title"
      >
        <div className="th-delete-simple-content">
          <div className="th-delete-simple-icon">
            <Trash2 size={34} />
          </div>

          <h2 id="delete-admin-title">Remove Administrator?</h2>

          <p>
            Are you sure you want to remove administrator access for{" "}
            <strong>{administrator.adminName}</strong>?
            <br />
            Their Firebase account will not be deleted.
          </p>

          {error && <div className="th-form-error" role="alert">{error}</div>}
        </div>

        <div className="th-modal-footer">
          <button type="button" className="th-btn-cancel" onClick={onClose} disabled={deleting}>
            Cancel
          </button>

          <button type="button" className="th-btn-delete" onClick={handleDelete} disabled={deleting}>
            {deleting ? <LoaderCircle size={17} className="th-spin" /> : <Trash2 size={17} />}
            {deleting ? "Removing..." : "Remove"}
          </button>
        </div>
      </div>
    </div>
  );
}
