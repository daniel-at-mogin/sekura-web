// Supabase Storage calls for images inside the news rich text editor.
// Images live in the public "news" bucket under content/<content_folder>/,
// one folder per article (news.content_folder).
import type { JSONContent } from "@tiptap/core";

import {
  collectImageSrcs,
  safeFileName,
  storagePathFromPublicUrl,
  validateImageFile,
} from "./news-content";
import { supabase } from "./utils";

const BUCKET = "news";

const contentDir = (folder: string) => `content/${folder}`;

/**
 * Uploads one editor image and returns its public URL.
 * Throws an Error with a user-facing message if the file is invalid or the upload fails.
 */
export async function uploadContentImage(
  file: File,
  folder: string,
): Promise<string> {
  const invalid = validateImageFile(file);
  if (invalid) throw new Error(invalid);

  // The random part keeps names unique when several images with the same name
  // (e.g. pasted screenshots are all "image.png") are uploaded at once.
  const unique = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const path = `${contentDir(folder)}/${unique}-${safeFileName(file.name)}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: false, contentType: file.type });

  if (error) throw new Error(`Failed to upload image: ${error.message}`);

  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Full paths of every file in an article's content folder. */
async function listContentFolder(folder: string): Promise<string[]> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .list(contentDir(folder), { limit: 1000 });

  if (error) {
    console.error("Failed to list editor images:", error.message);
    return [];
  }

  return data.map((file) => `${contentDir(folder)}/${file.name}`);
}

async function removePaths(paths: string[]): Promise<void> {
  if (!paths.length) return;

  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) console.error("Failed to remove editor images:", error.message);
}

/**
 * Deletes images in the article's folder that the content no longer uses.
 * Never throws: a failed cleanup must not block saving the article.
 */
export async function removeUnusedContentImages(
  folder: string,
  doc: JSONContent,
): Promise<void> {
  const srcs = collectImageSrcs(doc);
  const used = new Set(srcs.map((src) => storagePathFromPublicUrl(src, BUCKET)));
  const files = await listContentFolder(folder);
  const unused = files.filter((path) => !used.has(path));

  // Safety stop: the content clearly points into this folder, yet none of its
  // files would be kept. That means URL matching went wrong, so delete nothing.
  const pointsIntoFolder = srcs.some((src) => src.includes(`${contentDir(folder)}/`));
  if (pointsIntoFolder && files.length > 0 && unused.length === files.length) {
    console.warn("Skipped editor image cleanup: no stored image matched the content.");
    return;
  }

  await removePaths(unused);
}

/** Deletes every image in the article's folder. Never throws. */
export async function removeContentFolder(folder: string): Promise<void> {
  await removePaths(await listContentFolder(folder));
}
