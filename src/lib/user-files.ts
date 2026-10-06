import { supabase } from "@/integrations/supabase/client";

export const FILES_BUCKET = "isahaven-files";

/** Uploads any file (any size up to the project limit) to the signed-in user's private folder. */
export async function uploadUserFile(file: File, folder: string): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Inicia sesión para subir archivos.");
  const safe = file.name.replace(/[^\w.-]+/g, "_").slice(-120) || "archivo";
  const path = `${data.user.id}/${folder}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from(FILES_BUCKET).upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
  if (error) throw new Error(`No se pudo subir el archivo: ${error.message}`);
  return path;
}

export async function signedFileUrl(path: string, download?: string): Promise<string> {
  const { data, error } = await supabase.storage.from(FILES_BUCKET).createSignedUrl(path, 3600, download ? { download } : undefined);
  if (error || !data) throw new Error("No se pudo abrir el archivo.");
  return data.signedUrl;
}

export async function removeUserFile(path: string) {
  await supabase.storage.from(FILES_BUCKET).remove([path]);
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}
