import type { VercelRequest, VercelResponse } from "@vercel/node";

const URL = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const lista = await fetch(`${URL}/rest/v1/vem_guias?estado=eq.publicado&select=slug,actualizado_at`, {
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}` },
  }).then((r) => r.json()).catch(() => []);
  const urls = Array.isArray(lista) ? lista : [];
  const cuerpo = urls.map((g) => `  <url><loc>https://vistoenmaps.com/guias/${g.slug}</loc>${typeof g.actualizado_at === "string" ? `<lastmod>${g.actualizado_at.slice(0, 10)}</lastmod>` : ""}</url>`).join("\n");
  res.setHeader("content-type", "application/xml; charset=utf-8");
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${cuerpo}\n</urlset>\n`);
}
