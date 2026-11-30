import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import debounce from "lodash/debounce";
import { Plus, SearchIcon, Pencil, Trash2, FileText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { supabase } from "@/lib/utils";
import { removeContentFolder } from "@/lib/news-images";

type NewsItem = {
  id: number;
  title: string;
  content: any;
  description: string | null;
  image_path: string | null;
  document_path: string | null;
  content_folder: string | null;
};

const getContentText = (content: any): string => {
  if (!content || typeof content !== "object") return "";

  if (content.type === "text") {
    return content.text ?? "";
  }

  if (Array.isArray(content.content)) {
    return content.content
      .map((item: any) => getContentText(item))
      .join("");
  }
  return "";
};

const AdminNews = () => {
  const [searchValue, setSearchValue] = useState("");

  const navigate = useNavigate();

  const [news, setnews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [detailNews, setDetailNews] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const handleDelete = async () => {
      if (!selectedNews) return;

      setDeleting(true);

      // Delete the row first: if that fails, the article still has all its files.
      const { error } = await supabase
      .from("news")
      .delete()
      .eq("id", selectedNews.id);

      if (error) {
        alert("Failed to delete news: " + error.message);
        setDeleting(false);
        return;
      }

      // Then remove its files (thumbnail, PDF, editor images). Failures are only
      // logged: the article is already gone and leftovers are harmless.
      const files = [
        selectedNews.image_path && `thumbnails/${selectedNews.image_path}`,
        selectedNews.document_path,
      ].filter((path): path is string => Boolean(path));

      if (files.length) {
        const { error: storageError } = await supabase.storage
          .from("news")
          .remove(files);
        if (storageError) {
          console.error("Failed to delete news files:", storageError.message);
        }
      }
      if (selectedNews.content_folder) {
        await removeContentFolder(selectedNews.content_folder);
      }

      setnews((currentNews) => 
        currentNews.filter((item) => item.id !== selectedNews.id)
      );

      setSelectedNews(null);
      setDeleting(false);

      alert("News successfully deleted");
    };

    const handleShowDetail = async (id: number) => {
      setLoadingDetail(true);
      setDetailNews(null);

      const { data, error } = await supabase
        .from("news")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        alert("Failed to retrieve news details: " + error.message);
        setLoadingDetail(false);
        return;
      }
      setDetailNews(data);
      setLoadingDetail(false);
    }

  useEffect(() => {
    
    const fetchNews = async () => {
      const { data, error } = await supabase
      .from("news")
      .select("id, title, description, image_path, document_path, content, content_folder")
      .order("created_at", {ascending: false});

      if (error) {
        console.error("Failed to retrieve news:", error.message);
      } else {
        setnews(data ?? []);
      };
      setLoading(false);
    };
    fetchNews();
  }, []);

  const debouncedLog = useMemo(
    () =>
      debounce((value: string) => {
        console.log("Search input:", value);
      }, 500),
    [],
  );

  useEffect(() => {
    debouncedLog(searchValue);

    return () => {
      debouncedLog.cancel();
    };
  }, [debouncedLog, searchValue]);

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg sm:text-base">News List</CardTitle>
          <CardAction className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
            <div className="relative flex w-full items-center sm:max-w-xs">
              <SearchIcon
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="Search..."
                className="w-full rounded-lg pl-10!"
              />
            </div>

            <Link
              to={"/admin/news/create"}
              className={buttonVariants({
                variant: "default",
              })}
            >
              <Plus size={16} />
              <span className="text-sm font-medium">Create</span>
            </Link>
          </CardAction>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p className="py-10 text-center text-muted-foreground">
              Loading news....
            </p>
          ) : news.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">
              No news available.
            </p>
          ) : (

            <div className="space-y-4">
              {news
                .filter((item) =>
                  `${item.title} ${item.description ?? ""}`
                    .toLowerCase()
                    .includes(searchValue.toLowerCase())
                )
                .map((item) => {
                  const imageUrl = item.image_path
                    ? supabase.storage
                      .from("news")
                      .getPublicUrl(`thumbnails/${item.image_path}`)
                      .data.publicUrl
                    : null;

                    const contentText = getContentText(
                      typeof item.content === "string"
                      ? JSON.parse(item.content)
                      : item.content
                    );

                  const documentUrl = item.document_path
                    ? supabase.storage
                      .from("news")
                      .getPublicUrl(item.document_path)
                      .data.publicUrl
                    : null;

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleShowDetail(item.id)}
                      aria-busy={loadingDetail}
                      className={`flex items-center gap-4 rounded-lg border p-4 ${loadingDetail ? "cursor-wait opacity-70" : "cursor-pointer"}`}
                    >
                      {imageUrl && (
                        <img  src={imageUrl} alt={item.title} className="h-20 w-24 rounded-md object-cover" />
                      )}

                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold"> {item.title}</h3>
                        <p className="mt-1 text-sm text-muted-foreground"> {item.description}</p>
                        <p className="mt-1 text-sm text-muted-foreground"> {contentText}</p>

                        {documentUrl && (
                          <a
                            href={documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(event) => event.stopPropagation()}
                            className="mt-2 inline-flex items-center gap-2 text-sm text-primary hover:underline"
                          >
                            <FileText size={16} />
                            View PDF Document
                          </a>
                        )}
                      </div>

                      <div 
                        className="flex gap-2"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/news/edit/${item.id}`)}
                          className="rounded-md border p-2 hover:bg-muted"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedNews(item)}
                          className="rounded-md border p-2 text-red-500 hover:bg-muted"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedNews && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-background p-6 shadow-lg">
            <h2 className="text-lg font-semibold">Delete News?</h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Are you sure you want to delete the news?
              <strong> {selectedNews.title}</strong>?
              The story and its thumbnail will be deleted.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setSelectedNews(null)}
                className="rounded-md border px-4 py-2"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="rounded-md bg-red-600 px-4 py-2 text-white disabled:opacity-50"
              >
                {deleting ? "Delete..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {detailNews && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setDetailNews(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-background p-6 shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold">News Details</h2>

              <button
                type="button"
                onClick={() => setDetailNews(null)}
                className="rounded-md border px-3 py-1"
              >
                closed
              </button>
            </div>

            {detailNews.image_path && (
              <img 
                src={supabase.storage
                  .from("news")
                  .getPublicUrl(`thumbnails/${detailNews.image_path}`)
                  .data.publicUrl}
                alt={detailNews.title}
                className="mb-4 max-h-72 w-full rounded-lg object-contain"
              />
            )}

            <h3 className="text-lg font-bold">{detailNews.title}</h3>

            <p className="mt-2 text-sm text-muted-foreground">
              {detailNews.description}
            </p>

            {detailNews.document_path && (
              <a
                href={
                  supabase.storage
                    .from("news")
                    .getPublicUrl(detailNews.document_path).data.publicUrl
                }
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted"
              >
                <FileText size={18} />
                View PDF Document
              </a>
            )}

            <div className="mt-5 border-t pt-4">
              <h4 className="mb-2 font-semibold">Content</h4>
              <div className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">
                  {getContentText(
                    typeof detailNews.content === "string"
                      ? JSON.parse(detailNews.content)
                      : detailNews.content
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
      
    </>
  );
};

export default AdminNews;
