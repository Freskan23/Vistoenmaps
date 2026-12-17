// Self-contained Vercel runtime; canonical renderer in shared/vem-mail.ts.
import {createHmac,timingSafeEqual} from "node:crypto";
const PLANTILLA = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>¡Ya formas parte de Visto en Maps!</title></head><body style="margin:0;padding:0;background:#edf2f6;font-family:Arial,Helvetica,sans-serif;color:#102d43;-webkit-text-size-adjust:100%;"><div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">Tu solicitud ha sido aprobada. Descubre tu ficha y comparte tu negocio.</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#edf2f6;"><tr><td align="center" style="padding:24px 12px;"><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #dfe7ed;border-radius:20px;overflow:hidden;"><tr><td align="center" style="padding:19px 22px;background:#ffffff;"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="padding-right:10px;"><img src="https://vistoenmaps.com/logo-pin.png" width="36" alt="" style="display:block;width:36px;height:auto;border:0;"></td><td style="font-size:27px;font-weight:900;letter-spacing:-1px;color:#102d43;white-space:nowrap;">Visto en <span style="color:#f58210;">Maps</span></td></tr></table></td></tr><tr><td align="center" style="padding:32px 24px 34px;background:#102e45;color:#ffffff;border-top:4px solid #ff8a00;"><table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center"><tr><td align="center" width="56" height="56" style="background:#ff9b23;border-radius:50%;font-size:34px;font-weight:bold;color:#102e45;">&#10003;</td></tr></table><p style="font-size:11px;font-weight:bold;letter-spacing:2px;color:#ffc47b;margin:18px 0 10px;">SOLICITUD APROBADA</p><h1 style="font-size:32px;line-height:1.13;letter-spacing:-1px;margin:0;font-weight:800;color:#ffffff;">¡Ya formas parte de<br><span style="color:#ffac41;">Visto en Maps!</span></h1><p style="font-size:15px;line-height:1.5;color:#d9e8f1;margin:15px 0 0;">Tu negocio tiene un nuevo escaparate digital.</p></td></tr><tr><td style="padding:28px 25px 24px;"><p style="font-size:17px;font-weight:bold;margin:0 0 12px;">¡Enhorabuena, equipo de Tu negocio!</p><p style="font-size:15px;line-height:1.65;color:#40576a;margin:0 0 20px;">Hemos aprobado tu solicitud de alta. Tu negocio ya forma parte de nuestro directorio de negocios locales de España, donde las personas pueden descubrir profesionales y contactar directamente con ellos.</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f7fa;border:1px solid #dce7ef;border-radius:14px;"><tr><td width="5" bgcolor="#ff8a00" style="width:5px;">&nbsp;</td><td style="padding:17px;"><p style="margin:0 0 7px;font-size:11px;font-weight:bold;color:#526b7d;letter-spacing:1px;">TU FICHA EN EL DIRECTORIO</p><p style="font-size:21px;font-weight:bold;line-height:1.25;margin:0 0 8px;color:#102d43;">Tu negocio</p><p style="margin:0;font-size:13px;font-weight:bold;color:#176a49;">&#10003; Alta aprobada</p></td></tr></table><table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:24px auto 10px;"><tr><td align="center" bgcolor="#ff8a00" style="border-radius:11px;"><a href="https://vistoenmaps.com/" style="display:inline-block;padding:15px 28px;color:#102e45;text-decoration:none;font-size:16px;font-weight:800;">Ver mi ficha &rarr;</a></td></tr></table><p style="text-align:center;margin:0;font-size:12px;color:#64788a;">Comparte tu ficha con tus clientes.</p></td></tr><tr><td style="padding:6px 25px 25px;"><h2 style="font-size:20px;letter-spacing:-.3px;color:#102d43;margin:0 0 14px;">Saca partido a tu presencia</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td valign="top" width="32" style="padding:0 8px 14px 0;color:#e67300;font-weight:bold;font-size:20px;">01</td><td valign="top" style="padding:0 0 14px;"><strong style="font-size:15px;">Revisa tus datos</strong><p style="margin:4px 0 0;line-height:1.5;font-size:14px;color:#40576a;">Comprueba que tu información de contacto y tus servicios sean correctos.</p></td></tr><tr><td valign="top" style="padding:0 8px 14px 0;color:#e67300;font-weight:bold;font-size:20px;">02</td><td valign="top" style="padding:0 0 14px;"><strong style="font-size:15px;">Comparte tu negocio</strong><p style="margin:4px 0 0;line-height:1.5;font-size:14px;color:#40576a;">Difunde el enlace de tu ficha entre tus clientes y en tus redes.</p></td></tr><tr><td valign="top" style="padding:0 8px 0 0;color:#e67300;font-weight:bold;font-size:20px;">03</td><td valign="top"><strong style="font-size:15px;">Recibe opiniones reales</strong><p style="margin:4px 0 0;line-height:1.5;font-size:14px;color:#40576a;">Invita a tus clientes a compartir su experiencia, positiva o negativa, en Visto en Maps.</p></td></tr></table></td></tr><tr><td style="padding:22px 25px;background:#f4f8fa;border-top:1px solid #e1e9ee;"><p style="margin:0 0 7px;font-size:15px;font-weight:bold;color:#102d43;">¿Necesitas ayuda con tu ficha?</p><p style="margin:0;line-height:1.6;font-size:14px;color:#40576a;">Estamos aquí para ayudarte. <a href="https://vistoenmaps.com/contacto" style="font-weight:bold;color:#9b4800;">Contacta con nuestro equipo</a>.</p><p style="margin:18px 0 0;font-size:14px;color:#102d43;">¡Bienvenido!<br><strong>El equipo de Visto en Maps</strong></p></td></tr><tr><td align="center" style="background:#102e45;padding:21px 20px;color:#c8dce8;"><a href="https://vistoenmaps.com" style="font-size:15px;font-weight:bold;text-decoration:none;color:#ffad43;">vistoenmaps.com</a><p style="font-size:11px;line-height:1.55;margin:9px 0 0;">Recibes este mensaje porque solicitaste el alta de tu negocio.<br><a href="https://vistoenmaps.com/privacidad" style="color:#c8dce8;text-decoration:underline;">Política de privacidad</a> &nbsp;·&nbsp; <a href="https://vistoenmaps.com/contacto" style="color:#c8dce8;text-decoration:underline;">Contacto</a></p></td></tr></table></td></tr></table></body></html>`;

