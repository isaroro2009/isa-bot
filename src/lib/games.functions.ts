import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { findInappropriate, KID_SAFE_MESSAGE } from "@/lib/content-filter";
import { GAME_GENRES, GAME_STYLES, GAME_LEVELS } from "@/lib/games";

const SYSTEM = `Eres el motor de la "Máquina de creación de videojuegos" de IsaHaven. Conviertes la descripción de una persona en un videojuego 2D jugable, completo y pulido, en UN solo archivo HTML.

Reglas técnicas (obligatorias, el juego corre en un iframe con sandbox="allow-scripts"):
- Devuelve un documento HTML completo (<!DOCTYPE html> … </html>) con todo el CSS y JavaScript en línea.
- Cero recursos externos: nada de CDNs, imágenes, fuentes, audio ni fetch. Dibuja todo con Canvas 2D (formas, trazos, degradados simples) o con caracteres de texto.
- No uses alert, confirm, prompt, localStorage, sessionStorage, cookies ni window.open: están bloqueados. Guarda el récord solo en memoria.
- Un <canvas> que ocupa toda la ventana, se redimensiona con la ventana y respeta devicePixelRatio. body sin márgenes ni scroll.
- Bucle con requestAnimationFrame y delta time limitado (máx. 1/30 s) para que la velocidad sea igual en cualquier pantalla.
- Estados claros: pantalla de inicio (título del juego + cómo jugar + "Toca o presiona Espacio para empezar"), juego, pausa (P o Escape) y fin de juego con puntaje, récord y opción de reiniciar.
- HUD legible con puntaje y vidas o tiempo, según el juego.
- Controles de teclado (flechas y WASD, Espacio para acción/saltar) Y controles táctiles en pantalla para celular (botones semitransparentes grandes, mínimo 56px, solo visibles en pantallas táctiles). Usa pointer events y evita el desplazamiento de la página al tocar.
- Llama a window.focus() al empezar y al hacer clic sobre el canvas para que el teclado funcione dentro del iframe.
- Sonido opcional con WebAudio (pitidos cortos generados por código), creado solo después del primer toque o tecla, con tecla M para silenciar.
- Dificultad que sube poco a poco; el juego tiene que poder ganarse o durar, no terminar en 3 segundos.
- Código ordenado y sin errores; nada de console.error esperado. Código compacto: máximo ~40 KB.

Reglas de contenido:
- Apto para niños y jóvenes: estilo caricatura, sin sangre, sin armas realistas, sin lenguaje ofensivo.
- Todos los textos del juego en el idioma en que escribe la persona (español por defecto).
- Respeta el género, el estilo visual y la dificultad que se piden. Si la descripción es corta, completa los detalles con buen criterio de diseño de juegos.

Si recibes "Código actual", aplica SOLO el cambio pedido, conserva todo lo que ya funcionaba y devuelve el archivo completo.

Respuesta JSON:
- "title": nombre corto y original del juego (máx. 40 caracteres).
- "summary": 1 o 2 frases en tono cercano explicando qué hiciste o qué cambiaste.
- "controls": cómo se juega, en una frase corta (teclado y táctil).
- "code": el HTML completo.`;

export const buildGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        prompt: z.string().trim().min(3).max(2000),
        code: z.string().max(150000),
        genre: z.enum(GAME_GENRES.map((g) => g.id) as [string, ...string[]]).optional(),
        style: z.enum(GAME_STYLES.map((s) => s.id) as [string, ...string[]]).optional(),
        level: z.enum(GAME_LEVELS.map((l) => l.id) as [string, ...string[]]).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    if (findInappropriate(data.prompt)) throw new Error(KID_SAFE_MESSAGE);
    const genre = GAME_GENRES.find((g) => g.id === data.genre);
    const style = GAME_STYLES.find((s) => s.id === data.style);
    const level = GAME_LEVELS.find((l) => l.id === data.level);
    const brief = [
      genre && `Género: ${genre.label} (${genre.hint}).`,
      style && `Estilo visual: ${style.label} (${style.hint}).`,
      level && `Dificultad: ${level.label}.`,
    ].filter(Boolean).join("\n");

    const { askJson } = await import("@/lib/ai/stream-json.server");
    const out = await askJson<{ title: string; summary: string; controls: string; code: string }>(
      [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `${data.code ? `Código actual:\n${data.code}\n\n` : ""}${brief ? `${brief}\n\n` : ""}${data.code ? "Cambio pedido" : "Descripción del juego"}: ${data.prompt}`,
        },
      ],
      {
        name: "game_build",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            summary: { type: "string" },
            controls: { type: "string" },
            code: { type: "string" },
          },
          required: ["title", "summary", "controls", "code"],
          additionalProperties: false,
        },
      },
    );
    const code = out.code.trim();
    if (!/<canvas|<html/i.test(code) || code.length < 200) throw new Error("El juego salió incompleto. Inténtalo de nuevo.");
    if (findInappropriate(`${out.title}\n${out.summary}`)) throw new Error(KID_SAFE_MESSAGE);
    return { title: out.title.slice(0, 60), summary: out.summary, controls: out.controls, code };
  });
