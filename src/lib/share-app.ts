import { toast } from "sonner";

export async function shareAppLink(id: string, title: string) {
  const url = `${window.location.origin}/apps/${id}`;
  if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* cancelado */ } }
  await navigator.clipboard.writeText(url); toast.success("Enlace copiado");
}

