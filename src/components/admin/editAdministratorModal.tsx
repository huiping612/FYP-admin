
"use client";

import { useState, type FormEvent } from "react";
import { X, Save, LoaderCircle } from "lucide-react";

type Administrator = {
  uid: string;
  adminName: string;
  email: string;
  role: "admin" | "super_admin";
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
  const [adminName, setAdminName] = useState(administrator.adminName);
  const [role, setRole] = useState(administrator.role);
  const [isActive, setIsActive] = useState(administrator.isActive);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isSelf = administrator.uid === currentUid;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        `/api/admin/administrators/${encodeURIComponent(administrator.uid)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ adminName, role, isActive }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update administrator.");
      }

      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="th-modal-overlay">
      <div className="th-modal" role="dialog" aria-modal="true" aria-labelledby="edit-admin-title">
        <div className="th-modal-header">
          <div>
            <div className="th-modal-kicker">TRASH HUNT ADMINISTRATION</div>
            <h2 id="edit-admin-title">Edit Administrator</h2>
            <p>Update administrator information and access.</p>
          </div>

          <button type="button" className="th-modal-close" onClick={onClose} disabled={saving} aria-label="Close">
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="th-modal-body">
            <div className="th-form-group">
              <label>Administrator UID</label>
              <input value={administrator.uid} disabled />
            </div>

            <div className="th-form-group">
              <label>Email</label>
              <input value={administrator.email} disabled />
              <small>Email changes require a separate verified process.</small>
            </div>

            <div className="th-form-group">
              <label htmlFor="edit-admin-name">Administrator Name</label>
              <input
                id="edit-admin-name"
                value={adminName}
                onChange={(event) => setAdminName(event.target.value)}
                required
                minLength={2}
                maxLength={100}
              />
            </div>

            <div className="th-form-group">
              <label htmlFor="edit-admin-role">Role</label>
              <select
                id="edit-admin-role"
                value={role}
                onChange={(event) => setRole(event.target.value as Administrator["role"])}
                disabled={isSelf}
              >
                <option value="admin">Administrator</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>

            <div className="th-form-group">
              <label htmlFor="edit-admin-status">Status</label>
              <select
                id="edit-admin-status"
                value={isActive ? "active" : "inactive"}
                onChange={(event) => setIsActive(event.target.value === "active")}
                disabled={isSelf}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {error && <div className="th-form-error" role="alert">{error}</div>}
          </div>

          <div className="th-modal-footer">
            <button type="button" className="th-btn-cancel" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="th-btn-create" disabled={saving}>
              {saving ? <LoaderCircle size={17} className="th-spin" /> : <Save size={17} />}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
