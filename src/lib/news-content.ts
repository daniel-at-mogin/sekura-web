// Pure helpers for news content and editor images.
// No Supabase import here, so everything in this file can be unit tested.
import type { JSONContent } from "@tiptap/core";

import { ACCEPTED_IMAGE_TYPES, MAX_FILE_SIZE } from "@/schemas/news";

/** Returns an error message for an invalid image, or null when it's fine. */
export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return "Only JPEG, PNG, WebP, and GIF files are allowed.";
  }

  if (file.size > MAX_FILE_SIZE) {
    return "Image must be 5 MB or smaller.";
  }

  return null;
}

/** Every `src` of an image node in the document, depth-first. */
export function collectImageSrcs(
  doc: JSONContent | null | undefined,
): string[] {
  if (!doc) return [];

  const own =
    doc.type === "image" && typeof doc.attrs?.src === "string"
      ? [doc.attrs.src]
      : [];

  return [...own, ...(doc.content ?? []).flatMap(collectImageSrcs)];
}

/**
 * Turns a public storage URL back into its path inside the bucket.
 * Only the "/storage/v1/object/public/<bucket>/" part is matched, so the
 * origin (localhost vs 127.0.0.1, trailing slash, custom domain) doesn't matter.
 * Returns null for base64 images, other buckets and URLs from anywhere else.
 */
export function storagePathFromPublicUrl(
  url: string,
  bucket = "news",
): string | null {
  if (url.startsWith("data:")) return null;

  const marker = `/storage/v1/object/public/${bucket}/`;
  const at = url.indexOf(marker);
  if (at === -1) return null;

  const path = url.slice(at + marker.length).split(/[?#]/)[0];
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

/** A storage-safe file name: lower case, only a-z 0-9 . - and at most 80 chars. */
export function safeFileName(name: string): string {
  const cleaned = name.toLowerCase().replace(/[^a-z0-9.-]+/g, "-");
  const dot = cleaned.lastIndexOf(".");
  const ext = dot > 0 ? cleaned.slice(dot) : "";
  const stem = dot > 0 ? cleaned.slice(0, dot) : cleaned;

  return stem.slice(0, 80 - ext.length) + ext;
}
