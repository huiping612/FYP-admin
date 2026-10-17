import {
  BADGE_IMAGE_TYPES,
  MAX_BADGE_IMAGE_BYTES,
} from "@/config/managementConfig";

export function validateBadgeImage(file: File) {
  if (!BADGE_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Only PNG and JPG images are supported.");
  }

  if (file.size === 0 || file.size > MAX_BADGE_IMAGE_BYTES) {
    throw new Error("Badge image must be 700 KB or smaller.");
  }
}

export function readFileAsBase64(
  file: File
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.split(",")[1] ?? "");
    };

    reader.onerror = () =>
      reject(reader.error ?? new Error("File read failed."));

    reader.readAsDataURL(file);
  });
}