export const sender="Visto en Maps <hola@vistoenmaps.com>";
const root="https://vistoenmaps.com";
export type MailJob={id:string;tipo:string;email:string;datos:Record<string,unknown>;asunto:string;mensaje:string;comercial:boolean;intentos?:number};
const escMail=(x:unknown)=>String(x??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const fill=(s:string,d:Record<string,unknown>)=>s.replace(/\{\{(nombre|motivo|fin)\}\}/g,(_,k)=>String(d[k]??"").slice(0,500));
export function authenticatedWorker(token:string){const key=process.env.VEM_MAIL_WORKER_SECRET||"";return !!key&&token.length===key.length&&timingSafeEqual(Buffer.from(token),Buffer.from(key))}
export async function workerRpc(name:string,body:Record<string,unknown>={}){
 const key=process.env.VEM_MAIL_WORKER_SECRET,base=process.env.VITE_SUPABASE_URL,anon=process.env.VITE_SUPABASE_ANON_KEY;
 if(!key||!base||!anon)throw Error("Correo no configurado");
 const response=await fetch(base+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:anon,"x-vem-mail-worker":key,"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(6000)});
 if(!response.ok)throw Error("RPC "+response.status);return response.json();
}
export function optOutLink(uid:unknown){if(typeof uid!=="string"||!uid.match(/^[a-f0-9-]{36}$/i)||!process.env.VEM_MAIL_WORKER_SECRET)return root+"/dashboard#preferencias-correo";const mac=createHmac("sha256",process.env.VEM_MAIL_WORKER_SECRET).update("baja:"+uid).digest("hex");return root+"/api/baja-correo?u="+uid+"&s="+mac;}
export function validOptOut(uid:string,signature:string){if(!/^[a-f0-9-]{36}$/i.test(uid)||!/^[a-f0-9]{64}$/.test(signature)||!process.env.VEM_MAIL_WORKER_SECRET)return false;const mac=createHmac("sha256",process.env.VEM_MAIL_WORKER_SECRET).update("baja:"+uid).digest("hex");return timingSafeEqual(Buffer.from(signature),Buffer.from(mac));}
export function renderMail(job:MailJob,test=false){
 const name=String(job.datos.nombre||"tu negocio").slice(0,150),subject=(test?"[PRUEBA] ":"")+fill(job.asunto,job.datos).replace(/[\r\n]/g," ").slice(0,180),message=fill(job.mensaje,job.datos);
 const path=typeof job.datos.ruta==="string"&&/^\/(?!\/)[a-z0-9\-\/]*$/.test(job.datos.ruta)?job.datos.ruta:"/dashboard";
 const url=root+path,settings=root+"/dashboard#preferencias-correo",optout=job.comercial?optOutLink(job.datos.usuario):settings;
 
 const text=subject+"\n\n"+message+"\n\n"+url+"\n\nVisto en Maps\n"+(job.comercial?"Dar de baja comunicaciones comerciales: "+optout:"Ayuda: "+root+"/contacto");
 let html:string;
 if(job.tipo==="aprobacion"){
 html=PLANTILLA.replace("equipo de Tu negocio",()=> "equipo de "+escMail(name)).replace(">Tu negocio<",()=>">"+escMail(name)+"<").replace('href="https://vistoenmaps.com/"',()=> 'href="'+escMail(url)+'"').replace("Hemos aprobado tu solicitud de alta. Tu negocio ya forma parte de nuestro directorio de negocios locales de España, donde las personas pueden descubrir profesionales y contactar directamente con ellos.",()=>escMail(message)).replace("<title>¡Ya formas parte de Visto en Maps!</title>",()=>"<title>"+escMail(subject)+"</title>");
 if(test)html=html.replace("<body ",'<body ').replace("<tr><td align=\"center\" style=\"padding:19px",'<tr><td align="center" style="padding:19px');
 }else{
 const action=job.tipo==="publicidad_oferta"?"Ver opciones de publicidad":job.tipo==="lead_cliente"?"Contactar con el equipo":job.tipo.includes("anuncio")||job.tipo.includes("renovacion")?"Consultar publicidad":job.tipo==="nueva_resena"||job.tipo==="primeras_resenas"?"Ver mi ficha":"Acceder a mi panel";
 html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escMail(subject)}</title></head><body style="margin:0;background:#edf2f6;font-family:Arial,Helvetica,sans-serif;color:#102d43;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px;"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #dfe7ed;border-radius:20px;overflow:hidden;"><tr><td align="center" style="padding:20px;"><table role="presentation"><tr><td><img src="https://vistoenmaps.com/logo-pin.png" width="36" alt="" style="display:block;border:0;"></td><td style="padding-left:10px;font-size:27px;font-weight:900;color:#102d43;">Visto en <span style="color:#f58210;">Maps</span></td></tr></table></td></tr><tr><td style="padding:30px 25px;background:#102e45;border-top:4px solid #ff8a00;color:white;"><p style="font-size:11px;letter-spacing:2px;color:#ffba64;font-weight:bold;">${test?"PRUEBA DE DISEÑO":"VISTO EN MAPS · NOTIFICACIÓN"}</p><h1 style="margin:0;font-size:29px;line-height:1.15;">${escMail(subject)}</h1></td></tr><tr><td style="padding:28px 25px;"><p style="font-size:17px;font-weight:bold;">Hola, ${escMail(name)}</p><p style="line-height:1.7;color:#40576a;font-size:15px;white-space:pre-wrap;">${escMail(message)}</p><table role="presentation" align="center" cellspacing="0" cellpadding="0" style="margin:25px auto;"><tr><td bgcolor="#ff8a00" style="border-radius:11px;"><a href="${escMail(url)}" style="display:inline-block;padding:15px 25px;color:#102e45;font-size:15px;font-weight:bold;text-decoration:none;">${escMail(action)} →</a></td></tr></table><p style="font-size:14px;line-height:1.6;color:#40576a;">¿Necesitas ayuda? <a href="https://vistoenmaps.com/contacto" style="color:#9b4800;font-weight:bold;">Contacta con nuestro equipo</a>.</p><p style="font-size:14px;">Un saludo,<br><strong>El equipo de Visto en Maps</strong></p></td></tr><tr><td align="center" style="padding:22px;background:#102e45;color:#d9e8f1;font-size:11px;line-height:1.65;"><a href="https://vistoenmaps.com" style="color:#ffac41;font-size:15px;font-weight:bold;">vistoenmaps.com</a><p>${job.comercial?"Recibes este correo porque has aceptado comunicaciones comerciales.":"Recibes este correo en relación con tu solicitud o servicio en Visto en Maps."}</p><a href="${escMail(optout)}" style="color:#d9e8f1;">${job.comercial?"Cancelar comunicaciones comerciales":"Preferencias de correo"}</a> · <a href="https://vistoenmaps.com/privacidad" style="color:#d9e8f1;">Privacidad</a></td></tr></table></td></tr></table></body></html>`;
 }
 const headers=job.comercial&&!test?{"List-Unsubscribe":"<"+optout+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"}:undefined;
 return {from:sender,to:[job.email],subject,html,text,headers};
}
export async function sendMail(job:MailJob,test=false){
 if(!process.env.RESEND_API_KEY)throw Error("Resend no configurado");
 const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+process.env.RESEND_API_KEY,"Idempotency-Key":"vem-"+(test?"test":"mail")+"/"+job.id},body:JSON.stringify(renderMail(job,test)),signal:AbortSignal.timeout(10000)});
 const result=await r.json().catch(()=>({}));return {ok:r.ok&&typeof result.id==="string",id:typeof result.id==="string"?result.id:null,status:r.status};
}
export async function processOne(id:string|null=null){
 const job=await workerRpc("vem_mail_tomar",{p_id:id}) as MailJob|null;
 if(!job)return null;
 try{const r=await sendMail(job);const estado=r.ok?"enviado":[400,401,403,404,422,429].includes(r.status)?"error":"incierto";
 const saved=await workerRpc("vem_mail_terminar",{p_id:job.id,p_estado:estado,p_resend:r.id,p_error:r.ok?null:"Resend HTTP "+r.status});return {id:job.id,estado:saved===true?estado:"incierto"};
 }catch{await workerRpc("vem_mail_terminar",{p_id:job.id,p_estado:"incierto",p_resend:null,p_error:"Respuesta del proveedor no confirmada"}).catch(()=>{});return {id:job.id,estado:"incierto"};}
}

