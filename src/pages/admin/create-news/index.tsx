import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import type { JSONContent } from "@tiptap/core";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FileText } from "lucide-react";
import { ImageDropzone } from "@/components/image-upload/ImageDropzone";
import { newsSchema, type NewsFormValues } from "@/schemas/news";
import RichTextEditor from "@/components/rich-text-editor";
import { NewsJsonPreview } from "./partials/json-preview";
import { supabase } from "@/lib/utils";
import {
  removeUnusedContentImages,
  uploadContentImage,
} from "@/lib/news-images";

const emptyDocument: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export function CreateNews() {

const { id } = useParams();
const navigate = useNavigate();
const isEditMode = Boolean(id);

const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
const [existingImagePath, setExistingImagePath] = useState<string | null>(null);
const [existingDocumentPath, setExistingDocumentPath] = useState<string | null>(null);
const [loadingNews, setLoadingNews] = useState(false);

// Editor images for this article go to news/content/<contentFolder>/.
// New article: a fresh id. Edit: replaced by the article's saved folder (if it has one).
const [contentFolder, setContentFolder] = useState(() => crypto.randomUUID());
const [imagesUploading, setImagesUploading] = useState(false);
// TipTap reads its content only when it is created, so bump this key after
// loading or resetting the form to recreate the editor with the new content.
const [editorKey, setEditorKey] = useState(0);
const remountEditor = () => setEditorKey((key) => key + 1);
const uploadEditorImage = (file: File) => uploadContentImage(file, contentFolder);

  const form = useForm<NewsFormValues>({          // MENGATUR NILAI AWAL FORM                                                   // Saat halaman dibuka, semua kolom dimulai dalam keadaan kosong.
    resolver: zodResolver(newsSchema),            // Saat halaman dibuka, semua kolom dimulai dalam keadaan kosong.
    mode: "onTouched",
    defaultValues: {
      title: "",
      description: "",
      thumbnail: undefined,
      document: undefined,
      content: emptyDocument,
    },
  });

  useEffect(() => {
    if (!id) return;

     const fetchNews = async () => {
      setLoadingNews(true);               // Bagian ini berfungsi saat halaman dibuka untuk mengedit.

      const { data, error } = await supabase
        .from("news")
        .select("*")
        .eq("id", Number(id))
        .single();

      if (error) {
        alert("Failed to retrieve news: " + error.message);
        setLoadingNews(false);
        navigate("/admin/news");
        return;
      }

      let parsedContent: JSONContent = emptyDocument;

      try {
        parsedContent =
          typeof data.content === "string"
          ? JSON.parse(data.content)
          : data.content ?? emptyDocument;
      } catch {
        alert("The news content format is invalid.");
        setLoadingNews(false);
        navigate("/admin/news");
        return;
      }

      form.reset({
        title: data.title,
        description: data.description ?? "",
        thumbnail: undefined,
        content: parsedContent,
      });
      remountEditor();

      setExistingImagePath(data.image_path);
      setExistingDocumentPath(data.document_path);
      // Older articles have no folder yet; they keep the fresh one, saved on update.
      if (data.content_folder) setContentFolder(data.content_folder);

      if (data.image_path) {                    // MENGAMBIL URL GAMBAR DARI STORAGE
        const imageUrl = supabase.storage
          .from("news")
          .getPublicUrl(`thumbnails/${data.image_path}`).data.publicUrl;
        
        setExistingImageUrl(imageUrl);
      }
      setLoadingNews(false);
     };

     fetchNews();
  }, [id, form, navigate]);

  const [submittedData, setSubmittedData] = useState<Record<
    string,
    unknown
  > | null>(null);

  // Access is enforced by RLS in the database; no admin check needed here.
  const onSubmit = async (data: NewsFormValues) => {
    let imagePath: string | null = existingImagePath;

    if (data.thumbnail) {
      const fileName = `${Date.now()}-${data.thumbnail.name}`;

      const { error: uploadError } = await supabase.storage
      .from("news")
      .upload(`thumbnails/${fileName}`, data.thumbnail, {
        upsert: false,
      });

      if (uploadError) {
        alert("Failed to upload thumbnail: " + uploadError.message);
        return;
      }
      imagePath = fileName;
    }

    let documentPath: string | null = existingDocumentPath;

    if (data.document) {             // UPLOAD PDF KE STORAGE
      const documentFileName = `${Date.now()}-${data.document.name}`;
      const { error: documentError } = await supabase.storage
        .from("news")
        .upload(`documents/${documentFileName}`, data.document, {
          upsert: false,
        });

      if (documentError) {
        alert("Failed to upload PDF: " + documentError.message);
        return;
      }
      documentPath = `documents/${documentFileName}`;
    }


    const newsData = {        // MENYIMPAN DATA BERITA KE DATABASE
      title: data.title,
      description: data.description,
      image_path: imagePath,
      document_path: documentPath,
      content: data.content,
      content_folder: contentFolder,
      status: "published",
    };

    const { error } = isEditMode
      ? await supabase
      .from("news")
      .update(newsData)
      .eq("id", Number(id))
      : await supabase
      .from("news")
      .insert(newsData);

    if (error) {
      alert("Failed to save: " + error.message);
      return;
    }

    // Delete editor images that were inserted and later removed from the content.
    await removeUnusedContentImages(contentFolder, data.content);

    setSubmittedData({
      title: data.title,
      description: data.description,
      thumbnail: data.thumbnail?.name ?? null,
      content: data.content,
    });

    alert("News successfully saved");

    if (isEditMode) {
      // Keep showing what was just saved. A plain form.reset() would go back to
      // the values loaded before this edit (they are the form's defaults).
      // The editor already shows this content, so it isn't remounted.
      form.reset({
        title: data.title,
        description: data.description,
        thumbnail: undefined,
        document: undefined,
        content: data.content,
      });
      setExistingImagePath(imagePath);
      setExistingDocumentPath(documentPath);
      if (imagePath) {
        setExistingImageUrl(
          supabase.storage.from("news").getPublicUrl(`thumbnails/${imagePath}`)
            .data.publicUrl,
        );
      }
    } else {
      // New article: clear the form, and give the next article its own image folder.
      form.reset();
      remountEditor();
      setContentFolder(crypto.randomUUID());
    }
  };

  const resetForm = () => {
    form.reset();
    remountEditor();
    setSubmittedData(null);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{isEditMode ? "Edit News Article" : "Create News Article"}</CardTitle>
          <CardDescription>
            Publish a new story with a cover image and rich content.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            id="news-form"
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="space-y-6"
          >
            <FieldGroup>
              <Controller
                name="title"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Title</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      aria-invalid={fieldState.invalid}
                      placeholder="Enter a headline"
                    />
                    <FieldDescription>
                      Use a clear, descriptive title for the article.
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="description"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Description</FieldLabel>
                    <textarea
                      {...field}
                      value={field.value ?? ""}
                      rows={4}
                      aria-invalid={fieldState.invalid}
                      className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-none outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-3 focus:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
                      placeholder="Write a short summary for the article"
                    />
                    <FieldDescription>
                      A brief summary that appears before the main content.
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="thumbnail"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Cover image</FieldLabel>
                    <ImageDropzone
                      value={field.value ?? null}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      existingImageUrl={existingImageUrl}
                    />
                    <FieldDescription>
                      Accepted formats: JPG, PNG, WEBP, GIF. Maximum size: 5 MB.
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller 
                  name="document"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel>Document PDF</FieldLabel>
                      
                      <div className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed border-input bg-muted/20 p-4 hover:border-primary">
                        <FileText className="mb-3 size-10 text-muted-foreground" />

                        <label className="flex w-full cursor-pointer flex-col items-center">
                          <span className="text-sm font-medium text-foreground">
                            Upload PDF Document
                          </span>

                          <span className="mt-1 text-xs text-muted-foreground">
                            PDF · Maximum 10 MB 
                          </span>

                          <span className="mt-3 rounded-md border px-4 py-2 text-sm">
                            {field.value?.name ?? "Pilih File PDF"}
                          </span>

                          <input 
                            type="file"
                            accept="application/pdf"
                            className="hidden"
                            onChange={(event) =>
                              field.onChange(event.target.files?.[0] ?? undefined)
                            }
                          />
                        </label>
                      </div>

                      <FieldDescription>
                        Upload a PDF document, maximum 10 MB.
                      </FieldDescription>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
              />

              <Controller
                name="content"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Content</FieldLabel>
                    <RichTextEditor
                      key={editorKey}
                      content={field.value ?? emptyDocument}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={fieldState.invalid}
                      placeholder="Tell me what you're thinking..."
                      onUploadImage={uploadEditorImage}
                      onUploadingChange={setImagesUploading}
                    />
                    <FieldDescription>
                      Write the article body with headings, lists, links, and
                      media.
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </FieldGroup>
          </form>
        </CardContent>

        <CardFooter className="justify-between gap-3">
          <Button type="button" variant="outline" onClick={resetForm}>
            Reset
          </Button>
          <Button
            type="submit"
            form="news-form"
            disabled={loadingNews || imagesUploading || form.formState.isSubmitting}
          >
            {loadingNews
              ? "Loading..."
              : imagesUploading
                ? "Uploading images…"
                : "Publish Article"}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Submitted Data</CardTitle>
          <CardDescription>
            Only appears after a successful submission.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NewsJsonPreview data={submittedData} />
        </CardContent>
      </Card>
    </div>
  );
}

export default CreateNews;
