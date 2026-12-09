import { createServerFn } from "@tanstack/react-start";

/** Qué proveedores de IA tienen clave configurada (sin revelar las claves). */
export const getModelStatus = createServerFn({ method: "GET" }).handler(async () => ({
  google: Boolean(process.env.GOOGLE_AI_API_KEY),
  groq: Boolean(process.env.GROQ_API_KEY),
  openrouter: Boolean(process.env.OPENROUTER_API_KEY),
}));
