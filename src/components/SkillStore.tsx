import { useEffect, useState } from "react";
import { Check, Download, ExternalLink, Power, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export type SkillDef = { id: string; name: string; emoji: string; desc: string; perms: string; url: string };

export const SKILL_CATALOG: SkillDef[] = [
  { id: "github", name: "GitHub", emoji: "🐙", desc: "Repositorios, issues y commits desde IsaBot.", perms: "Leer repositorios públicos", url: "https://github.com" },
  { id: "vercel", name: "Vercel", emoji: "▲", desc: "Despliegues y estado de tus proyectos web.", perms: "Ver despliegues", url: "https://vercel.com/dashboard" },
  { id: "browser", name: "Navegador IsaBot", emoji: "🌐", desc: "IsaBot busca y navega por ti con su cursor.", perms: "Buscar en la web", url: "/" },
  { id: "gdrive", name: "Google Drive", emoji: "📁", desc: "Abre y organiza tus documentos.", perms: "Abrir archivos", url: "https://drive.google.com" },
  { id: "notion", name: "Notion", emoji: "🗒️", desc: "Notas, wikis y tareas en un solo lugar.", perms: "Abrir espacios de trabajo", url: "https://www.notion.so" },
  { id: "figma", name: "Figma", emoji: "🎨", desc: "Diseños y prototipos colaborativos.", perms: "Abrir archivos de diseño", url: "https://www.figma.com" },
  { id: "canva", name: "Canva", emoji: "🖌️", desc: "Plantillas y diseños rápidos.", perms: "Abrir diseños", url: "https://www.canva.com" },
  { id: "whatsapp", name: "WhatsApp", emoji: "💬", desc: "Habla con IsaBot por WhatsApp.", perms: "Enviar y recibir mensajes", url: "https://web.whatsapp.com" },
];

type Installed = { skill_id: string; enabled: boolean };

/** Plugin store: users install only the complements they need. */
export function SkillStore() {
  const [installed, setInstalled] = useState<Record<string, Installed>>({});
  const [busy, setBusy] = useState("");
  const load = async () => {
    const { data } = await supabase.from("user_skills").select("skill_id, enabled");
    setInstalled(Object.fromEntries((data ?? []).map((r) => [r.skill_id, r])));
  };
  useEffect(() => { void load(); }, []);
  const act = async (id: string, fn: () => PromiseLike<{ error: unknown }>, msg: string) => {
    setBusy(id);
    const { error } = await fn();
    setBusy("");
    if (error) return toast.error("No se pudo completar la acción");
    toast.success(msg); void load();
  };
  const mine = SKILL_CATALOG.filter((s) => installed[s.id]);
  return (
    <section className="skill-store" aria-labelledby="skill-store-title">
      <h2 id="skill-store-title">Complementos</h2>
      <p className="skill-store-note">Instala solo lo que necesites. {mine.length ? `${mine.length} instalados.` : "Aún no tienes complementos."}</p>
      <div className="skill-store-grid">
        {SKILL_CATALOG.map((s) => {
          const row = installed[s.id];
          return (
            <article key={s.id} className={`skill-store-card${row ? " installed" : ""}${row && !row.enabled ? " off" : ""}`}>
              <div className="skill-store-head"><span className="skill-store-emoji" aria-hidden="true">{s.emoji}</span><div><strong>{s.name}</strong><small>{row ? (row.enabled ? "Activo" : "Desactivado") : "Disponible"}</small></div></div>
              <p>{s.desc}</p>
              <small className="skill-store-perms">Permisos: {s.perms}</small>
              <div className="skill-store-actions">
                {!row ? <Button size="sm" disabled={busy === s.id} onClick={() => void act(s.id, () => supabase.from("user_skills").insert({ skill_id: s.id }), `${s.name} instalado`)}><Download /> {busy === s.id ? "Instalando…" : "Instalar"}</Button> : <>
                  <Button size="sm" variant="outline" asChild><a href={s.url} target={s.url.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer"><ExternalLink /> Abrir</a></Button>
                  <Button size="icon" variant="ghost" aria-label={row.enabled ? `Desactivar ${s.name}` : `Activar ${s.name}`} onClick={() => void act(s.id, () => supabase.from("user_skills").update({ enabled: !row.enabled }).eq("skill_id", s.id), row.enabled ? "Desactivado" : "Activado")}>{row.enabled ? <Power /> : <Check />}</Button>
                  <Button size="icon" variant="ghost" aria-label={`Desinstalar ${s.name}`} onClick={() => void act(s.id, () => supabase.from("user_skills").delete().eq("skill_id", s.id), `${s.name} desinstalado`)}><Trash2 /></Button>
                </>}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
