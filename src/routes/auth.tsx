import { createFileRoute, useNavigate, Link } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { LanguageToggle } from '@/components/LanguageToggle';
import { LEGAL_VERSION, validateRegistration } from '@/lib/auth-rules';
import { clearStoredKey } from '@/lib/access-key';
import '../isabot.css';
export const Route = createFileRoute('/auth')({head:()=>({meta:[{title:'Acceso seguro — IsaHaven'},{name:'description',content:'Crea tu cuenta en IsaHaven con correo verificado y una frase clave personal.'},{property:'og:title',content:'Acceso seguro — IsaHaven'},{property:'og:description',content:'Tu espacio de IsaBot con acceso personal seguro.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),component:AuthPage});
function AuthPage(){
 const navigate=useNavigate();
 const [mode,setMode]=useState<'login'|'signup'|'recover'>('login');
 const [email,setEmail]=useState(''); const [name,setName]=useState(''); const [password,setPassword]=useState(''); const [confirmation,setConfirmation]=useState(''); const [accepted,setAccepted]=useState(false); const [visible,setVisible]=useState(false); const [loading,setLoading]=useState(false); const [error,setError]=useState(''); const [notice,setNotice]=useState('');
 useEffect(()=>{if(typeof window!=='undefined'&&new URLSearchParams(window.location.search).has('crear'))setMode('signup');},[]);
 useEffect(()=>{clearStoredKey();void supabase.auth.getUser().then(({data})=>{if(data.user)void navigate({to:'/'});});},[navigate]);
 async function submit(e:FormEvent){e.preventDefault();setError('');setNotice('');setLoading(true);
 try{
  if(mode==='recover'){
   const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:`${window.location.origin}/reset-password`});if(error)throw error;
   setNotice('Si existe una cuenta, recibirás un enlace para elegir tu nueva palabra clave. Revisa también Spam.');
  } else if(mode==='signup'){
   validateRegistration({name,password,confirmation,accepted});
   const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:`${window.location.origin}/auth`,data:{display_name:name.trim(),legal_accepted:true,terms_version:LEGAL_VERSION,privacy_version:LEGAL_VERSION}}});
   if(error)throw error;
   if(data.user && (data.user.identities?.length??0)===0){setMode('recover');setNotice('Ese correo ya tiene cuenta. Te pasamos a «Recuperar acceso»: pulsa «Enviar enlace seguro» y elige tu frase desde el correo.');return;}
   if(data.session)void navigate({to:'/bienvenida'});else setNotice('Revisa tu correo y confirma tu cuenta antes de iniciar sesión.');
  } else {
   const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error){setError(/confirm/i.test(error.message)?'Aún no confirmas tu correo. Abre el enlace que te enviamos (revisa Spam).':'Correo o frase clave incorrectos. Si nunca creaste tu frase o la olvidaste, usa «Recuperar acceso».');return;}void navigate({to:'/bienvenida'});
  }
 }catch(err){setError(friendlyAuthError(err));}finally{setLoading(false);}}
 return <div className="auth-page"><div className="auth-card"><div className="flex justify-end"><LanguageToggle/></div><div className="auth-header"><ShieldCheck className="mx-auto mb-3" size={36}/><h1 className="auth-title">{mode==='signup'?'Crea tu cuenta':mode==='recover'?'Recupera tu acceso':'Entra a IsaHaven'}</h1><p className="auth-sub">{mode==='recover'?'¿Usabas llave ISA? Recibe por correo un enlace para elegir tu palabra clave.':'Tu correo y una palabra o frase clave que solo tú conozcas.'}</p></div>
 <div className="auth-method-tabs">{([['login','Entrar'],['signup','Crear cuenta'],['recover','Recuperar acceso']] as const).map(([value,label])=><Button key={value} type="button" aria-pressed={mode===value} variant={mode===value?'default':'outline'} disabled={loading} onClick={()=>{setMode(value);setError('');setNotice('');}}>{label}</Button>)}</div>
 <form className="auth-form" onSubmit={submit}>{mode==='signup'&&<input aria-label="Nombre" className="auth-input" placeholder="Tu nombre" autoComplete="name" required minLength={2} value={name} onChange={e=>setName(e.target.value)}/>}
 <input aria-label="Correo" className="auth-input" type="email" placeholder="Tu correo" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/>
 {mode!=='recover'&&<><div className="flex items-center gap-2"><input aria-label="Palabra clave" className="auth-input min-w-0" type={visible?'text':'password'} placeholder="Palabra o frase clave" autoComplete={mode==='signup'?'new-password':'current-password'} required minLength={mode==='signup'?12:undefined} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/><Button size="icon" type="button" variant="ghost" aria-label={visible?'Ocultar palabra clave':'Mostrar palabra clave'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff/>:<Eye/>}</Button></div>{mode==='signup'&&<><p className="text-sm text-muted-foreground">Mínimo 12 caracteres; mejor una frase que no uses en otro sitio.</p><input aria-label="Repetir palabra clave" className="auth-input" type="password" placeholder="Repite tu palabra clave" autoComplete="new-password" required value={confirmation} onChange={e=>setConfirmation(e.target.value)}/><label className="flex items-start gap-3 text-sm leading-6"><input type="checkbox" required checked={accepted} onChange={e=>setAccepted(e.target.checked)} className="mt-1"/><span>Acepto la <Link to="/privacidad" target="_blank" className="underline">política de privacidad</Link> y los <Link to="/terminos" target="_blank" className="underline">términos y condiciones</Link>.</span></label></>}</>}
 {error&&<p role="alert" className="auth-alert auth-alert-error">{error}</p>}{notice&&<p role="status" className="auth-alert auth-alert-info">{notice}</p>}
 <Button type="submit" className="auth-submit-btn" disabled={loading||(mode==='signup'&&!accepted)}>{loading?'Un momento…':mode==='signup'?'Crear mi cuenta':mode==='recover'?'Enviar enlace seguro':'Entrar'}</Button></form><p className="auth-back"><Link to="/">Volver a IsaHaven</Link></p></div></div>;
}

function friendlyAuthError(err: unknown): string {
 const m = err instanceof Error ? err.message : '';
 if (/Debes|Escribe|Usa|coinciden/.test(m)) return m;
 if (/already|registered|exists/i.test(m)) return 'Ese correo ya tiene cuenta. Usa «Recuperar acceso» para crear tu frase clave.';
 if (/rate|limit|seconds|too many/i.test(m)) return 'Hiciste varios intentos seguidos. Espera un minuto y vuelve a intentarlo.';
 if (/weak|pwned|password/i.test(m)) return 'Esa frase es muy común o débil. Prueba con otra más personal de al menos 12 caracteres.';
 if (/email/i.test(m) && /invalid/i.test(m)) return 'Revisa que el correo esté bien escrito.';
 return m ? `No pudimos completar la solicitud: ${m}` : 'No pudimos completar la solicitud. Inténtalo de nuevo.';
}
