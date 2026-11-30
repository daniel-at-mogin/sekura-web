import { expect, test } from "vitest";
import type { JSONContent } from "@tiptap/core";

import {
  collectImageSrcs,
  safeFileName,
  storagePathFromPublicUrl,
  validateImageFile,
} from "./news-content";

const base = "http://127.0.0.1:54321/storage/v1/object/public/news/";

const doc: JSONContent = {
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: "hi" }] },
    { type: "image", attrs: { src: base + "content/abc/1-a.png" } },
    {
      type: "blockquote",
      content: [{ type: "image", attrs: { src: "data:image/png;base64,AAA" } }],
    },
  ],
};

test("collectImageSrcs finds nested images", () => {
  expect(collectImageSrcs(doc)).toEqual([
    base + "content/abc/1-a.png",
    "data:image/png;base64,AAA",
  ]);
});

test("collectImageSrcs handles empty", () => {
  expect(collectImageSrcs(undefined)).toEqual([]);
});

test("storagePathFromPublicUrl strips base", () => {
  expect(storagePathFromPublicUrl(base + "content/abc/1-a%20b.png")).toBe(
    "content/abc/1-a b.png",
  );
});

test("storagePathFromPublicUrl ignores base64 and external", () => {
  expect(storagePathFromPublicUrl("data:image/png;base64,AAA")).toBeNull();
  expect(storagePathFromPublicUrl("https://example.com/x.png")).toBeNull();
});

// Review C2: the origin in saved URLs may not match today's VITE_SUPABASE_URL
// (trailing slash, localhost vs 127.0.0.1, a custom domain added later).
test("storagePathFromPublicUrl ignores the origin", () => {
  const path = "content/abc/1-a.png";
  expect(
    storagePathFromPublicUrl(`http://localhost:54321/storage/v1/object/public/news/${path}`),
  ).toBe(path);
  expect(
    storagePathFromPublicUrl(`https://x.supabase.co//storage/v1/object/public/news/${path}`),
  ).toBe(path);
  expect(
    storagePathFromPublicUrl(`https://cdn.example.com/storage/v1/object/public/news/${path}?v=2`),
  ).toBe(path);
});

test("storagePathFromPublicUrl ignores other buckets", () => {
  expect(
    storagePathFromPublicUrl("http://127.0.0.1:54321/storage/v1/object/public/other/content/abc/1.png"),
  ).toBeNull();
});

test("validateImageFile rejects pdf", () => {
  expect(
    validateImageFile(new File(["x"], "a.pdf", { type: "application/pdf" })),
  ).toBe("Only JPEG, PNG, WebP, and GIF files are allowed.");
});

test("validateImageFile rejects > 5 MB", () => {
  expect(
    validateImageFile(
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], "a.png", {
        type: "image/png",
      }),
    ),
  ).toBe("Image must be 5 MB or smaller.");
});

test("validateImageFile accepts webp", () => {
  expect(
    validateImageFile(new File(["x"], "a.webp", { type: "image/webp" })),
  ).toBeNull();
});

test("safeFileName", () => {
  expect(safeFileName("My Photo (1).JPG")).toBe("my-photo-1-.jpg");
});