import {randomUUID} from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";

/**
 * Envio del formulario de contacto.
 *
 * ANTES (y por que se hizo esto): el formulario no enviaba NADA. Montaba un
 * `mailto:` y abria el programa de correo del visitante con el texto dentro.
 * Eso falla casi siempre: en el movil abre una app sin configurar, en el
 * ordenador abre Outlook aunque la persona use Gmail en el navegador, y si no
 * hay cliente de correo no pasa nada de nada. Resultado: mensajes perdidos y
 * sensacion de web rota. Edu: "el formulario no funciona, se abre un mail de
 * mierda".
 *
 * AHORA: el mensaje se envia de verdad desde el servidor con Resend (la clave
 * RESEND_API_KEY ya estaba configurada en Vercel para otro aviso).
 *
 * Ademas:
 *  - Se responde al visitante con una copia, para que sepa que ha llegado.
 *  - `reply_to` apunta a quien escribe: contestar es darle a Responder.
 *  - Limite por IP para que no lo usen de buzon de spam.
 *  - Trampa anti-robots (campo oculto): si viene relleno, se descarta en
 *    silencio y el robot cree que ha funcionado.
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const DESTINO = "eduardo.laborda.triguero@gmail.com";
const REMITENTE = "Visto en Maps <hola@vistoenmaps.com>";

const ORIGENES = [
  "https://vistoenmaps.com",
  "https://www.vistoenmaps.com",
  "https://vistoenmaps.vercel.app",
  "http://localhost:5173",
];

/** Control de envios por IP (la funcion vive un rato, basta para frenar spam). */
const ultimos = new Map<string, number[]>();
const VENTANA = 10 * 60 * 1000; // 10 minutos
const MAXIMO = 3; // 3 mensajes por IP en esa ventana

