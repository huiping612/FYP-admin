"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  ShieldCheck,
  X,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import type { AdminRole } from "@/lib/requireAdmin";
import EditAdministratorModal from "./editAdministratorModal";
import DeleteAdministratorModal from "./deleteAdministratorModal";
import AddAdministratorModal from "./addAdministratorModal";

type Administrator = {
  uid: string;
  adminName: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
};

type Props = {
  currentUid: string;
  currentRole: AdminRole;
};

export default function AdministratorManagementClient({
  currentUid,
  currentRole,
}: Props) {
    const [administrators, setAdministrators] = useState<Administrator[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedAdmin, setSelectedAdmin] = useState<Administrator | null>(null);

    const [showAddModal, setShowAddModal] = useState(false);
    const [editTarget, setEditTarget] = useState<Administrator | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Administrator | null>(null);
    const canManage = currentRole === "super_admin";

    const loadAdministrators = useCallback(async () => {
        setLoading(true);
        setError("");

    try {
        const response = await fetch("/api/admin/administrators", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to load administrators.");
        }

        setAdministrators(result.administrators ?? []);
        } catch (err) {
        setError(
            err instanceof Error ? err.message : "Something went wrong."
        );
        } finally {
        setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadAdministrators();
    }, [loadAdministrators]);

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();

        return administrators.filter((admin) =>
        [admin.adminName, admin.email, admin.role]
            .join(" ")
            .toLowerCase()
            .includes(query)
        );
    }, [administrators, search]);

    return (
    <>
        <div className="th-kicker">
            ADMINISTRATOR ACCESS CONTROL
        </div>

        <h1 className="th-title">Administrators.</h1>

        <p className="th-subtitle">
            View administrator accounts, roles and access status.
            {canManage
            ? " You have Super Admin permissions."
            : " Your access is read-only."}
        </p>

        <div className="th-card th-table-card">
            <div className="th-table-tools">
            <label className="th-search-wrap">
                <Search size={17} />
                <input
                type="text"
                placeholder="Search administrators..."
                aria-label="Search administrators"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                />
            </label>

            {canManage && (
            <button
                type="button"
                className="th-add-button"
                onClick={() => setShowAddModal(true)}
            >
                <Plus size={17} />
                Add
            </button>
            )}
        </div>

        {error && (
          <div className="th-form-error" role="alert">
            {error}
          </div>
        )}

        <div className="th-table-scroll">
          <table className="th-table">
            <thead>
              <tr>
                <th>Administrator</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="th-empty">
                    Loading administrators...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="th-empty">
                    No administrators found.
                  </td>
                </tr>
              ) : (
                filtered.map((admin) => (
                  <tr
                    key={admin.uid}
                    className="th-clickable-row"
                    tabIndex={0}
                    aria-label={`View administrator ${admin.adminName}`}
                    onClick={() => setSelectedAdmin(admin)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) {
                        return;
                      }

                      if (
                        event.key === "Enter" ||
                        event.key === " "
                      ) {
                        event.preventDefault();
                        setSelectedAdmin(admin);
                      }
                    }}
                  >
                    {/* Administrator name */}
                    <td>
                      <span className="th-record">
                        <span className="th-record-icon">
                          <ShieldCheck size={15} />
                        </span>
                        <strong>
                          {admin.adminName}
                          {admin.uid === currentUid ? " (You)" : ""}
                        </strong>
                      </span>
                    </td>

                    <td>
                      <span className="th-cell-value">
                        {admin.email}
                      </span>
                    </td>

                    <td>
                      {admin.role === "super_admin"
                        ? "Super Admin"
                        : "Admin"}
                    </td>

                    <td>
                      <span
                        className={`th-status ${
                          admin.isActive ? "active" : "inactive"
                        }`}
                      >
                        {admin.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      {canManage && admin.uid !== currentUid ? (
                        <div className="th-admin-actions">
                          <button
                            type="button"
                            className="th-delete-action"
                            title="Delete administrator"
                            aria-label={`Delete ${admin.adminName}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setDeleteTarget(admin);
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ) : (
                        <span className="th-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="th-table-footer">
          <span>
            {filtered.length} of {administrators.length} administrators
          </span>
          <span>
            {canManage ? "Super Admin" : "Read-only access"}
          </span>
        </div>
      </div>

      {/* Administrator Details Modal */}
      {selectedAdmin && (
        <div className="th-modal-overlay">
          <div
            className="th-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="administrator-details-title"
          >
            <div className="th-modal-header">
              <div>
                <div className="th-modal-kicker">
                  TRASH HUNT ADMINISTRATION
                </div>
                <h2 id="administrator-details-title">
                  Administrator Details
                </h2>
                <p>View administrator account information.</p>
              </div>

              <button
                type="button"
                className="th-modal-close"
                onClick={() => setSelectedAdmin(null)}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <div className="th-modal-body">
              <div className="th-detail-item">
                <span>Administrator UID</span>
                <strong>{selectedAdmin.uid}</strong>
              </div>

              <div className="th-detail-item">
                <span>Name</span>
                <strong>{selectedAdmin.adminName}</strong>
              </div>

              <div className="th-detail-item">
                <span>Email</span>
                <strong>{selectedAdmin.email}</strong>
              </div>

              <div className="th-detail-item">
                <span>Role</span>
                <strong>
                  {selectedAdmin.role === "super_admin"
                    ? "Super Admin"
                    : "Admin"}
                </strong>
              </div>

              <div className="th-detail-item">
                <span>Status</span>
                <strong>
                  {selectedAdmin.isActive
                    ? "Active"
                    : "Inactive"}
                </strong>
              </div>
            </div>

            <div className="th-modal-footer">
              <button
                type="button"
                className="th-btn-cancel"
                onClick={() => setSelectedAdmin(null)}
              >
                Close
              </button>

              {canManage && (
                <>
                  {/* Edit administrator */}
                  <button
                    type="button"
                    className="th-btn-create"
                    onClick={() => {
                      setEditTarget(selectedAdmin);
                      setSelectedAdmin(null);
                    }}
                  >
                    <Pencil size={17} />
                    Edit
                  </button>

                  {/* Delete administrator */}
                  {selectedAdmin.uid !== currentUid && (
                    <button
                      type="button"
                      className="th-btn-delete"
                      onClick={() => {
                        setDeleteTarget(selectedAdmin);
                        setSelectedAdmin(null);
                      }}
                    >
                      <Trash2 size={17} />
                      Delete
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Administrator Modal - Super Admin Only */}
      {canManage && showAddModal && (
        <AddAdministratorModal
          onClose={() => setShowAddModal(false)}
          onCreated={() => {
            setShowAddModal(false);
            void loadAdministrators();
          }}
        />
      )}

      {/* Edit Administrator Modal - Super Admin Only */}
      {canManage && editTarget && (
        <EditAdministratorModal
          administrator={editTarget}
          currentUid={currentUid}
          onClose={() => setEditTarget(null)}
          onSaved={() => {
            setEditTarget(null);
            void loadAdministrators();
          }}
        />
      )}

      {/* Delete Administrator Modal - Super Admin Only */}
      {canManage && deleteTarget && (
        <DeleteAdministratorModal
          administrator={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => {
            setDeleteTarget(null);
            void loadAdministrators();
          }}
        />
      )}
    </>
  );
}
