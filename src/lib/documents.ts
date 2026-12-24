export const MAX_FILE_BYTES = 15 * 1024 * 1024;

/** Allowed uploads, by file ending. Must match the bucket settings in the database migration. */
export const FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  zip: "application/zip",
};

export const ACCEPT = Object.keys(FILE_TYPES).map((ext) => `.${ext}`).join(",");

export function checkFile(name: string, size: number): { mime?: string; error?: string } {
  const mime = FILE_TYPES[name.split(".").pop()?.toLowerCase() || ""];
  if (!mime || !name.includes(".")) return { error: "Use a PDF, image, Word, Excel, CSV or ZIP file." };
  if (!(size > 0)) return { error: "This file is empty." };
  if (size > MAX_FILE_BYTES) return { error: "Files can be up to 15 MB." };
  return { mime };
}

export function fileSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
