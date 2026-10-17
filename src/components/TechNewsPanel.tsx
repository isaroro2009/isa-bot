import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getTechNews, type TechNewsItem } from "@/lib/techNews.functions";
import { translate, useI18n, timeAgo, type Lang } from "@/lib/i18n";
import { newsDescription } from "@/lib/news-description";
import { Button } from "@/components/ui/button";

export function TechNewsPanel({
  onClose,
  onAsk,
  lang: forcedLang,
}: {
  onClose: () => void;
  onAsk?: (question: string) => void;
  lang?: Lang;
}) {
  const load = useServerFn(getTechNews);
  const { lang: contextLang } = useI18n();
  const [newsLang, setNewsLang] = useState<Lang>(forcedLang ?? contextLang);
  const lang = newsLang;
  const t = (key: string) => translate(key, lang);
  const [items, setItems] = useState<TechNewsItem[]>([]);
  const [topic, setTopic] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const TOPICS = [
    { value: "all", label: t("news.all") },
    { value: "ia", label: t("news.ia") },
    { value: "startups", label: t("news.startups") },
    { value: "dev", label: t("news.dev") },
    { value: "gadgets", label: t("news.gadgets") },
  ];

  const badge = (topicKey: string) =>
    topicKey === "ia"
      ? t("news.ia")
      : topicKey === "startups"
        ? t("news.startups")
        : topicKey === "dev"
          ? t("news.dev")
          : topicKey === "gadgets"
            ? t("news.gadgets")
            : t("news.general");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await load();
        if (!alive) return;
        setItems(res.items);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : t("news.error"));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(
    () => (topic === "all" ? items : items.filter((i) => i.topic === topic)),
    [items, topic],
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="settings-card news-modal" onClick={(e) => e.stopPropagation()}>
        <button className="rewards-close" onClick={onClose} aria-label={t("news.close")}>
          ✕
        </button>
        <div className="news-head">
          <div className="ned-date">
            <span>{new Date().toLocaleDateString(lang === "en" ? "en-US" : "es-CO", { weekday: "long" })},</span>
            <h3>{new Date().toLocaleDateString(lang === "en" ? "en-US" : "es-CO", { day: "numeric", month: "long" })}</h3>
          </div>
          <div className="news-language" role="group" aria-label="Idioma de las noticias">
            <Button variant="ghost"
              type="button"
              className={newsLang === "en" ? "active" : ""}
              aria-pressed={newsLang === "en"}
              onClick={() => setNewsLang("en")}
            >
              Inglés
            </Button>
            <Button variant="ghost"
              type="button"
              className={newsLang === "es" ? "active" : ""}
              aria-pressed={newsLang === "es"}
              onClick={() => setNewsLang("es")}
            >
              Español
            </Button>
          </div>
        </div>


        <div className="news-topics">
          {TOPICS.map((tp) => (
            <button
              key={tp.value}
              type="button"
              className={`news-topic ${topic === tp.value ? "active" : ""}`}
              onClick={() => setTopic(tp.value)}
            >
              {tp.label}
            </button>
          ))}
        </div>

        {loading && <div className="news-loading">{t("news.loading")}</div>}
        {error && <div className="fb-error">💔 {error}</div>}
        {!loading && !error && filtered.length === 0 && (
          <div className="news-loading">{t("news.empty")}</div>
        )}

        {!loading && !error && filtered.length > 0 && (() => {
          const tt = (n: TechNewsItem) => (lang === "en" ? n.title : n.title_es || n.title);
          const cc = (n: TechNewsItem) => newsDescription(n, lang) || (lang === "es" ? "La fuente no proporcionó una descripción en español." : "The source did not provide an English description.");
          const [hero, ...rest] = filtered.slice(0, 30);
          const trending = rest.slice(0, 5);
          const more = rest.slice(5);
          const debate = (n: TechNewsItem) => onAsk && (
            <button type="button" className="news-debate" onClick={() => { onAsk(`Explícame y debatamos esta noticia: "${tt(n)}" (${n.url})`); onClose(); }}>
              💬 Debatir con IsaBot
            </button>
          );
          const meta = (n: TechNewsItem) => (
            <div className="ned-meta"><span className="ned-dot">{n.source.slice(0, 1)}</span><strong>{n.source}</strong> · {timeAgo(n.published_at, lang)} · <em>{badge(n.topic)}</em></div>
          );
          return (
            <div className="ned-layout">
              <div className="ned-main">
                <article className="ned-hero">
                  <div className="ned-hero-art"><span>{badge(hero.topic)}</span></div>
                  {meta(hero)}
                  <h2>{tt(hero)}</h2>
                  {cc(hero) && <p>{cc(hero)}</p>}
                   <a className="ned-cta" href={hero.url} target="_blank" rel="noopener noreferrer">{lang === "es" ? "Ver la noticia" : "Read the story"}</a>
                  {debate(hero)}
                </article>
                <div className="ned-grid">
                  {more.map((n) => (
                    <article key={n.id} className="ned-card">
                      {meta(n)}
                      <a href={n.url} target="_blank" rel="noopener noreferrer"><h4>{tt(n)}</h4></a>
                      {cc(n) && <p>{cc(n)}</p>}
                      {debate(n)}
                    </article>
                  ))}
                </div>
              </div>
              <aside className="ned-side">
                <h3>{lang === "es" ? "Tendencias" : "Trending"} <span className="ned-live" /></h3>
                {trending.map((n) => (
                  <a key={n.id} className="ned-trend" href={n.url} target="_blank" rel="noopener noreferrer">
                    <strong>{tt(n)}</strong>
                     <p className="text-sm leading-relaxed text-muted-foreground my-2">{cc(n)}</p>
                    <span><b>{n.source}</b> · {timeAgo(n.published_at, lang)}</span>
                  </a>
                ))}
              </aside>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
