import { createFileRoute, Link } from '@tanstack/react-router';
import { LegalDocument } from '@/components/LegalDocument';
export const Route = createFileRoute('/privacidad')({
 head:()=>({meta:[{title:'Política de privacidad — IsaHaven'},{name:'description',content:'Política de privacidad de IsaHaven e IsaBot.'},{property:'og:title',content:'Política de privacidad — IsaHaven'},{property:'og:description',content:'Consulta las condiciones de IsaHaven.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <main className="mx-auto max-w-3xl px-6 py-12"><Link to="/auth" className="text-sm underline">Volver al acceso</Link><h1 className="my-8 text-3xl font-semibold">Política de privacidad</h1><LegalDocument kind="privacy" /></main>
});
