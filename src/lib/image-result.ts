export function imageFromResponse(value: unknown): string | null {
  const data = value as { data?: { b64_json?: string; url?: string }[]; choices?: { message?: { images?: { image_url?: { url?: string } }[] } }[] } | null;
  const image = data?.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? data?.data?.[0]?.url;
  if (image && /^(data:image\/|https:\/\/)/.test(image)) return image;
  const encoded = data?.data?.[0]?.b64_json;
  return encoded ? `data:image/png;base64,${encoded}` : null;
}

export function imageErrorMessage(value: unknown, status: number): string {
  const data = value as { message?: string; error?: { message?: string } } | null;
  return data?.message ?? data?.error?.message ?? `No se pudo generar la imagen (${status}).`;
}