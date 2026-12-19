"use client";

import { useState, type FormEvent } from "react";
import { X, Save, LoaderCircle } from "lucide-react";

import type { AdminRole } from "@/lib/requireAdmin";

type Administrator = {
  uid: string;
  adminName: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
};

type Props = {
  administrator: Administrator;
  currentUid: string;
  onClose: () => void;
  onSaved: () => void;
};

export default function EditAdministratorModal({
  administrator,
  currentUid,
  onClose,
  onSaved,
}: Props) {
  const [adminName, setAdminName] = useState(
    administrator.adminName
  );

  const [role, setRole] = useState(
    administrator.role
  );

  const [isActive, setIsActive] = useState(
    administrator.isActive
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isSelf = administrator.uid === currentUid;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        `/api/admin/administrators/${encodeURIComponent(
          administrator.uid
        )}`,
        {
          method: "PATCH",

          headers: {
            "Content-Type": "application/json",
          },

          credentials: "same-origin",

          body: JSON.stringify({
            adminName: adminName.trim(),
            role: isSelf
              ? administrator.role
              : role,
            isActive: isSelf
              ? administrator.isActive
              : isActive,
          }),
        }
      );

      const result = await response.json().catch(
        () => null
      );

      if (!response.ok) {
        throw new Error(
          result?.error ||
            "Unable to update administrator."
        );
      }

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
        aria-labelledby="edit-admin-title"
      >
        {/* Header */}
        <div className="th-modal-header th-record-header">
          <div className="th-record-heading">
            <h2 id="edit-admin-title">
              Edit Administrator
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

        {/* Administrator form */}
        <form
          className="th-record-form"
          onSubmit={handleSubmit}
        >
          <div className="th-modal-body th-record-body">
            <div className="th-record-form-grid">
              {/* Administrator name */}
              <div className="th-form-group">
                <label htmlFor="edit-admin-name">
                  Administrator Name{" "}
                  <span className="th-required">*</span>
                </label>

                <input
                  id="edit-admin-name"
                  type="text"
                  value={adminName}
                  onChange={(event) =>
                    setAdminName(event.target.value)
                  }
                  required
                  minLength={2}
                  maxLength={100}
                  disabled={saving}
                />
              </div>

              {/* Email */}
              <div className="th-form-group">
                <label htmlFor="edit-admin-email">
                  Email
                </label>

                <input
                  id="edit-admin-email"
                  type="email"
                  value={administrator.email}
                  disabled
                />

                <small>
                  Email changes require a separate verified process.
                </small>
              </div>

              {/* Role */}
              <div className="th-form-group">
                <label htmlFor="edit-admin-role">
                  Role
                </label>

                <select
                  id="edit-admin-role"
                  value={role}
                  onChange={(event) =>
                    setRole(event.target.value as AdminRole)
                  }
                  disabled={isSelf || saving}
                >
                  <option value="admin">
                    Administrator
                  </option>

                  <option value="super_admin">
                    Super Admin
                  </option>
                </select>
              </div>

              {/* Status */}
              <div className="th-form-group">
                <label htmlFor="edit-admin-status">
                  Status
                </label>

                <select
                  id="edit-admin-status"
                  value={isActive ? "active" : "inactive"}
                  onChange={(event) =>
                    setIsActive(
                      event.target.value === "active"
                    )
                  }
                  disabled={isSelf || saving}
                >
                  <option value="active">
                    Active
                  </option>

                  <option value="inactive">
                    Inactive
                  </option>
                </select>

                {isSelf && (
                  <small>
                    You cannot change your own role or status.
                  </small>
                )}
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