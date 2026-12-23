import { useCallback, useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import NewsSelector from "../../components/organisms/newsSelector";
import BaseTemplate from "../../components/templates/baseTemplate";
import { News } from "../../dtos/news/news";
import { getNews } from "../../services/news/getNews";
import { getNewsAssetImage } from "../../services/news/getNewsAssetImage";
import RichTextRenderer from "../../components/atoms/richTextRenderer/RichTextRenderer";
import NewContent from "./newContent";

function NewsPage() {
  const [news, setNews] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [indexSelect, setIndexSelect] = useState<number>(0);
  /** Índice efetivamente exibido (atualiza após o fade out) */
  const [displayIndex, setDisplayIndex] = useState<number>(0);
  /** true enquanto o conteúdo atual está saindo (fade out) */
  const [isExiting, setIsExiting] = useState(false);

  const displayNews = news.length > 0 ? news[displayIndex] : null;

  useEffect(() => {
    getNews()
      .then((res) => {
        const items = res.data ?? [];
        const sorted = [...items].sort((a, b) => {
          if (a.destaque === b.destaque) return 0;
          return a.destaque ? -1 : 1;
        });
        setNews(sorted);
      })
      .catch((error: Error) => {
        toast.error(error.message);
        setNews([]);
      })
      .finally(() => setLoading(false));
  }, []);

  // Quando o usuário escolhe outra novidade, inicia o fade out
  useEffect(() => {
    if (indexSelect === displayIndex || isExiting) return;
    setIsExiting(true);
  }, [indexSelect, displayIndex, isExiting]);

  const handleTransitionEnd = useCallback(() => {
    if (!isExiting) return;
    setDisplayIndex(indexSelect);
    setIsExiting(false);
  }, [isExiting, indexSelect]);

  if (loading) {
    return (
      <BaseTemplate solid headerShadow>
        <div className="relative pt-6 sm:pt-8 pb-12 sm:pb-16 min-h-[500px] flex items-center justify-center">
          <div className="container mx-auto px-3 sm:px-4 text-center">
            <div className="bg-white rounded-lg shadow-sm border border-border p-8 sm:p-12 max-w-lg mx-auto animate-pulse">
              <div className="h-6 bg-muted rounded-sm w-3/4 mx-auto mb-4" />
              <div className="h-4 bg-muted rounded-sm w-full" />
            </div>
          </div>
        </div>
      </BaseTemplate>
    );
  }

  if (news.length === 0) {
    return (
      <BaseTemplate solid headerShadow>
        <div className="relative pt-6 sm:pt-8 pb-12 sm:pb-16 min-h-[500px] flex items-center justify-center">
          <div className="container mx-auto px-3 sm:px-4 text-center">
            <div className="bg-white rounded-lg shadow-sm border border-border p-8 sm:p-12 max-w-lg mx-auto">
              <h2 className="text-h2 font-bold text-muted-foreground mb-2">
                Nenhuma novidade no momento
              </h2>
              <p className="text-muted-foreground text-prose">
                Acompanhe esta página para ficar por dentro das próximas novidades e funcionalidades.
              </p>
            </div>
          </div>
        </div>
      </BaseTemplate>
    );
  }

  return (
    <BaseTemplate solid headerShadow>
      <div className="relative pt-6 sm:pt-8 pb-12 sm:pb-16 min-h-[1000px]">
        <div className="container mx-auto px-3 sm:px-4">
          {/* items-start só no lg: empilhado, a coluna precisa esticar até a largura da tela,
              senão a imagem do .docx (largura fixa em pt) alarga a página */}
          <div className="flex flex-col lg:flex-row gap-8 lg:items-start">
            {/* Left: Vertical selector */}
            <div className="w-full lg:w-72 lg:sticky lg:top-24 shrink-0 pt-4">
              <NewsSelector
                news={news}
                selectedIndex={indexSelect}
                onSelect={setIndexSelect}
              />
            </div>

            {/* Right: Content */}
            <div className="flex-1 min-w-0">
              {displayNews && (
                <div className="flex flex-col gap-1.5 sm:gap-2 mb-4 sm:mb-6">
                  {displayNews.destaque && (
                    <span className="inline-block w-fit bg-success bg-opacity-15 text-success text-caption font-semibold px-3 py-0.5 sm:px-4 sm:py-1 rounded-full uppercase tracking-wide">
                      Destaque
                    </span>
                  )}
                  <h2 className="text-h2 font-bold text-muted-foreground">
                    {displayNews.title}
                  </h2>
                  {displayNews.description && (
                    <p className="text-body text-muted-foreground/80 leading-relaxed">
                      {displayNews.description}
                    </p>
                  )}
                </div>
              )}

              <div
                className="bg-white rounded-lg shadow-sm border border-border p-4 sm:p-6 md:p-10 transition-opacity duration-300 ease-in-out"
                style={{ opacity: isExiting ? 0 : 1 }}
                onTransitionEnd={handleTransitionEnd}
              >
                {displayNews?.contentType === 'text' ? (
                  <RichTextRenderer
                    content={displayNews.body ?? ""}
                    contentFormat="markdown"
                    fetchAsset={getNewsAssetImage}
                  />
                ) : (
                  <NewContent fileKey={displayNews?.fileName ?? ""} />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </BaseTemplate>
  );
}

export default NewsPage;
