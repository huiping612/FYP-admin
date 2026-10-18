import "server-only";

import { createHash, randomBytes } from "node:crypto";

export const INVITATION_EXPIRY_HOURS = 48;

export function createInvitationToken() {
  return randomBytes(32).toString("hex");
}

export function hashInvitationToken(token: string) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export function normalizeAdminEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isValidInvitationToken(token: unknown): token is string {
  return (
    typeof token === "string" &&
    /^[a-f0-9]{64}$/.test(token)
  );
}
