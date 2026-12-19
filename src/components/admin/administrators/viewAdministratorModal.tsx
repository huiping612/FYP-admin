"use client";

import { X, Pencil, Trash2 } from "lucide-react";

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
  canManage: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function ViewAdministratorModal({
  administrator,
  currentUid,
  canManage,
  onClose,
  onEdit,
  onDelete,
}: Props) {
  const isSelf = administrator.uid === currentUid;

  const status = administrator.isActive
    ? "active"
    : "inactive";

  const fields = [
    {
      label: "Administrator Name",
      value: administrator.adminName,
    },
    {
      label: "Email",
      value: administrator.email,
    },
    {
      label: "Role",
      value:
        administrator.role === "super_admin"
          ? "Super Admin"
          : "Administrator",
    },
  ];

  return (
    <div className="th-modal-overlay">
      <section
        className="th-modal th-record-dialog th-view-record-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="administrator-details-title"
      >
        {/* Header */}
        <div className="th-modal-header th-record-header">
          <div className="th-record-heading">
            <h2 id="administrator-details-title">
              Administrator Details
            </h2>

            <span className={`th-record-status ${status}`}>
              <i />
              {administrator.isActive
                ? "Active"
                : "Inactive"}
            </span>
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

        {/* Administrator details */}
        <div className="th-modal-body th-record-body">
          <dl className="th-record-details-grid">
            {fields.map(({ label, value }) => (
              <div
                key={label}
                className="th-record-detail"
              >
                <dt>{label}</dt>
                <dd>{value || "—"}</dd>
              </div>
            ))}
          </dl>

          {/* Administrator reference */}
          <div className="th-record-reference">
            <span>Administrator UID</span>
            <code>{administrator.uid}</code>
          </div>
        </div>

        {/* Footer */}
        <div className="th-modal-footer th-record-footer">
          <div className="th-record-footer-actions">
            {canManage ? (
              <>
                <button
                  type="button"
                  className="th-btn-create"
                  onClick={onEdit}
                >
                  <Pencil size={16} />
                  Edit Administrator
                </button>

                {!isSelf && (
                  <button
                    type="button"
                    className="th-record-delete"
                    onClick={onDelete}
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                className="th-btn-cancel"
                onClick={onClose}
              >
                Close
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}