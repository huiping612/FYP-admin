import type { EditableSection } from "@/config/collections";

const API_URL = "/api/admin/management";

export type ManagementPayload = {
  collection: EditableSection;
  documentId?: string;
  data?: Record<string, unknown>;
  imageBase64?: string;
  imageContentType?: string;
};

async function sendRequest(
  method: "POST" | "PATCH" | "DELETE",
  payload: ManagementPayload
) {
  const response = await fetch(API_URL, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error || "Unable to process management request."
    );
  }

  return result;
}

export const managementApi = {
  create: (payload: ManagementPayload) =>
    sendRequest("POST", payload),

  update: (payload: ManagementPayload) =>
    sendRequest("PATCH", payload),

  delete: (
    collection: EditableSection,
    documentId: string
  ) =>
    sendRequest("DELETE", {
      collection,
      documentId,
    }),
};
