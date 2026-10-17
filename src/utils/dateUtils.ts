
export const DAY_MS = 86_400_000;

export function toDate(value: unknown): Date | null {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    const date = value.toDate() as Date;
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

export function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function timeLabel(date: Date): string {
  return date.toLocaleString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function getGameName(value: unknown): string {
  const text = String(value ?? "").toLowerCase();

  if (text.includes("sort")) return "Waste Sorting";
  if (text.includes("match")) return "Waste Match";

  return "Other";
}
