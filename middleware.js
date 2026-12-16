const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";

export const config = {
  matcher: ["/404", "/404/", "/:categoria/:ciudad/:barrio/:negocio"],
};

async function pagina404(request) {
  const pagina = await fetch(new URL("/404.html", request.url), {
    headers: { "x-vem-probe": "1" },
  });
  const cuerpo = await pagina.arrayBuffer();
  return new Response(cuerpo, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, follow",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
}

/** /404 responde 404. Una alta aprobada que aún no está en el HTML estático se pinta igual. */
export default async function middleware(request) {
  const url = new URL(request.url);
  if (request.headers.get("x-vem-probe") === "1") return;
  if (url.pathname === "/404" || url.pathname === "/404/") return pagina404(request);

  const partes = url.pathname.split("/").filter(Boolean);
  if (partes.length !== 4) return;

  const estatica = await fetch(url.origin + url.pathname, {
    method: "HEAD",
    headers: { "x-vem-probe": "1" },
    redirect: "manual",
  });
  if (estatica.status !== 404) return;

  const slug = partes[3];
  let filas = [];
  try {
    const consulta = await fetch(
      `${SUPABASE_URL}/rest/v1/negocios?slug=eq.${encodeURIComponent(slug)}&estado=eq.aprobado&select=slug,tipo,categoria_slug,ciudad_slug,barrio_slug`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } },
    );
    if (!consulta.ok) return;
    filas = await consulta.json();
  } catch {
    return;
  }
  const fila = (filas || []).find((f) => f && (!f.tipo || f.tipo === "alta"));
  if (!fila) return;
  const esperada = `/${fila.categoria_slug}/${fila.ciudad_slug}/${fila.barrio_slug || "centro"}/${fila.slug}`;
  if (url.pathname !== esperada) return;

  const app = await fetch(url.origin + "/index.html", { headers: { "x-vem-probe": "1" } });
  return new Response(app.body, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
}
