"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Users,
  Award,
  Clapperboard,
  ClipboardList,
  Gamepad2,
  Recycle,
  Search,
  SlidersHorizontal,
  ArrowUpRight,
  Plus,
  Trash2,
} from "lucide-react";

import type {
  EditableSection,
  ManagementSection,
} from "@/config/collections";

import {
  SECTION_INFO,
  COLUMN_MAP,
} from "@/config/managementConfig";

import {
  displayValue,
  getCellValue,
  getRecordName,
  getStatus,
} from "@/utils/recordUtils";

import AddRecordModal from "./addRecordModal";
import EditRecordModal from "./editRecordModal";
import ViewRecordModal from "./viewRecordModal";
import DeleteRecordModal from "./deleteRecordModal";

export type Dataset = {
  name: string;
  rows: Record<string, unknown>[];
  error?: boolean;
};

type RecordTarget = {
  section: ManagementSection;
  record: Record<string, unknown>;
};

type DeleteTarget = {
  collection: EditableSection;
  documentId: string;
  recordName: string;
};

const sections = [
  { id: "users", icon: Users },
  { id: "badges", icon: Award },
  { id: "educationModules", icon: Clapperboard },
  { id: "quizQuestions", icon: ClipboardList },
  { id: "levels", icon: Gamepad2 },
  { id: "wasteCategories", icon: Recycle },
] as const;


export default function ManagementClient({
  datasets,
}: {
  datasets: Dataset[];
}) {
  const router = useRouter();

  const [tab, setTab] = useState<ManagementSection>("users");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const [showAddModal, setShowAddModal] = useState(false);
  const [viewTarget, setViewTarget] = useState<RecordTarget | null>(null);
  const [editTarget, setEditTarget] = useState<RecordTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const [successMessage, setSuccessMessage] = useState("");

  const dataset = datasets.find((item) => item.name === tab);
  const rows = dataset?.rows ?? [];
  const columns = COLUMN_MAP[tab];

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      const matchesSearch = Object.values(row)
        .map(displayValue)
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesStatus =
        tab === "users" ||
        status === "all" ||
        getStatus(row) === status;

      return matchesSearch && matchesStatus;
    });
  }, [rows, search, status, tab]);

  function closeModals() {
    setShowAddModal(false);
    setViewTarget(null);
    setEditTarget(null);
    setDeleteTarget(null);
  }

  function switchTab(next: ManagementSection) {
    setTab(next);
    setSearch("");
    setStatus("all");
    setSuccessMessage("");
    closeModals();
  }

  function handleChanged(message: string) {
    closeModals();
    setSuccessMessage(message);
    router.refresh();
  }

  function openView(record: Record<string, unknown>) {
    setSuccessMessage("");
    setViewTarget({ section: tab, record });
  }

  function openEdit(
    section: EditableSection,
    record: Record<string, unknown>
  ) {
    setViewTarget(null);
    setEditTarget({ section, record });
  }

  function openDelete(
    section: EditableSection,
    record: Record<string, unknown>
  ) {
    const documentId = String(record.id ?? "");
    if (!documentId) return;

    setViewTarget(null);
    setEditTarget(null);
    setDeleteTarget({
      collection: section,
      documentId,
      recordName: getRecordName(section, record),
    });
  }

  return (
    <>
      <div className="th-kicker">
        YOUR COMMUNITY, WELL MANAGED
      </div>

      <h1 className="th-title">Management.</h1>

      <p className="th-subtitle">
        One place for your players, learning content and game
        experiences.
      </p>

      <div
        className="th-tabs"
        role="tablist"
        aria-label="Management sections"
      >
        {sections.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "active" : ""}
            onClick={() => switchTab(id)}
          >
            <Icon size={17} />
            {SECTION_INFO[id].label}
          </button>
        ))}
      </div>

      {successMessage && (
        <div className="th-success-message" role="status">
          {successMessage}
        </div>
      )}

      <div className="th-card th-table-card">
        <div className="th-table-tools">
          <label className="th-search-wrap">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search records..."
              aria-label="Search records"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>

          {tab !== "users" && (
            <label className="th-select-wrap">
              <SlidersHorizontal size={17} />
              <select
                aria-label="Filter by status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="unknown">Not specified</option>
              </select>
            </label>
          )}

          {tab !== "users" && (
            <button
              type="button"
              className="th-add-button"
              onClick={() => {
                setSuccessMessage("");
                setShowAddModal(true);
              }}
            >
              <Plus size={17} />
              Add New
            </button>
          )}
        </div>

        <div className="th-table-scroll">
          <table className="th-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filtered.map((row, index) => (
                <tr
                  key={String(row.id ?? index)}
                  className="th-clickable-row"
                  tabIndex={0}
                  aria-label={`View record ${displayValue(row.id)}`}
                  onClick={() => openView(row)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" ||
                      event.key === " "
                    ) {
                      event.preventDefault();
                      openView(row);
                    }
                  }}
                >
                  {columns.map((column) => (
                    <td key={column.key}>
                      {column.key === "actions" &&
                      tab !== "users" ? (
                        <button
                          type="button"
                          className="th-delete-action"
                          title="Delete record"
                          aria-label={`Delete ${getRecordName(tab, row)}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            openDelete(tab, row);
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      ) : column.key === "id" ? (
                        <span className="th-record">
                          <span className="th-record-icon">
                            <ArrowUpRight size={13} />
                          </span>
                          <strong>{getCellValue(row, "id")}</strong>
                        </span>
                      ) : column.key === "status" ? (
                        <span
                          className={`th-status ${getStatus(row)}`}
                        >
                          {getStatus(row) === "unknown"
                            ? "Not specified"
                            : getStatus(row)}
                        </span>
                      ) : (
                        <span
                          className="th-cell-value"
                          title={getCellValue(row, column.key)}
                        >
                          {getCellValue(row, column.key)}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="th-empty"
                  >
                    {dataset?.error
                      ? "Unable to load records."
                      : "No matching records found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="th-table-footer">
          <span>
            {filtered.length} of {rows.length} loaded records
            {rows.length >= 300
              ? " (first 300 documents)"
              : ""}
          </span>
          <span>
            {dataset?.error
              ? "Load failed"
              : "Live Firestore records"}
          </span>
        </div>
      </div>

      {showAddModal && tab !== "users" && (
        <AddRecordModal
          section={tab}
          onClose={() => setShowAddModal(false)}
          onCreated={() =>
            handleChanged("Record created successfully.")
          }
        />
      )}

      {viewTarget && (
        <ViewRecordModal
          section={viewTarget.section}
          record={viewTarget.record}
          onClose={() => setViewTarget(null)}
          onEdit={() => {
            if (viewTarget.section !== "users") {
              openEdit(viewTarget.section, viewTarget.record);
            }
          }}
          onDelete={() => {
            if (viewTarget.section !== "users") {
              openDelete(viewTarget.section, viewTarget.record);
            }
          }}
        />
      )}

      {editTarget && editTarget.section !== "users" && (
        <EditRecordModal
          section={editTarget.section}
          record={editTarget.record}
          onClose={() => setEditTarget(null)}
          onSaved={() =>
            handleChanged("Record updated successfully.")
          }
        />
      )}

      {deleteTarget && (
        <DeleteRecordModal
          collection={deleteTarget.collection}
          documentId={deleteTarget.documentId}
          recordName={deleteTarget.recordName}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() =>
            handleChanged("Record deleted successfully.")
          }
        />
      )}
    </>
  );
}
