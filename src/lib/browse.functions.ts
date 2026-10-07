import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type SearchHit = { title: string; url: string; snippet: string };
export type WebPage = { title: string; url: string; blocks: Array<{ type: "h" | "p"; text: string }>; links: Array<{ text: string; url: string }> };

const decode = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/** Web search shown inside IsaBot's browser (DuckDuckGo HTML, Wikipedia fallback). */
export const searchWeb = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ query: z.string().trim().min(1).max(300) }).parse(d))
  .handler(async ({ data }): Promise<SearchHit[]> => {
    const hits: SearchHit[] = [];
    try {
      const r = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(data.query)}`, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (r.ok) {
        const html = await r.text();
        for (const block of html.split('class="result__title"').slice(1)) {
          if (hits.length >= 10) break;
          const a = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(block);
          if (!a) continue;
          let url = a[1].replace(/&amp;/g, "&");
          const u = /[?&]uddg=([^&]+)/.exec(url); if (u) url = decodeURIComponent(u[1]);
          if (url.startsWith("//")) url = `https:${url}`;
          if (!/^https?:\/\//.test(url) || /duckduckgo\.com\/y\.js/.test(url)) continue;
          const sn = /class="result__snippet"[^>]*>([\s\S]*?)<\/a>/.exec(block);
          hits.push({ title: decode(a[2]), url, snippet: decode(sn?.[1] ?? "") });
        }
      }
    } catch { /* fallback */ }
    if (!hits.length) {
      const w = await fetch(`https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(data.query)}&format=json&srlimit=8`).catch(() => null);
      const wd = (await w?.json().catch(() => null)) as { query?: { search?: Array<{ title: string; snippet: string }> } } | null;
      for (const i of wd?.query?.search ?? []) hits.push({ title: i.title, url: `https://es.wikipedia.org/wiki/${encodeURIComponent(i.title.replace(/ /g, "_"))}`, snippet: decode(i.snippet) });
    }
    return hits;
  });

/** Fetches a public page server-side and returns a readable version to display inside IsaBot. */
export const readWeb = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ url: z.string().url().max(2000) }).parse(d))
  .handler(async ({ data }): Promise<WebPage> => {
    const { safeFetch } = await import("@/lib/safe-fetch.server");
    const r = await safeFetch(data.url, { headers: { "User-Agent": "Mozilla/5.0 (IsaBot)", "Accept-Language": "es" } });
    if (!r || !r.ok) throw new Error("No pude abrir esa página.");
    const html = (await r.text()).slice(0, 800_000);
    const base = r.url || data.url;
    const title = decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "") || new URL(base).hostname;
    const body = html.replace(/<(script|style|noscript|svg|nav|footer|header|form)[\s\S]*?<\/\1>/gi, " ");
    const blocks: WebPage["blocks"] = [];
    const re = /<(h[1-3]|p|li)[^>]*>([\s\S]*?)<\/\1>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body)) && blocks.length < 120) {
      const text = decode(m[2]);
      if (text.length > 25 || (m[1].startsWith("h") && text.length > 2)) blocks.push({ type: m[1].startsWith("h") ? "h" : "p", text: text.slice(0, 1500) });
    }
    const links: WebPage["links"] = []; const seen = new Set<string>();
    const lr = /<a[^>]+href="([^"#][^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
    while ((m = lr.exec(body)) && links.length < 40) {
      try {
        const url = new URL(m[1].replace(/&amp;/g, "&"), base).href; const text = decode(m[2]);
        if (/^https:/.test(url) && text.length > 3 && !seen.has(url)) { seen.add(url); links.push({ text: text.slice(0, 90), url }); }
      } catch { /* skip */ }
    }
    return { title, url: base, blocks, links };
  });

export type SearchExtras = { about: { title: string; extract: string; image: string | null; url: string } | null; images: Array<{ src: string; title: string; url: string }>; related: string[] };

/** Knowledge panel, images and related questions for the Google-style results page. */
export const searchExtras = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ query: z.string().trim().min(1).max(300) }).parse(d))
  .handler(async ({ data }): Promise<SearchExtras> => {
    const ua = { headers: { "User-Agent": "IsaBotBrowser/1.0 (isabot.isarorostudio.com)" } };
    let about: SearchExtras["about"] = null;
    let related: string[] = [];
    try {
      const s = await fetch(`https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(data.query)}&format=json&srlimit=5`, ua);
      const sd = (await s.json()) as { query?: { search?: Array<{ title: string }> } };
      const titles = (sd.query?.search ?? []).map((x) => x.title);
      related = titles.slice(1, 5).map((t) => `¿Qué es ${t}?`);
      if (titles[0]) {
        const r = await fetch(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titles[0].replace(/ /g, "_"))}`, ua);
        if (r.ok) {
          const j = (await r.json()) as { title: string; extract?: string; thumbnail?: { source: string }; content_urls?: { desktop?: { page?: string } } };
          about = { title: j.title, extract: (j.extract ?? "").slice(0, 600), image: j.thumbnail?.source ?? null, url: j.content_urls?.desktop?.page ?? `https://es.wikipedia.org/wiki/${encodeURIComponent(j.title)}` };
        }
      }
    } catch { /* optional */ }
    const images: SearchExtras["images"] = [];
    try {
      const c = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(data.query)}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url&iiurlwidth=320&format=json`, ua);
      const cd = (await c.json()) as { query?: { pages?: Record<string, { title: string; imageinfo?: Array<{ thumburl?: string; descriptionurl?: string }> }> } };
      for (const p of Object.values(cd.query?.pages ?? {})) {
        const i = p.imageinfo?.[0];
        if (i?.thumburl && /\.(jpe?g|png|webp)/i.test(i.thumburl)) images.push({ src: i.thumburl, title: p.title.replace(/^File:|\.\w+$/g, ""), url: i.descriptionurl ?? i.thumburl });
      }
    } catch { /* optional */ }
    return { about, images: images.slice(0, 6), related };
  });
