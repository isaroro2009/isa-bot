import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

/** "Solicitar colaborar" — sends a co-creation request to the author of a public creation. */
export function CollabButton({ itemType, itemId, itemTitle, ownerId, className }: { itemType: "app" | "video" | "notebook"; itemId: string; itemTitle: string; ownerId: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) { toast("Inicia sesión para pedir colaborar"); return; }
    if (u.user.id === ownerId) { toast("Esta creación es tuya 😊"); return; }
    setBusy(true);
    const { data: prof } = await supabase.from("profiles").select("display_name").eq("id", u.user.id).maybeSingle();
    const { error } = await supabase.from("collab_requests").insert({ item_type: itemType, item_id: itemId, item_title: itemTitle.slice(0, 120), owner_id: ownerId, requester_id: u.user.id, requester_name: prof?.display_name ?? "", message: msg.slice(0, 600) });
    setBusy(false);
    if (error) { toast.error(error.code === "23505" ? "Ya enviaste una solicitud para esta creación." : "No pude enviar la solicitud."); return; }
    toast.success("¡Solicitud enviada! El autor la verá en Colaboraciones.");
    setOpen(false); setMsg("");
  }

  return <>
    <button type="button" className={className} onClick={() => setOpen(true)}>🤝 Colaborar</button>
    {open && <div className="ab-modal" onClick={() => setOpen(false)}><div className="ab-pubbox" onClick={(e) => e.stopPropagation()}>
      <h3>🤝 Pedir colaborar en «{itemTitle}»</h3>
      <textarea rows={4} maxLength={600} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Cuéntale al autor qué te gustaría aportar…" />
      <div className="ab-row"><button onClick={() => setOpen(false)}>Cancelar</button><button className="ab-pub" disabled={busy} onClick={() => void send()}>{busy ? "Enviando…" : "Enviar solicitud"}</button></div>
    </div></div>}
  </>;
}
