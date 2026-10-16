
"use client";

import { useMemo, useState } from "react";
import {
  Users,
  Award,
  Clapperboard,
  Gamepad2,
  Recycle,
  Search,
  SlidersHorizontal,
  ArrowUpRight,
} from "lucide-react";

// Firestore data received from the Management server page.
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

type Status = "active" | "inactive" | "unknown";

// Management sections.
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

// Table columns for each section.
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
  ],

  educationModules: [
    { label: "Record", key: "id" },
    { label: "Name", key: "videoName" },
    { label: "URL", key: "youtubeUrl" },
    { label: "Status", key: "status" },
  ],

  levels: [
    { label: "Record", key: "id" },
    { label: "Name", key: "levelName" },
    { label: "Game", key: "gameType" },
    { label: "Level", key: "levelNumber" },
    { label: "Duration", key: "duration" },
    { label: "Target", key: "target" },
    { label: "Status", key: "status" },
  ],

  wasteCategories: [
    { label: "Record", key: "id" },
    { label: "Name", key: "categoryName" },
    { label: "Status", key: "status" },
  ],
};

// Convert Firestore values to readable text.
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

// Read the first available field.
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

// Determine the status of a Firestore record.
function statusOf(row: Record<string, unknown>): Status {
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

// Display appropriate Firestore fields.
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
      return field(
        row,
        "gameType",
        "gameName",
        "game"
      );

    default:
      return field(row, key);
  }
}

export default function ManagementClient({
  datasets,
}: {
  datasets: Dataset[];
}) {
  const [tab, setTab] = useState<SectionId>("users");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [game, setGame] = useState("all");

  const section = sections.find(
    (item) => item.id === tab
  )!;

  const dataset = datasets.find(
    (item) => item.name === tab
  );

  const rows = dataset?.rows ?? [];
  const columns = columnMap[tab];

  // Filter Firestore records.
  const filtered = useMemo(() => {
    return rows.filter((row) => {
      // Search.
      const matchesSearch = Object.values(row)
        .map(text)
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      // Users do not have a status filter.
      const matchesStatus =
        tab === "users" ||
        status === "all" ||
        statusOf(row) === status;

      // Game level filtering.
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

  // Switch between management sections.
  function switchTab(next: SectionId) {
    setTab(next);
    setSearch("");
    setStatus("all");
    setGame("all");
  }

  return (
    <>
      {/* Page heading */}
      <div className="th-kicker">
        YOUR COMMUNITY, WELL MANAGED
      </div>

      <h1 className="th-title">Management.</h1>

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
      </div>

      {/* Game level tabs */}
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

      {/* Firestore records */}
      <div className="th-card th-table-card">
        {/* Search and filters */}
        <div className="th-table-tools">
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

          {/* Status filter is hidden for Users */}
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

        {/* Data table */}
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
                      {column.key === "id" ? (
                        <span className="th-record">
                          <span className="th-record-icon">
                            <ArrowUpRight size={13} />
                          </span>

                          <strong>
                            {cell(row, "id")}
                          </strong>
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
    </>
  );
}