function esc(s: unknown) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function demasiados(ip: string) {
  const ahora = Date.now();
  const previos = (ultimos.get(ip) || []).filter((t) => ahora - t < VENTANA);
  if (previos.length >= MAXIMO) return true;
  previos.push(ahora);
  ultimos.set(ip, previos);
  return false;
}

async function enviar(payload: Record<string, unknown>) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });
  const datos = await r.json().catch(() => ({}));
  return { ok: r.ok, datos };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const origin = (req.headers.origin as string) || "";
  if (ORIGENES.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  if (!RESEND_API_KEY) {
    console.error("[contacto] falta RESEND_API_KEY");
    return res.status(500).json({
      error: "El envío no está disponible ahora mismo. Vuelve a intentarlo en unos minutos.",
    });
  }

  const { nombre, email, asunto, mensaje, empresa, pagina, referrer, utm_source, utm_medium, utm_campaign, tipo, consentimiento } = (req.body || {}) as Record<string, unknown>;

  if (tipo === "presupuesto" && consentimiento !== true) {
    return res.status(400).json({ error: "Debes autorizar la gestión de la solicitud." });
  }

  // Trampa anti-robots: campo oculto que una persona nunca rellena.
  if (empresa) {
    return res.status(200).json({ ok: true });
  }

  if (typeof nombre !== "string" || typeof email !== "string" || typeof mensaje !== "string" || !nombre.trim() || !email.trim() || !mensaje.trim()) {
    return res.status(400).json({ error: "Faltan datos: nombre, email y mensaje son obligatorios." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({ error: "Ese correo no parece válido." });
  }
  if (mensaje.length > 5000 || nombre.length > 120) {
    return res.status(400).json({ error: "El mensaje es demasiado largo." });
  }

  const ip =
    (req.headers["x-forwarded-for"] as string || "").split(",")[0].trim() ||
    (req.socket as any)?.remoteAddress ||
    "desconocida";
  if (demasiados(ip)) {
    return res.status(429).json({
      error: "Has enviado varios mensajes seguidos. Prueba dentro de un rato.",
    });
  }

  const tema = (tipo === "presupuesto" ? "LEAD · " : "") + (typeof asunto === "string" ? asunto.replace(/[\r\n]/g, " ").slice(0, 180) : "Consulta desde la web");

  try {
    // 1. Aviso a Edu. reply_to = quien escribe, para contestar directamente.
    const aviso = await enviar({
      from: REMITENTE,
      to: [DESTINO],
      reply_to: email,
      subject: `[Visto en Maps] ${tema} — ${nombre}`,
      html: `
        <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;max-width:640px;margin:0 auto;color:#111">
          <h2 style="margin:0 0 4px">Nuevo mensaje desde vistoenmaps.com</h2>
          <p style="margin:0 0 20px;color:#666;font-size:14px">Responde a este correo y le llegará directamente.</p>
          <table style="width:100%;border-collapse:collapse;background:#f7f7f5;border-radius:10px">
            <tr><td style="padding:12px 16px;color:#666;width:90px">Nombre</td><td style="padding:12px 16px;font-weight:600">${esc(nombre)}</td></tr>
            <tr><td style="padding:12px 16px;color:#666">Correo</td><td style="padding:12px 16px"><a href="mailto:${esc(email)}">${esc(email)}</a></td></tr>
            <tr><td style="padding:12px 16px;color:#666">Asunto</td><td style="padding:12px 16px">${esc(tema)}</td></tr>
            <tr><td style="padding:12px 16px;color:#666">Página</td><td style="padding:12px 16px">${esc(pagina || "—")}</td></tr>
            <tr><td style="padding:12px 16px;color:#666">Procedencia</td><td style="padding:12px 16px">${esc(referrer || "—")}</td></tr>
            <tr><td style="padding:12px 16px;color:#666">utm_source</td><td style="padding:12px 16px">${esc(utm_source || "—")}</td></tr>
            <tr><td style="padding:12px 16px;color:#666">utm_medium</td><td style="padding:12px 16px">${esc(utm_medium || "—")}</td></tr>
            <tr><td style="padding:12px 16px;color:#666">utm_campaign</td><td style="padding:12px 16px">${esc(utm_campaign || "—")}</td></tr>
          </table>
          <div style="margin-top:20px;padding:16px;border-left:3px solid #e07b39;background:#fff">
            <p style="margin:0;white-space:pre-wrap;line-height:1.6">${esc(mensaje)}</p>
          </div>
          <p style="margin-top:24px;color:#999;font-size:12px">Recibido el ${new Date().toLocaleString("es-ES", { timeZone: "Europe/Madrid" })}</p>
        </div>`,
    });

    if (!aviso.ok) {
      console.error("[contacto] Resend rechazo el aviso:", aviso.datos);
      return res.status(502).json({
        error: "No hemos podido enviar el mensaje. Inténtalo dentro de un par de minutos.",
      });
    }

    if(tipo==='presupuesto'){
      try{const regla=await workerRpc('vem_mail_regla_cliente');if(regla?.activo){const confirmacion=await sendMail({id:randomUUID(),tipo:'lead_cliente',email,datos:{nombre,ruta:'/contacto'},asunto:regla.asunto,mensaje:regla.mensaje,comercial:false});if(!confirmacion.ok)console.error('[contacto] confirmacion presupuesto HTTP',confirmacion.status);}}catch{console.error('[contacto] confirmacion presupuesto no disponible');}
      return res.status(200).json({ok:true});
    }
    // 2. Copia para quien escribe: saber que ha llegado da tranquilidad.
    //    Si esto falla no se avisa: el mensaje importante ya ha salido.
    enviar({
      from: REMITENTE,
      to: [email],
      subject: "Hemos recibido tu mensaje — Visto en Maps",
      html: `
        <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;color:#111">
          <h2 style="margin:0 0 8px">Gracias, ${esc(nombre.split(" ")[0])}</h2>
          <p style="line-height:1.6;color:#333">${tipo === "presupuesto" ? "Hemos recibido tu solicitud de presupuesto. Nuestro equipo se pondrá en contacto contigo para gestionarla." : "Tenemos tu mensaje y te contestamos lo antes posible, normalmente en menos de 48 horas."}</p>
          <div style="margin:20px 0;padding:16px;background:#f7f7f5;border-radius:10px">
            <p style="margin:0 0 6px;color:#666;font-size:13px">Esto es lo que nos has escrito:</p>
            <p style="margin:0;white-space:pre-wrap;line-height:1.6">${esc(mensaje)}</p>
          </div>
          <p style="color:#666;font-size:13px;line-height:1.6">Si era para corregir datos de un negocio, dinos el nombre y la dirección y lo resolvemos.</p>
          <p style="margin-top:24px;font-size:13px"><a href="https://vistoenmaps.com" style="color:#e07b39">vistoenmaps.com</a></p>
        </div>`,
    }).catch(() => {});

    return res.status(200).json({ ok: true });
  } catch (e: any) {
    console.error("[contacto] fallo:", e?.message);
    return res.status(500).json({
      error: "Algo ha fallado al enviar. Inténtalo de nuevo en unos minutos.",
    });
  }
}
