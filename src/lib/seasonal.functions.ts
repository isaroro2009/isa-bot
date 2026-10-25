import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
export const getSeasonalRequests = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data,error}=await context.supabase.from('seasonal_requests').select('id,kind,title,description').eq('user_id',context.userId);if(error)throw new Error('No pudimos cargar tus solicitudes.');return data;
});
export const saveSeasonalRequest = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((input:{kind:'costume'|'greeting';title:string;description:string;adult:boolean})=>{
 if(!['costume','greeting'].includes(input.kind))throw new Error('Solicitud no válida.');
 if(input.kind==='greeting'&&!input.adult)throw new Error('Un adulto responsable debe solicitar el saludo.');
 const title=input.title.trim(),description=input.description.trim();if(title.length<2||title.length>80||description.length<10||description.length>2000)throw new Error('Revisa el título y escribe al menos 10 caracteres de descripción.');return{kind:input.kind,title,description};
}).handler(async({context,data})=>{
 const {error}=await context.supabase.from('seasonal_requests').upsert({...data,user_id:context.userId},{onConflict:'user_id,kind'});if(error)throw new Error('No pudimos guardar tu solicitud.');return{ok:true};
});
