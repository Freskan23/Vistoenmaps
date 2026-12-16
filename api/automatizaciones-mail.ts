import {randomUUID} from "node:crypto";
import {authenticatedWorker,processOne,renderMail,sendMail,type MailJob} from "../shared/vem-mail";
import {mailAdmin} from "../shared/vem-mail-admin";
export const maxDuration=60;
export default async function handler(req:any,res:any){res.setHeader("Cache-Control","no-store");try{
 const token=String(req.headers.authorization||"").replace(/^Bearer\s+/i,"");
 if(req.method==="POST"&&authenticatedWorker(token)){
 if(!process.env.RESEND_API_KEY)return res.status(503).json({error:"Correo no configurado"});
 const results=[];const start=Date.now();for(let i=0;i<8&&Date.now()-start<35000;i++){const r=await processOne();if(!r)break;results.push(r.estado)}return res.status(200).json({procesados:results.length,estados:results});
 }
 if(req.method!=="POST")return res.status(405).json({error:"Método no permitido"});
 const admin=await mailAdmin(req.headers.authorization);if(!admin)return res.status(403).json({error:"No autorizado"});
 const tipo=String(req.body?.tipo||"");const {data:regla,error}=await admin.client.from("vem_mail_reglas").select("clave,asunto,mensaje,comercial").eq("clave",tipo).maybeSingle();if(error||!regla)return res.status(404).json({error:"Plantilla no encontrada"});
 const job:MailJob={id:randomUUID(),tipo,email:admin.user.email||"",datos:{nombre:"Tu negocio de ejemplo",motivo:"Revisa los datos de tu solicitud.",ruta:"/dashboard",fin:"31/12/2027",usuario:admin.user.id},asunto:regla.asunto,mensaje:regla.mensaje,comercial:regla.comercial};
 if(req.body?.accion==="preview")return res.status(200).json({html:renderMail(job,true).html});
 if(req.body?.accion!=="test"||!admin.user.email_confirmed_at||!admin.user.email)return res.status(400).json({error:"Acción no permitida"});
 const r=await sendMail(job,true);return res.status(r.ok?200:502).json({ok:r.ok,error:r.ok?undefined:"Resend rechazó la prueba (HTTP "+r.status+")."});
 }catch{return res.status(503).json({error:"No se ha podido completar la operación."})}}
