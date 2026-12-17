import type { VercelRequest, VercelResponse } from "@vercel/node";

const URL = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const slug = String(req.query.slug || "");
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) return res.status(404).end();
  const lista = await fetch(`${URL}/rest/v1/vem_guias?slug=eq.${slug}&estado=eq.publicado&select=titulo,entradilla,cuerpo,sector,ciudad,fichas,actualizado_at`, {
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}` },
  }).then((r) => r.json()).catch(() => []);
  const guia = Array.isArray(lista) ? lista[0] : null;
  if (!guia) return res.status(404).send("Guía no encontrada");
  const fichas = Array.isArray(guia.fichas) ? guia.fichas : [];
  const parrafos = String(guia.cuerpo || "").split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("");
  const enlaces = fichas.map((f: { nombre?: string; slug?: string; categoria_slug?: string; ciudad_slug?: string; barrio_slug?: string; destacado?: boolean; fotos?: string[] }) => {
    const href = `/${f.categoria_slug}/${f.ciudad_slug}/${f.barrio_slug || "centro"}/${f.slug}`;
    const foto = Array.isArray(f.fotos) && typeof f.fotos[0] === "string" ? `<img src="${esc(f.fotos[0])}" alt="" width="320" height="200" loading="lazy">` : "";
    return `<li>${foto}<a href="${esc(href)}">${esc(f.nombre || "")}</a>${f.destacado ? " · destacado" : ""}</li>`;
  }).join("");
  const canon = `https://vistoenmaps.com/guias/${slug}`;
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: guia.titulo, description: guia.entradilla, dateModified: guia.actualizado_at, mainEntityOfPage: canon };
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(guia.titulo)} | Visto en Maps</title><meta name="description" content="${esc(guia.entradilla)}"><link rel="canonical" href="${canon}"><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body><main><p><a href="/${esc(guia.sector)}/${esc(guia.ciudad)}">${esc(guia.sector)} en ${esc(guia.ciudad)}</a></p><h1>${esc(guia.titulo)}</h1><p>${esc(guia.entradilla)}</p>${parrafos}<h2>Fichas</h2><ul>${enlaces}</ul></main></body></html>`;
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.setHeader("cache-control", "public, max-age=300");
  res.status(200).send(html);
}
