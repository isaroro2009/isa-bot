import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getActiveRaffle, buyRaffleTickets, adminCreateRaffle, adminDrawRaffle } from "@/lib/raffle.functions";

type R = Awaited<ReturnType<typeof getActiveRaffle>>;

function left(ends: string) {
  const ms = new Date(ends).getTime() - Date.now();
  if (ms <= 0) return "Cerrado";
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
  return `${d} días ${h} h`;
}

export function RaffleCard({ balance, onBalance }: { balance: number; onBalance: (b: number) => void }) {
  const get = useServerFn(getActiveRaffle);
  const buy = useServerFn(buyRaffleTickets);
  const [r, setR] = useState<R>(null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const load = () => get().then(setR).catch(() => undefined);
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  if (!r) return null;
  const open = r.status === "open" && new Date(r.ends_at) > new Date();
  const cost = r.ticket_cost * qty;

  const go = async () => {
    setBusy(true);
    try {
      const res = await buy({ data: { raffleId: r.id, qty } });
      onBalance(res.balance);
      toast.success(`🎟️ ¡Boletos #${res.tickets.join(", #")} comprados! Buena suerte`);
      load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Error"); } finally { setBusy(false); }
  };

  return (
    <div className="parent-card" style={{ background: "linear-gradient(135deg, hsl(270 60% 18%), hsl(230 50% 12%))", border: "1px solid hsl(280 80% 60% / .5)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ flex: "1 1 280px" }}>
          <span className="reward-sponsor">🎲 {open ? `Cierra en ${left(r.ends_at)}` : "Sorteo finalizado"}</span>
          <h2 style={{ margin: "6px 0" }}>{r.title}</h2>
          <p style={{ margin: 0 }}>🏆 <b>{r.prize}</b></p>
          <p className="parent-note">🎟️ {r.ticket_cost} IBC por boleto · {r.total} boletos en juego · Tú tienes <b>{r.mine.length}</b></p>
          {r.mine.length > 0 && <p className="parent-note">Tus números: {r.mine.map((n) => `#${n}`).join(" ")}</p>}
          {r.status === "drawn" && <p><b>{r.iWon ? "🎉 ¡GANASTE! IsaBot te contactará muy pronto." : `Boleto ganador: #${r.winner_ticket}`}</b></p>}
        </div>
        {open && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 180 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button className="guide-btn ghost" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <b>{qty}</b>
              <button className="guide-btn ghost" onClick={() => setQty(Math.min(10, qty + 1))}>+</button>
            </div>
            <button className="guide-btn" disabled={busy || balance < cost} onClick={go}>
              {balance < cost ? `Te faltan ${cost - balance} IBC` : busy ? "Comprando…" : `Comprar por ${cost} IBC`}
            </button>
            <span className="parent-note">Gana IBC subiendo certificados (+50) y completando tareas.</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminRafflePanel() {
  const get = useServerFn(getActiveRaffle);
  const create = useServerFn(adminCreateRaffle);
  const draw = useServerFn(adminDrawRaffle);
  const [r, setR] = useState<R>(null);
  const [f, setF] = useState({ title: "Gran Sorteo Mensual #1", prize: "1 año de IsaHaven PRO + 1.000 IBC + revisión VIP de tu CV", ticketCost: 20, endsAt: "2026-11-14T23:59" });
  const load = () => get().then(setR).catch(() => undefined);
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  const active = r && r.status === "open";

  return (
    <div className="parent-card">
      <h3 style={{ marginTop: 0 }}>🎲 Sorteos con IsaBot Coins</h3>
      {active ? (
        <>
          <p><b>{r.title}</b> — {r.prize}</p>
          <p className="parent-note">{r.total} boletos vendidos · {r.total * r.ticket_cost} IBC recaudados · cierra {new Date(r.ends_at).toLocaleString()}</p>
          <button className="guide-btn" onClick={async () => {
            if (!window.confirm("¿Realizar el sorteo ahora? Es definitivo.")) return;
            try { const w = await draw({ data: { raffleId: r.id } }); toast.success(`🏆 Ganó el boleto #${w.ticket}: ${w.name} (${w.email})`); load(); }
            catch (e) { toast.error(e instanceof Error ? e.message : "Error"); }
          }}>🎲 Realizar sorteo aleatorio</button>
        </>
      ) : (
        <>
          {r?.status === "drawn" && <p className="parent-note">Último sorteo: {r.title} — ganó el boleto #{r.winner_ticket}</p>}
          <div style={{ display: "grid", gap: 8 }}>
            <input className="guide-input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Título" />
            <input className="guide-input" value={f.prize} onChange={(e) => setF({ ...f, prize: e.target.value })} placeholder="Premio" />
            <input className="guide-input" type="number" value={f.ticketCost} onChange={(e) => setF({ ...f, ticketCost: Number(e.target.value) })} />
            <input className="guide-input" type="datetime-local" value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} />
            <button className="guide-btn" onClick={async () => {
              try { await create({ data: f }); toast.success("¡Sorteo lanzado! 🚀"); load(); }
              catch (e) { toast.error(e instanceof Error ? e.message : "Error"); }
            }}>🚀 Lanzar sorteo</button>
          </div>
        </>
      )}
    </div>
  );
}
