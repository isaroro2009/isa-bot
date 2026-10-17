import type { Lang } from "./i18n";

export function newsDescription(
  item: { content: string | null; content_es: string | null; summary: string | null },
  lang: Lang,
): string {
  return (lang === "es" ? item.content_es?.trim() || item.summary?.trim() : item.content?.trim()) || "";
}