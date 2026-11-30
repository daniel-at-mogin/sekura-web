import "./style.css";

import dekorasi1 from "../../assets/images/backgrounds/dekorasi_1.png";
import dekorasi2 from "../../assets/images/backgrounds/dekorasi_2.png";

import Navbar from "@/components/navbar";
import Footer from "@/components/footer";

import { supabase } from "@/lib/utils";
import { useEffect, useState } from "react";
import { FileText } from "lucide-react";

type NewsItem = {
    id: number;
    title: string;
    description: string | null;
    content: any;
    image_path: string | null;
    document_path: string | null;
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

function Commodities() {

    const [news, setNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);

    const [detailNews, setDetailNews] = useState<any>(null);
    const [loadingDetail, setLoadingDetail] = useState(false);

    useEffect(() => {
        const fetchNews = async () => {
            const { data, error } = await supabase
              .from("news")
              .select("id, title, description, image_path, document_path, content")
              .eq("status", "published")
              .order("created_at", { ascending: false });

            if (error) {
                console.error("Failed to retrieve news:", error.message);
            } else {
                setNews(data ?? []);
            }
            setLoading(false);
        };

        fetchNews();
    }, []);

    const handleShowDetail = async (id: number) => {
        setLoadingDetail(true);
        setDetailNews(null);

        const { data, error } = await supabase
          .from("news")
          .select("*")
          .eq("id", id)
          .eq("status", "published")
          .single();

        if (error) {
            alert("Failed to retrieve news details: " + error.message);
            setLoadingDetail(false);
            return;
        }
        setDetailNews(data);
        setLoadingDetail(false);
    }

    return (
        <div className="commodities-page">

            {(loadingDetail || detailNews) && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                   onClick={() => {
                    setDetailNews(null);
                    setLoadingDetail(false);

                   }}
                >
                    <div
                      className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-lg"
                      onClick={(event) => event.stopPropagation()}
                    >
                        {loadingDetail ? (
                            <p className="text-center">Loading news details...</p>
                        ) : (
                            <>
                              <div className="mb-4 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => setDetailNews(null)}
                                  className="rounded-md border border-gray-300 bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-200"
                                >
                                    Closed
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

                                <h2 className="text-xl font-bold text-black">
                                   {detailNews.title}
                                </h2>

                                <p className="mt-2 text-sm text-gray-600">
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
                                      className="mt-3 inline-flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm text-black hover:bg-gray-100"
                                      >
                                        View Document
                                      </a>
                                )}

                                <div className="mt-5 border-t pt-4 text-black">
                                    <h3 className="mb-2 font-semibold">Content</h3>

                                    <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">
                                        {getContentText(
                                            typeof detailNews.content === "string"
                                              ? JSON.parse(detailNews.content)
                                              : detailNews.content 
                                        )}
                                    </pre>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            <Navbar />

            <img src={dekorasi2} alt="dekorasi kanan atas" className="commodities-decoration-right" />
            <img src={dekorasi1} alt="dekorasi kiri bawah" className="commodities-decoration-left" />

        <div className="commodities-list">
            {loading? (
                <p>Loading news...</p>
            ) : news.length === 0 ? (
                <p>No news avaliable.</p>
            ) : (
                [...news]
                  .sort((a, b) => {
                    const order = [
                        "coffee",
                        "cacao",
                        "cinnamon",
                        "vanilla",
                    ];

                    const getCategory = (title: string) =>
                        order.findIndex((category) => 
                           title.toLowerCase().includes(category)
                        );
                    
                    const categoryA = getCategory(a.title);
                    const categoryB = getCategory(b.title);

                    return (
                        (categoryA === -1 ? 999 : categoryA) -
                        (categoryB === -1 ? 999 : categoryB)
                    );
                  })

                  .map((item)  => {
                    const imageUrl = item.image_path
                    ? supabase.storage
                      .from("news")
                      .getPublicUrl(`thumbnails/${item.image_path}`).data.publicUrl
                    : null;

                    const contentText = getContentText(
                        typeof item.content === "string"
                        ? JSON.parse(item.content)
                        : item.content
                    );

                    const documentUrl = item.document_path
                      ? supabase.storage
                        .from("news")
                        .getPublicUrl(item.document_path).data.publicUrl
                      : null;

                    const documentName = item.document_path
                       ?.split("/")
                       .pop()
                       ?.replace(/^\d+-/, "") ?? "Dokumen PDF";

                    const category = [
                        "coffee",
                        "cacao",
                        "cinnamon",
                        "vanilla",
                    ].find((name) =>
                        item.title.toLowerCase().includes(name)
                    );

                    return (
                        <div 
                          className="commodities-item cursor-pointer" 
                          key={item.id}
                          onClick={() => handleShowDetail(item.id)}
                        >
                            <h2>{category?.toUpperCase() ?? "NEWS"}</h2>

                            {imageUrl && (
                                <img  src={imageUrl} alt={item.title} className="commodity-image" />
                            )}

                            <div className="product-document">
                                <h3>{item.title}</h3>
                                <p>{item.description}</p>
                                <p>{contentText}</p>


                                {documentUrl && (
                                    <a
                                      href={documentUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(event) => event.stopPropagation()}
                                      className="mt-3 inline-flex items-center gap-2 text-sm text-gray-800 hover:text-amber-700 hover:underline"
                                    >
                                        <FileText size={20} className="text-gray-800" />
                                        <span className="truncate text-gray-800">{documentName}</span> 
                                    </a>
                                )}
                            </div>
                        </div>
                    );
                })
            )}
        </div>

        <div className="commodities-content page-animation">
            <p>Sekura supplies a range of Indonesia’s premium commodities to both 
                domestic and international markets. Our offerings include coffee, 
                cocoa, cinnamon, and vanilla—all sourced locally and of the highest 
                quality. Each commodity boasts unique characteristics: green coffee beans 
                featuring distinctive flavor profiles from various Indonesian regions.
                Premium-quality cocoa suitable for diverse processing needs, cinnamon with its 
                signature aroma and taste, and vanilla, prized for its natural fragrance and 
                status as one of Indonesia’s flagship commodities. 
                <br />
                Sekura serves as a bridge 
                connecting Indonesia’s abundant natural resources to the global market, 
                providing local commodities that meet market demands while prioritizing 
                quality, consistency, and supply reliability. 
            </p>
        </div>

        <Footer />

        </div>
    );
}

export default Commodities;