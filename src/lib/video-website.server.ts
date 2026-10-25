import { safeFetch } from "./safe-fetch.server";
import { extractVideoWebsite } from "./video-website";

export async function readVideoWebsite(url: string) {
  const response = await safeFetch(url, { headers: { Accept: "text/html", "User-Agent": "IsaBot/1.0" } });
  if (!response?.ok || !response.body) throw new Error("No pude abrir esa página pública. Revisa la URL o describe tu idea.");
  if (!response.headers.get("content-type")?.includes("text/html")) throw new Error("La URL debe apuntar a una página web pública, no a un archivo.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let html = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 800000) break;
      html += decoder.decode(value, { stream: true });
    }
    html += decoder.decode();
  } finally { await reader.cancel().catch(() => undefined); }
  return extractVideoWebsite(html, url);
}