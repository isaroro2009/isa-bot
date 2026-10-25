import { createServerFn } from '@tanstack/react-start';
// Retired: never change credentials based on an unverified email or access key.
const retired = () => { throw new Error('El acceso con llave fue retirado. Recupera tu acceso mediante el enlace enviado a tu correo.'); };
export function normalizeKey(raw: string) {
 const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^ISA/, '');
 return clean.length === 8 ? `ISA-${clean.slice(0,4)}-${clean.slice(4)}` : null;
}
export const registerWithKey = createServerFn({ method:'POST' }).inputValidator((input:{email:string;name?:string})=>input).handler(retired);
export const recoverKey = createServerFn({ method:'POST' }).inputValidator((input:{email:string})=>input).handler(retired);
export const loginWithKey = createServerFn({ method:'POST' }).inputValidator((input:{key:string})=>input).handler(retired);
