/** Instrucciones del proyecto activo + skills activas que viajan con cada mensaje a IsaBot. */
let ACTIVE = "";
export function setWorkContext(text: string) { ACTIVE = text.slice(0, 12000); }
export function getWorkContext() { return ACTIVE; }
