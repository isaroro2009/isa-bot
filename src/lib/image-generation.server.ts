import { imageFromResponse, imageErrorMessage } from "./image-result";

/** Shared legacy image protocol, retained for the current Gemini model. */
export async function generateIsaImage(prompt: string, reference?: string) {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { image: null, error: "La generación de imágenes no está configurada.", status: 500 };
  try {
    const content = reference ? [{ type: "text", text: prompt.slice(0, 1500) }, { type: "image_url", image_url: { url: reference } }] : prompt.slice(0, 1500);
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": key },
      body: JSON.stringify({ model: "google/gemini-3-pro-image", modalities: ["image", "text"], messages: [{ role: "user", content }] }),
    });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) return { image: null, error: imageErrorMessage(result, response.status), status: response.status };
    const image = imageFromResponse(result);
    return image ? { image, error: null, status: 200 } : { image: null, error: imageErrorMessage(result, 502), status: 502 };
  } catch {
    return { image: null, error: "No se pudo completar la conexión de imágenes. Tu texto sigue guardado.", status: 502 };
  }
}