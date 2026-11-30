import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Placeholder from "@tiptap/extension-placeholder";

import { cn } from "@/lib/utils";
import { Toolbar } from "./toolbar";

type TiptapInputProps = {
  content?: JSONContent;
  initialContent?: JSONContent;
  onChange?: (content: JSONContent) => void;
  onBlur?: () => void;
  placeholder?: string;
  editable?: boolean;
  className?: string;
  invalid?: boolean;
  /**
   * Uploads an image and resolves to its URL (throw an Error to show a message).
   * Without it, the image button is hidden and pasted/dropped files are ignored.
   */
  onUploadImage?: (file: File) => Promise<string>;
  /** Called with true while any image upload is running. */
  onUploadingChange?: (uploading: boolean) => void;
};

/** Removes base64 <img> tags from pasted HTML so they never end up in the content. */
const stripBase64Images = (html: string) =>
  html.replace(/<img\b[^>]*\bsrc\s*=\s*["']data:[^"']*["'][^>]*>/gi, "");

const RichTextEditor = ({
  content,
  initialContent,
  onChange,
  onBlur,
  placeholder = "Start writing, or type '/' for commands…",
  editable = true,
  className,
  invalid = false,
  onUploadImage,
  onUploadingChange,
}: TiptapInputProps) => {
  const [uploadingCount, setUploadingCount] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // The editor is created once, so its paste/drop handlers call the latest
  // insertFiles through this ref instead of capturing stale props.
  const insertFilesRef = useRef<(files: File[], pos?: number) => void>(
    () => {},
  );

  const editor = useEditor({
    immediatelyRender: false,
    editable,
    extensions: [
      StarterKit,
      Highlight,
      Image.configure({
        inline: false,
        // Kept true only so older articles with base64 images still render.
        // New base64 images can't get in: paste and drop are intercepted below.
        allowBase64: true,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: {
          target: "_blank",
          rel: "noopener noreferrer nofollow",
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({
        placeholder,
        showOnlyCurrent: true,
      }),
    ],
    content: content ??
      initialContent ?? {
        type: "doc",
        content: [{ type: "paragraph" }],
      },
    onUpdate: ({ editor }) => {
      onChange?.(editor.getJSON());
    },
    editorProps: {
      attributes: {
        class: cn(
          "tiptap-editor prose prose-neutral max-w-none text-sm leading-6 text-foreground dark:prose-invert focus:outline-none",
          className,
        ),
        "aria-label": "Rich text editor",
      },
      transformPastedHTML: stripBase64Images,
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? []);
        // Word/Excel/OneNote put a picture of the selection next to the text.
        // If there is text, paste the text (base64 images are stripped above).
        const text = event.clipboardData?.getData("text/plain").trim();
        if (!files.length || text) return false;

        insertFilesRef.current(files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = Array.from(event.dataTransfer?.files ?? []);
        if (moved || !files.length) return false;

        event.preventDefault();
        const pos = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        })?.pos;
        insertFilesRef.current(files, pos);
        return true;
      },
    },
  });

  useEffect(() => {
    insertFilesRef.current = (files, pos) => {
      if (!editor || !onUploadImage) return;

      setUploadError(null);
      const errors: string[] = [];

      const uploads = files.map(async (file) => {
        setUploadingCount((count) => count + 1);

        try {
          const src = await onUploadImage(file);
          const image = { type: "image", attrs: { src, alt: file.name } };

          // Insert *after* the current selection (not over it): a just-inserted
          // image is selected, and replacing it would lose images when several
          // are uploaded at once.
          const at = Math.min(
            pos ?? editor.state.selection.to,
            editor.state.doc.content.size,
          );
          editor.chain().focus().insertContentAt(at, image).run();
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Upload failed.";
          errors.push(`${file.name}: ${message}`);
        } finally {
          setUploadingCount((count) => count - 1);
        }
      });

      void Promise.all(uploads).then(() => {
        if (errors.length) setUploadError(errors.join(" "));
      });
    };
  }, [editor, onUploadImage]);

  useEffect(() => {
    onUploadingChange?.(uploadingCount > 0);
  }, [uploadingCount, onUploadingChange]);

  return (
    <div className="w-full space-y-3">
      {editable && (
        <Toolbar
          editor={editor}
          uploading={uploadingCount > 0}
          onPickImages={
            onUploadImage
              ? (files) => insertFilesRef.current(files)
              : undefined
          }
        />
      )}

      <div
        className={cn(
          "overflow-hidden rounded-lg border border-input bg-background transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
          invalid &&
            "border-destructive ring-3 ring-destructive/20 dark:border-destructive/50 dark:ring-destructive/40",
        )}
      >
        <EditorContent
          editor={editor}
          onBlur={onBlur}
          className="min-h-[220px] w-full text-sm text-foreground [&_.ProseMirror]:min-h-[220px] [&_.ProseMirror]:px-3 [&_.ProseMirror]:py-2 [&_.ProseMirror]:outline-none [&_.ProseMirror]:text-sm [&_.ProseMirror]:leading-6 [&_.ProseMirror]:text-foreground"
        />
      </div>

      {uploadingCount > 0 && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Uploading {uploadingCount} image{uploadingCount > 1 ? "s" : ""}…
        </p>
      )}
      {uploadError && (
        <p className="text-sm text-destructive" role="alert">
          {uploadError}
        </p>
      )}
    </div>
  );
};

export default RichTextEditor;
