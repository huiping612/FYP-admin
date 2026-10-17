"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Users,
  Award,
  Clapperboard,
  Gamepad2,
  Recycle,
  Search,
  SlidersHorizontal,
  ArrowUpRight,
  Plus,
  Trash2,
} from "lucide-react";

import AddRecordModal from "./addRecordModal";
import EditRecordModal from "./editRecordModal";
import ViewRecordModal from "./viewRecordModal";
import DeleteRecordModal from "./deleteRecordModal";

import { type EditableSection } from "./recordFields";

export type Dataset = {
  name: string;
  rows: Record<string, unknown>[];
  error?: boolean;
};

type SectionId = EditableSection | "users";

type RecordTarget = {
  section: SectionId;
  record: Record<string, unknown>;
};

type DeleteTarget = {
  collection: EditableSection;
  documentId: string;
  recordName: string;
};

const sections = [
  {
    id: "users",
    label: "Users",
    subtitle: "Your player community, all in one place.",
    icon: Users,
  },
  {
    id: "badges",
    label: "Badges",
    subtitle: "Create meaningful milestones for every player.",
    icon: Award,
  },
  {
    id: "educationModules",
    label: "Education content",
    subtitle: "Manage learning videos for your players.",
    icon: Clapperboard,
  },
  {
    id: "levels",
    label: "Game levels",
    subtitle: "Manage Waste Sorting, Clean Up and Waste Match.",
    icon: Gamepad2,
  },
  {
    id: "wasteCategories",
    label: "Waste categories",
    subtitle: "Manage recycling information and educational tips.",
    icon: Recycle,
  },
] as const;

const columnMap: Record<
  SectionId,
  { label: string; key: string }[]
> = {
  users: [
    { label: "Record", key: "id" },
    { label: "Name", key: "username" },
    { label: "Email", key: "email" },
  ],
  badges: [
    { label: "Record", key: "id" },
    { label: "Name", key: "badgeName" },
    { label: "Required Score", key: "requiredScore" },
    { label: "Status", key: "status" },
    { label: "Actions", key: "actions" },
  ],
  educationModules: [
    { label: "Record", key: "id" },
    { label: "Name", key: "videoName" },
    { label: "URL", key: "youtubeUrl" },
    { label: "Status", key: "status" },
    { label: "Actions", key: "actions" },
  ],
  levels: [
    { label: "Record", key: "id" },
    { label: "Name", key: "levelName" },
    { label: "Game", key: "gameType" },
    { label: "Level", key: "levelNumber" },
    { label: "Duration", key: "duration" },
    { label: "Required Score", key: "requiredScore" },
    { label: "Status", key: "status" },
    { label: "Actions", key: "actions" },
  ],
  wasteCategories: [
    { label: "Record", key: "id" },
    { label: "Name", key: "categoryName" },
    { label: "Status", key: "status" },
    { label: "Actions", key: "actions" },
  ],
};

