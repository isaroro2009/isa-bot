import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";
import { translateUiTexts } from "@/lib/translate.functions";

const CACHE_KEY = "isabot_en_cache_v1";
const ATTRS = ["placeholder", "title", "aria-label"] as const;
const SKIP = "script,style,code,pre,textarea,[contenteditable],[translate='no'],[data-no-translate],.ProseMirror";
// Heurística: solo enviamos textos que parecen español para ahorrar llamadas.
const SPANISH = /\p{L}{2,}/u;

type Target = { node: Text; original: string } | { el: Element; attr: string; original: string };

function loadCache(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
  } catch {
    return {};
  }
}

/** Traduce al inglés toda la interfaz visible cuando el idioma es EN; restaura el español al volver. */
export function AutoTranslate() {
  const { lang } = useI18n();

  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang !== "en") return;
    const cache = loadCache();
    const originals = new WeakMap<Node | Element, Map<string, string>>();
    const applied: Target[] = [];
    let pending = new Map<string, Target[]>();
    let timer: number | undefined;
    let applying = false;
    const outputs = new Set(Object.values(cache).map((v) => v.trim()));

    const remember = (key: Node, slot: string, value: string) => {
      let m = originals.get(key);
      if (!m) originals.set(key, (m = new Map()));
      if (!m.has(slot)) m.set(slot, value);
    };

    const setTarget = (t: Target, value: string) => {
      applying = true;
      if ("node" in t) {
        const lead = t.original.match(/^\s*/)?.[0] ?? "";
        const trail = t.original.match(/\s*$/)?.[0] ?? "";
        t.node.nodeValue = lead + value + trail;
      } else t.el.setAttribute(t.attr, value);
      applied.push(t);
      applying = false;
    };

    const queue = (text: string, t: Target) => {
      const key = text.trim();
      if (key.length < 2 || key.length > 600 || outputs.has(key) || !SPANISH.test(key)) return;
      if (cache[key]) {
        if (cache[key] !== key) setTarget(t, cache[key]);
        return;
      }
      const list = pending.get(key) ?? [];
      list.push(t);
      pending.set(key, list);
    };

    const scan = (root: Node) => {
      const base = root.nodeType === 1 ? (root as Element) : root.parentElement;
      if (!base || base.closest(SKIP)) return;
      if (root.nodeType === 3) {
        const node = root as Text;
        remember(node, "#text", node.nodeValue ?? "");
        queue(node.nodeValue ?? "", { node, original: node.nodeValue ?? "" });
        return;
      }
      const walker = document.createTreeWalker(base, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let n: Node | null = walker.currentNode;
      while (n) {
        if (n.nodeType === 1) {
          const el = n as Element;
          if (el.matches(SKIP)) {
            n = walker.nextSibling() ?? nextOutside(walker);
            continue;
          }
          for (const attr of ATTRS) {
            const v = el.getAttribute(attr);
            if (v) {
              remember(el, attr, v);
              queue(v, { el, attr, original: v });
            }
          }
        } else if (n.nodeValue?.trim()) {
          const node = n as Text;
          remember(node, "#text", node.nodeValue!);
          queue(node.nodeValue!, { node, original: node.nodeValue! });
        }
        n = walker.nextNode();
      }
      schedule();
    };

    const flush = async () => {
      const batch = pending;
      pending = new Map();
      const keys = [...batch.keys()];
      const chunks: string[][] = [];
      for (let i = 0; i < keys.length; i += 20) chunks.push(keys.slice(i, i + 20));
      await Promise.all(
        chunks.map(async (chunk) => {
          try {
            const { translations } = await translateUiTexts({ data: { texts: chunk } });
            chunk.forEach((k, idx) => {
              cache[k] = translations[idx];
              outputs.add(translations[idx].trim());
              if (translations[idx] !== k) batch.get(k)?.forEach((t) => setTarget(t, translations[idx]));
            });
            localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
          } catch {
            /* se reintenta en el próximo cambio */
          }
        }),
      );
    };
    const schedule = () => {
      window.clearTimeout(timer);
      if (pending.size) timer = window.setTimeout(flush, 250);
    };

    scan(document.body);
    const observer = new MutationObserver((records) => {
      if (applying) return;
      for (const r of records) {
        if (r.type === "characterData") scan(r.target);
        else if (r.type === "attributes") scan(r.target);
        else r.addedNodes.forEach((node) => scan(node));
      }
      schedule();
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      for (const t of applied) {
        if ("node" in t) {
          const o = originals.get(t.node)?.get("#text");
          if (o !== undefined && t.node.isConnected) t.node.nodeValue = o;
        } else {
          const o = originals.get(t.el)?.get(t.attr);
          if (o !== undefined) t.el.setAttribute(t.attr, o);
        }
      }
    };
  }, [lang]);

  return null;
}

function nextOutside(walker: TreeWalker): Node | null {
  while (walker.parentNode()) {
    const s = walker.nextSibling();
    if (s) return s;
  }
  return null;
}
