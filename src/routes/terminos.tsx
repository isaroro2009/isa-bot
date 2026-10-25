import { createFileRoute, Link } from '@tanstack/react-router';
import { LegalDocument } from '@/components/LegalDocument';
export const Route = createFileRoute('/terminos')({
 head:()=>({meta:[{title:'Términos y condiciones — IsaHaven'},{name:'description',content:'Términos y condiciones de IsaHaven e IsaBot.'},{property:'og:title',content:'Términos y condiciones — IsaHaven'},{property:'og:description',content:'Consulta las condiciones de IsaHaven.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <main className="mx-auto max-w-3xl px-6 py-12"><Link to="/auth" className="text-sm underline">Volver al acceso</Link><h1 className="my-8 text-3xl font-semibold">Términos y condiciones</h1><LegalDocument kind="terms" /></main>
});
