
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

import AddRecordModal from "@/components/admin/addRecordModal";
import DeleteRecordModal from "@/components/admin/deleteRecordModal";

export type Dataset = {
  name: string;
  rows: Record<string, unknown>[];
  error?: boolean;
};

type SectionId =
  | "users"
  | "badges"
  | "educationModules"
  | "levels"
  | "wasteCategories";

type EditableSection = Exclude<SectionId, "users">;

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
    subtitle: "Manage the YouTube videos that help your players learn.",
    icon: Clapperboard,
  },
  {
    id: "levels",
    label: "Game levels",
    subtitle:
      "Build learning challenges for Waste Sorting, Clean Up, and Waste Match.",
    icon: Gamepad2,
  },
  {
    id: "wasteCategories",
    label: "Waste categories",
    subtitle: "Keep your waste classification clear and consistent.",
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
    { label: "Target", key: "target" },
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
    { label: "Target", key: "target" },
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
  const explicit = String(row.status ?? "")
    .trim()
    .toLowerCase();

  if (explicit === "active" || explicit === "published") {
    return "active";
  }

  if (explicit === "inactive" || explicit === "draft") {
    return "inactive";
  }

  if (typeof row.isActive === "boolean") {
    return row.isActive ? "active" : "inactive";
  }

  if (typeof row.isPublished === "boolean") {
    return row.isPublished ? "active" : "inactive";
  }

  return "unknown";
}

function cell(
  row: Record<string, unknown>,
  key: string
): string {
  switch (key) {
    case "id":
      return text(row.id);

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

    case "target":
      return field(
        row,
        "target",
        "targetScore",
        "requiredScore",
        "targetCount"
      );

    case "levelName":
      return field(
        row,
        "levelName",
        "name",
        "difficultyName"
      );

    case "levelNumber":
      return field(
        row,
        "levelNumber",
        "difficulty",
        "level"
      );

    case "duration":
      return field(
        row,
        "duration",
        "durationSeconds",
        "timeLimit"
      );

    case "gameType":
      return field(row, "gameType", "gameName", "game");

    default:
      return field(row, key);
  }
}

function getRecordName(
  row: Record<string, unknown>,
  section: EditableSection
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

  const [deleteTarget, setDeleteTarget] =
    useState<DeleteTarget | null>(null);

  const [successMessage, setSuccessMessage] = useState("");

  const section = sections.find(
    (item) => item.id === tab
  )!;

  const dataset = datasets.find(
    (item) => item.name === tab
  );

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
        cell(row, "gameType")
          .toLowerCase()
          .includes(game);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesGame
      );
    });
  }, [rows, search, status, game, tab]);

  function switchTab(next: SectionId) {
    setTab(next);
    setSearch("");
    setStatus("all");
    setGame("all");
    setSuccessMessage("");
    setShowAddModal(false);
    setDeleteTarget(null);
  }

  function handleCreated() {
    setShowAddModal(false);
    setSearch("");
    setStatus("all");
    setGame("all");

    setSuccessMessage(
      "New record created successfully."
    );

    router.refresh();
  }

  function openDeleteModal(
    row: Record<string, unknown>,
    section: EditableSection
  ) {
    const documentId = row.id;

    if (
      typeof documentId !== "string" ||
      !documentId.trim()
    ) {
      alert("Cannot delete this record: missing document ID.");
      return;
    }

    setSuccessMessage("");

    setDeleteTarget({
      collection: section,
      documentId,
      recordName: getRecordName(row, section),
    });
  }

  function handleDeleted() {
    setDeleteTarget(null);
    setSearch("");
    setStatus("all");
    setGame("all");

    setSuccessMessage(
      "Record deleted successfully."
    );

    router.refresh();
  }

  return (
    <>
      {/* Page heading */}
      <div className="th-kicker">
        YOUR COMMUNITY, WELL MANAGED
      </div>

      <h1 className="th-title">
        Management.
      </h1>

      <p className="th-subtitle">
        One place for your players, learning content,
        and game experiences.
      </p>

      {/* Management tabs */}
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

      {/* Section heading */}
      <div className="th-section-heading">
        <div>
          <h2>{section.label}</h2>
          <p>{section.subtitle}</p>
        </div>

        {/* Add New - hidden for Users */}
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

      {/* Success message */}
      {successMessage && (
        <div
          className="th-success-message"
          role="status"
        >
          {successMessage}
        </div>
      )}

      {/* Game level filters */}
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

      {/* Management table */}
      <div className="th-card th-table-card">
        <div className="th-table-tools">
          {/* Search */}
          <label className="th-search-wrap">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search records..."
              aria-label="Search records"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </label>

          {/* Status filter - hidden for Users */}
          {tab !== "users" && (
            <label className="th-select-wrap">
              <SlidersHorizontal size={17} />

              <select
                aria-label="Filter by status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value)
                }
              >
                <option value="all">
                  All statuses
                </option>

                <option value="active">
                  Active
                </option>

                <option value="inactive">
                  Inactive
                </option>

                <option value="unknown">
                  Not specified
                </option>
              </select>
            </label>
          )}
        </div>

        <div className="th-table-scroll">
          <table className="th-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filtered.map((row, index) => (
                <tr key={text(row.id ?? index)}>
                  {columns.map((column) => (
                    <td key={column.key}>
                      {/* Delete action */}
                      {column.key === "actions" &&
                      tab !== "users" ? (
                        <button
                          type="button"
                          className="th-delete-action"
                          title="Delete record"
                          aria-label={`Delete ${getRecordName(
                            row,
                            tab
                          )}`}
                          onClick={() =>
                            openDeleteModal(row, tab)
                          }
                        >
                          <Trash2 size={15} />
                        </button>
                      ) : column.key === "id" ? (
                        /* Record ID */
                        <span className="th-record">
                          <span className="th-record-icon">
                            <ArrowUpRight size={13} />
                          </span>

                          <strong>
                            {cell(row, "id")}
                          </strong>
                        </span>
                      ) : column.key === "status" ? (
                        /* Status */
                        <span
                          className={`th-status ${statusOf(
                            row
                          )}`}
                        >
                          {statusOf(row) === "unknown"
                            ? "Not specified"
                            : statusOf(row)}
                        </span>
                      ) : (
                        /* Other fields */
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

              {/* Empty state */}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="th-empty"
                  >
                    {dataset?.error
                      ? "Unable to load records. Check the server logs and collection name."
                      : "No matching records found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table footer */}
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

      {/* Add Record Modal */}
      {showAddModal && tab !== "users" && (
        <AddRecordModal
          section={tab}
          onClose={() => setShowAddModal(false)}
          onCreated={handleCreated}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteRecordModal
          collection={deleteTarget.collection}
          documentId={deleteTarget.documentId}
          recordName={deleteTarget.recordName}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeleted}
        />
      )}
    </>
  );
}
