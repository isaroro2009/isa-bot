import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getActiveRaffle = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: r } = await context.supabase
      .from("raffles").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!r) return null;
    const [{ data: total }, { data: mine }] = await Promise.all([
      context.supabase.rpc("raffle_total", { _raffle: r.id }),
      context.supabase.from("raffle_tickets").select("ticket_number").eq("raffle_id", r.id).eq("user_id", context.userId).order("ticket_number"),
    ]);
    return {
      ...r,
      total: Number(total ?? 0),
      mine: (mine ?? []).map((t) => t.ticket_number),
      iWon: r.winner_user_id === context.userId,
    };
  });

export const buyRaffleTickets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ raffleId: z.string().uuid(), qty: z.number().int().min(1).max(10) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.rpc("buy_raffle_tickets", { _raffle: data.raffleId, _qty: data.qty });
    if (error) {
      if (error.message.includes("insufficient_funds")) throw new Error("No tienes suficientes IsaBot Coins.");
      if (error.message.includes("raffle_closed")) throw new Error("Este sorteo ya cerró.");
      throw new Error("No pude comprar los boletos.");
    }
    const r = (rows as Array<{ balance: number; tickets: number[] }>)?.[0];
    return { balance: r?.balance ?? 0, tickets: r?.tickets ?? [] };
  });

async function assertAdmin(ctx: { supabase: any; userId: string }) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (!data) throw new Error("Forbidden");
}

export const adminCreateRaffle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    title: z.string().trim().min(3).max(100),
    prize: z.string().trim().min(3).max(200),
    ticketCost: z.number().int().min(1).max(1000),
    endsAt: z.string().min(8),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("raffles").insert({
      title: data.title, prize: data.prize, ticket_cost: data.ticketCost, ends_at: new Date(data.endsAt).toISOString(),
    });
    if (error) throw new Error("No pude crear el sorteo");
    return { ok: true };
  });

export const adminDrawRaffle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ raffleId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: rows, error } = await context.supabase.rpc("draw_raffle", { _raffle: data.raffleId });
    if (error) throw new Error(error.message.includes("no_tickets") ? "Aún no hay boletos." : "No pude realizar el sorteo.");
    const w = (rows as Array<{ winner_user_id: string; winner_ticket: number }>)?.[0];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: p } = await supabaseAdmin.from("profiles").select("display_name, email").eq("id", w.winner_user_id).maybeSingle();
    return { ticket: w.winner_ticket, name: p?.display_name ?? "", email: p?.email ?? "" };
  });
