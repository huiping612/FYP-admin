import type { EditableSection } from "@/config/collections";

const API_URL = "/api/admin/management";

export type ManagementPayload = {
  collection: EditableSection;
  documentId?: string;
  data?: Record<string, unknown>;
  imageBase64?: string;
  imageContentType?: string;
};

type ManagementResponse = {
  success?: boolean;
  id?: string;
  message?: string;
  error?: string;
};

async function sendRequest(
  method: "POST" | "PATCH" | "DELETE",
  payload: ManagementPayload
): Promise<ManagementResponse> {
  const response = await fetch(API_URL, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
    body: JSON.stringify(payload),
  });

  const responseText = await response.text();

  let result: ManagementResponse | null = null;

  if (responseText.trim()) {
    try {
      result = JSON.parse(responseText);
    } catch {
      result = null;
    }
  }

  if (!response.ok) {
    if (response.status === 405) {
      throw new Error(
        `${method} is not supported by the management API.`
      );
    }

    throw new Error(
      result?.error ||
        `Request failed (${response.status}). Please try again.`
    );
  }

  if (!result || result.success !== true) {
    throw new Error(
      "Unable to confirm the operation. Refresh the records before trying again."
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