function text(value: unknown): string {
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

function field(
  row: Record<string, unknown>,
  ...keys: string[]
): string {
  for (const key of keys) {
    if (
      row[key] !== undefined &&
      row[key] !== null &&
      row[key] !== ""
    ) {
      return text(row[key]);
    }
  }

  return "—";
}

function statusOf(
  row: Record<string, unknown>
): "active" | "inactive" | "unknown" {
  const explicit = String(row.status ?? "").toLowerCase();

  if (explicit === "active" || explicit === "published") {
    return "active";
  }

  if (explicit === "inactive" || explicit === "draft") {
    return "inactive";
  }

  if (typeof row.isActive === "boolean") {
    return row.isActive ? "active" : "inactive";
  }

  return "unknown";
}

function cell(
  row: Record<string, unknown>,
  key: string
): string {
  switch (key) {
    case "username":
      return field(
        row,
        "username",
        "userName",
        "displayName",
        "name"
      );

    case "badgeName":
      return field(row, "badgeName", "name", "title");

    case "requiredScore":
      return field(
        row,
        "requiredScore",
        "target",
        "targetScore"
      );

    case "levelName":
      return field(row, "levelName", "name");

    case "gameType":
      return field(row, "gameType", "gameName");

    case "levelNumber":
      return field(row, "levelNumber", "difficulty");

    case "duration":
      return field(row, "duration", "durationSeconds");

    default:
      return field(row, key);
  }
}

function recordName(
  section: EditableSection,
  row: Record<string, unknown>
): string {
  switch (section) {
    case "badges":
      return cell(row, "badgeName");
    case "educationModules":
      return cell(row, "videoName");
    case "levels":
      return cell(row, "levelName");
    case "wasteCategories":
      return cell(row, "categoryName");
  }
}

export default function ManagementClient({
  datasets,
}: {
  datasets: Dataset[];
}) {
  const router = useRouter();

  const [tab, setTab] = useState<SectionId>("users");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [game, setGame] = useState("all");

  const [showAddModal, setShowAddModal] = useState(false);
  const [viewTarget, setViewTarget] = useState<RecordTarget | null>(
    null
  );
  const [editTarget, setEditTarget] = useState<RecordTarget | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] =
    useState<DeleteTarget | null>(null);

  const [successMessage, setSuccessMessage] = useState("");

  const section = sections.find((item) => item.id === tab)!;
  const dataset = datasets.find((item) => item.name === tab);

  const rows = dataset?.rows ?? [];
  const columns = columnMap[tab];

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      const matchesSearch = Object.values(row)
        .map(text)
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesStatus =
        tab === "users" ||
        status === "all" ||
        statusOf(row) === status;

      const matchesGame =
        tab !== "levels" ||
        game === "all" ||
        cell(row, "gameType").toLowerCase().includes(game);

      return matchesSearch && matchesStatus && matchesGame;
    });
  }, [rows, search, status, game, tab]);

  function switchTab(next: SectionId) {
    setTab(next);
    setSearch("");
    setStatus("all");
    setGame("all");
    setSuccessMessage("");
    setShowAddModal(false);
    setViewTarget(null);
    setEditTarget(null);
    setDeleteTarget(null);
  }

  function handleChanged(message: string) {
    setShowAddModal(false);
    setViewTarget(null);
    setEditTarget(null);
    setDeleteTarget(null);
    setSuccessMessage(message);
    router.refresh();
  }

  function openView(row: Record<string, unknown>) {
    setSuccessMessage("");
    setViewTarget({ section: tab, record: row });
  }

  function openEdit(
    section: EditableSection,
    row: Record<string, unknown>
  ) {
    setViewTarget(null);
    setEditTarget({ section, record: row });
  }

  function openDelete(
    section: EditableSection,
    row: Record<string, unknown>
  ) {
    const id = String(row.id ?? "");

    if (!id) return;

    setViewTarget(null);
    setEditTarget(null);
    setDeleteTarget({
      collection: section,
      documentId: id,
      recordName: recordName(section, row),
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
        {sections.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "active" : ""}
            onClick={() => switchTab(id)}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </div>

      <div className="th-section-heading">
        <div>
          <h2>{section.label}</h2>
          <p>{section.subtitle}</p>
        </div>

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

      {successMessage && (
        <div className="th-success-message" role="status">
          {successMessage}
        </div>
      )}

      {tab === "levels" && (
        <div className="th-level-filters">
          {[
            ["all", "All games"],
            ["sort", "Waste Sorting"],
            ["clean", "Clean Up"],
            ["match", "Waste Match"],
          ].map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={game === value ? "active" : ""}
              onClick={() => setGame(value)}
            >
              {label}
            </button>
          ))}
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
                  key={text(row.id ?? index)}
                  className="th-clickable-row"
                  tabIndex={0}
                  aria-label={`View record ${text(row.id)}`}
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
                          aria-label={`Delete ${recordName(tab, row)}`}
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
                          <strong>{cell(row, "id")}</strong>
                        </span>
                      ) : column.key === "status" ? (
                        <span
                          className={`th-status ${statusOf(row)}`}
                        >
                          {statusOf(row) === "unknown"
                            ? "Not specified"
                            : statusOf(row)}
                        </span>
                      ) : (
                        <span
                          className="th-cell-value"
                          title={cell(row, column.key)}
                        >
                          {cell(row, column.key)}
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
              openEdit(
                viewTarget.section,
                viewTarget.record
              );
            }
          }}
          onDelete={() => {
            if (viewTarget.section !== "users") {
              openDelete(
                viewTarget.section,
                viewTarget.record
              );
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