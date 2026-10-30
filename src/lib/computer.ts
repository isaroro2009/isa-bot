import { supabase } from '@/integrations/supabase/client';
import { getWorkContext } from '@/lib/work-context';

export type FolderGrant = { id: string; name: string };
export type LocalEntry = { name: string; path: string; directory: boolean };
export type ComputerAction = { type: 'click' | 'double_click'; x: number; y: number } | { type: 'type'; text: string } | { type: 'key'; key: string };
export type ComputerAPI = {
  version: number;
  chooseFolder: (projectId: string) => Promise<FolderGrant | null>;
  list: (grant: string, relative?: string) => Promise<LocalEntry[]>;
  read: (grant: string, relative: string) => Promise<string>;
  write: (grant: string, relative: string, text: string, expected: string | null) => Promise<boolean>;
  mkdir: (grant: string, relative: string) => Promise<boolean>;
  rename: (grant: string, from: string, to: string) => Promise<boolean>;
  trash: (grant: string, relative: string) => Promise<boolean>;
  revoke: (grant: string) => Promise<void>;
  revokeAll: () => Promise<void>;
  openApp: () => Promise<boolean>;
  beginControl: () => Promise<string>;
  capture: (session: string) => Promise<{ image: string; width: number; height: number }>;
  act: (session: string, action: ComputerAction) => Promise<boolean>;
  stop: () => Promise<void>;
};
declare global { interface Window { isaComputer?: ComputerAPI } }
export function computer() { return typeof window === 'undefined' ? undefined : window.isaComputer; }
const folders = new Map<string, FolderGrant>();
export function projectFolder(id: string) { return folders.get(id); }
export async function linkFolder(id: string) {
  const api = computer(); if (!api) throw new Error('Necesitas la nueva versión de PC con acceso local; la descarga actual aún no lo incluye.');
  const picked = await api.chooseFolder(id);
  if (picked) { const previous = folders.get(id); if (previous) await api.revoke(previous.id); folders.set(id, picked); }
  return picked;
}
export async function unlinkFolder(id: string) { const grant = folders.get(id); if (grant) await computer()?.revoke(grant.id); folders.delete(id); }
export async function revokeComputer() { folders.clear(); await computer()?.revokeAll(); }
export async function askComputer(mensaje: string, signal: AbortSignal, imagen?: string) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Inicia sesión para usar IsaBot');
  const base = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';
  const response = await fetch(`${base}/api/chat`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ mensaje, imagen, contexto: getWorkContext(), personalidad: 'profesional', historial: [] }) });
  const result = await response.json();
  if (!response.ok || result.tipo === 'imagen' || typeof result.respuesta !== 'string') throw new Error(result.respuesta || 'IsaBot no pudo preparar esta acción');
  return result.respuesta as string;
}
export function parseComputerJSON(text: string): unknown {
  const clean = text.trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
  return JSON.parse(clean);
}