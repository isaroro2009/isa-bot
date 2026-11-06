import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import "@/apps.css";

export const Route = createFileRoute("/_authenticated/colaboraciones")({
  head: () => ({
    meta: [
      { title: "Colaboraciones — co-crea con la comunidad | IsaHaven" },
      { name: "description", content: "Gestiona las solicitudes para colaborar en apps, videos y cuadernos de IsaHaven." },
      { property: "og:title", content: "Colaboraciones IsaHaven" },
      { property: "og:description", content: "Co-crea apps, videos e historias con otras personas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Collabs,
});

type Req = { id: string; item_type: string; item_title: string; owner_id: string; requester_id: string; requester_name: string; message: string; status: string; created_at: string };
const KIND: Record<string, string> = { app: "🕹️ App", video: "🎬 Video", notebook: "📖 Cuaderno" };
const STATUS: Record<string, string> = { pending: "Pendiente", accepted: "Aceptada ✅", declined: "Rechazada" };

function Collabs() {
  const [uid, setUid] = useState<string | null>(null);
  const [rows, setRows] = useState<Req[]>([]);
  async function load() {
    const { data: u } = await supabase.auth.getUser(); setUid(u.user?.id ?? null);
    const { data } = await supabase.from("collab_requests").select("*").order("created_at", { ascending: false }).limit(100);
    setRows((data ?? []) as Req[]);
  }
  useEffect(() => { void load(); }, []);
  async function answer(id: string, status: "accepted" | "declined") {
    const { error } = await supabase.from("collab_requests").update({ status }).eq("id", id);
    if (error) { toast.error("No pude guardar tu respuesta"); return; }
    toast.success(status === "accepted" ? "¡Colaboración aceptada!" : "Solicitud rechazada"); void load();
  }
  const received = rows.filter((r) => r.owner_id === uid);
  const sent = rows.filter((r) => r.requester_id === uid);

  const card = (r: Req, mineOwner: boolean) => <div key={r.id} className="ev-card">
    <small>{KIND[r.item_type] ?? r.item_type} · {new Date(r.created_at).toLocaleDateString("es-CO")} · {STATUS[r.status]}</small>
    <h3 className="font-semibold">{r.item_title}</h3>
    {mineOwner && <p className="text-sm"><strong>{r.requester_name || "Alguien de la comunidad"}</strong> quiere colaborar.</p>}
    {r.message && <p className="mt-1 text-sm">«{r.message}»</p>}
    {mineOwner && r.status === "pending" && <div className="ag-actions"><button className="ab-pub" onClick={() => void answer(r.id, "accepted")}>Aceptar</button><button onClick={() => void answer(r.id, "declined")}>Rechazar</button></div>}
  </div>;

  return (
    <main className="ev-page ag-page">
      <h1 className="text-3xl font-bold">🤝 Colaboraciones</h1>
      <p className="text-muted-foreground">Pide colaborar desde la <Link to="/apps" className="underline">galería de apps</Link> o la <Link to="/videos" className="underline">galería de videos</Link>, o haz Remix para crear tu propia versión.</p>
      <h2 className="mt-6 text-xl font-semibold">Recibidas</h2>
      {received.length ? received.map((r) => card(r, true)) : <p className="ag-empty">Aún no te han pedido colaborar.</p>}
      <h2 className="mt-6 text-xl font-semibold">Enviadas</h2>
      {sent.length ? sent.map((r) => card(r, false)) : <p className="ag-empty">No has enviado solicitudes.</p>}
    </main>
  );
}
