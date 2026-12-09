export type VideoWebsite = { url: string; title: string; description: string; content: string; images?: string[] };

function plainText(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

/** Extract facts, never executable page content, for the video director. */
export function extractVideoWebsite(html: string, url: string): VideoWebsite {
  const clean = html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ");
  const title = plainText(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(clean)?.[1] ?? "") || new URL(url).hostname;
  let description = "";
  for (const tag of clean.match(/<meta\b[^>]*>/gi) ?? []) {
    if (/(?:name|property)\s*=\s*["'](?:description|og:description)["']/i.test(tag)) {
      description = plainText(/content\s*=\s*(["'])([\s\S]*?)\1/i.exec(tag)?.[2] ?? "");
      if (description) break;
    }
  }
  const images: string[] = [];
  const addImg = (raw: string | undefined) => {
    if (!raw || images.length >= 6) return;
    try {
      const abs = new URL(raw.replace(/&amp;/g, "&"), url).toString();
      if (/^https:\/\//i.test(abs) && !/\.svg(\?|$)|sprite|icon|favicon|logo-?\d{1,2}x/i.test(abs) && !images.includes(abs)) images.push(abs);
    } catch { /* URL inválida */ }
  };
  for (const tag of clean.match(/<meta\b[^>]*>/gi) ?? []) {
    if (/(?:name|property)\s*=\s*["'](?:og:image|twitter:image)["']/i.test(tag)) addImg(/content\s*=\s*(["'])([\s\S]*?)\1/i.exec(tag)?.[2]);
  }
  for (const tag of clean.match(/<img\b[^>]*>/gi) ?? []) {
    const w = Number(/\bwidth\s*=\s*["']?(\d+)/i.exec(tag)?.[1] ?? 0);
    if (w && w < 300) continue;
    addImg(/\bsrc\s*=\s*(["'])([\s\S]*?)\1/i.exec(tag)?.[2]);
  }
  const blocks = [...clean.matchAll(/<(h[1-3]|p|li)[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => plainText(m[2] ?? "")).filter(Boolean);
  const content = blocks.join("\n").slice(0, 12000);
  if (content.length < 60 && description.length < 40) throw new Error("No pude leer suficiente contenido público de esa web. Describe tu negocio o prueba otra página pública.");
  return { url, title: title.slice(0, 200), description: description.slice(0, 1000), content, images };
}