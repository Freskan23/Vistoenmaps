import { CATEGORIAS, PAGINAS_UN_SEGMENTO, FUERA } from "./shared/rutas-publicas.mjs";
import { urlCanonica, destinoDeEntrada } from "./shared/redirects.mjs";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";

const ESTATICAS = new Set(PAGINAS_UN_SEGMENTO);
const CATS = new Set(CATEGORIAS);

export const config = {
  matcher: ["/((?!api/|assets/|datos/|sitemaps/|marcas/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|map|txt|xml|woff2|json|webmanifest)$).*)"],
};

function redir(location, noindex = false) {
  const headers = {
    location,
    "cache-control": "public, max-age=86400",
  };
  if (noindex) headers["x-robots-tag"] = "noindex, follow";
  return new Response(null, { status: 301, headers });
}

async function fetchSeguro(url, opciones, intentos = 2) {
  for (let i = 0; i < intentos; i++) {
    try {
      return await fetch(url, opciones);
    } catch {
      /* un fetch interno que falla no puede convertirse en un 500 */
    }
  }
  return null;
}

async function pagina404(request) {
  const pagina = await fetchSeguro(new URL("/404.html", request.url), {
    headers: { "x-vem-probe": "1" },
  });
  if (!pagina) {
    return new Response("Página no encontrada", {
      status: 404,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "x-robots-tag": "noindex, follow",
      },
    });
  }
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

const cacheSlug = new Map();
const cacheBarrio = new Map();

async function textoCacheado(cache, origin, ruta) {
  if (cache.has(ruta)) return cache.get(ruta);
  const res = await fetchSeguro(origin + ruta, { headers: { "x-vem-probe": "1" } });
  if (!res) return null;
  const texto = res.ok ? await res.text() : "";
  cache.set(ruta, texto);
  return texto;
}

function linea(texto, clave) {
  const fuente = `\n${texto}`;
  const marca = `\n${clave}`;
  const idx = fuente.indexOf(marca);
  if (idx < 0) return null;
  const desde = idx + marca.length;
  const fin = fuente.indexOf("\n", desde);
  return fuente.slice(desde, fin < 0 ? fuente.length : fin);
}

async function destinoSlug(origin, slug) {
  const pref = String(slug).slice(0, 2).toLowerCase();
  if (!/^[a-z0-9-]{1,2}$/.test(pref)) return null;
  const texto = await textoCacheado(cacheSlug, origin, `/datos/redir/s/${pref}.txt`);
  if (texto == null) return null;
  return destinoDeEntrada(linea(texto, `${slug}\t`));
}

async function barrioAntiguo(origin, categoria, ciudad, barrio) {
  if (!CATS.has(categoria)) return false;
  const texto = await textoCacheado(cacheBarrio, origin, `/datos/redir/b/${categoria}.txt`);
  if (!texto) return false;
  return `\n${texto}`.includes(`\n${ciudad}/${barrio}\n`);
}

async function altaAprobada(request, url, slug, partes) {
  let filas = [];
  try {
    const consulta = await fetchSeguro(
      `${SUPABASE_URL}/rest/v1/negocios?slug=eq.${encodeURIComponent(slug)}&estado=eq.aprobado&select=slug,tipo,categoria_slug,ciudad_slug,barrio_slug,nombre,telefono,direccion,web,horario,descripcion`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } },
    );
    if (!consulta || !consulta.ok) return;
    filas = await consulta.json();
  } catch {
    return;
  }
  const fila = (filas || []).find((f) => f && (!f.tipo || f.tipo === "alta"));
  if (!fila) return;
  const esperada = `/${fila.categoria_slug}/${fila.ciudad_slug}/${fila.barrio_slug || "centro"}/${fila.slug}`;
  if (url.pathname !== esperada) return;
  const app = await fetchSeguro(url.origin + "/index.html", { headers: { "x-vem-probe": "1" } });
  if (!app) return;
  let html = await app.text();
  if (fila.nombre) {
    const safeTitle = String(fila.nombre)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle} | Visto en Maps</title>`);
  }
  // La plantilla index.html trae el canonical de la home: esta ficha debe
  // declarar su propia URL como canonical y llevar su contenido en el HTML.
  const propia = "https://vistoenmaps.com" + esperada;
  html = html.replace(
    /<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i,
    '<link rel="canonical" href="' + propia + '" />',
  );
  html = html.replace(
    /<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i,
    '<meta property="og:url" content="' + propia + '" />',
  );
  const esc = (v) =>
    String(v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const partesContenido = [];
  if (fila.nombre) partesContenido.push("<h1>" + esc(fila.nombre) + "</h1>");
  if (fila.direccion) partesContenido.push("<p>" + esc(fila.direccion) + "</p>");
  if (fila.telefono) partesContenido.push('<p><a href="tel:' + esc(fila.telefono) + '">' + esc(fila.telefono) + "</a></p>");
  if (fila.horario && typeof fila.horario === "string") partesContenido.push("<p>" + esc(fila.horario) + "</p>");
  if (fila.descripcion && typeof fila.descripcion === "string") partesContenido.push("<p>" + esc(fila.descripcion) + "</p>");
  if (fila.web) partesContenido.push('<p><a href="' + esc(fila.web) + '" rel="nofollow noopener">' + esc(fila.web) + "</a></p>");
  const ciudad = partes && partes[1] ? "/" + partes[0] + "/" + partes[1] : "/";
  partesContenido.push('<p><a href="' + esc(ciudad) + '">Ver más fichas en esta ciudad</a></p>');
  const bloque = '<div id="ssr-content" aria-hidden="false"><main><article>' + partesContenido.join("") + "</article></main></div>";
  // El contenido de la plantilla es el de la home (con anuncios): se sustituye
  // entero por el de la ficha, desde <div id="root"> hasta el script que lo sigue.
  const ini = html.indexOf('<div id="root">');
  const fin = ini >= 0 ? html.indexOf("<script", ini) : -1;
  if (ini >= 0 && fin > ini) {
    html = html.slice(0, ini) + '<div id="root">' + bloque + "</div>\n" + html.slice(fin);
  }
  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
}

async function despachar(request) {
  if (request.headers.get("x-vem-probe") === "1") return;
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  const canon = urlCanonica(host, url.pathname, url.search);
  if (canon) return redir(canon);

  if (url.pathname === "/404" || url.pathname === "/404/") return pagina404(request);

  const partes = url.pathname.split("/").filter(Boolean);

  if (partes[0] === "confirmar-datos" && partes.length === 1) {
    const app = await fetchSeguro(url.origin + "/index.html", { headers: { "x-vem-probe": "1" } });
    if (app && app.ok) {
      let html = await app.text();
      html = html.replace(/<title>[\s\S]*?<\/title>/i, "<title>Confirmar datos de tu ficha | Visto en Maps</title>");
      html = html.replace(/<meta[^>]+name=["']robots["'][^>]*>/gi, "");
      html = html.replace(/<head>/i, '<head><meta name="robots" content="noindex, nofollow">');
      return new Response(html, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "private, no-store",
          "x-robots-tag": "noindex, nofollow",
        },
      });
    }
  }

  if (partes[0] === "opinar" && partes.length === 5) {
    const app = await fetchSeguro(url.origin + "/index.html", { headers: { "x-vem-probe": "1" } });
    if (app && app.ok) {
      let html = await app.text();
      html = html.replace(/<title>[\s\S]*?<\/title>/i, "<title>Dejar reseña | Visto en Maps</title>");
      return new Response(html, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=0, must-revalidate",
          "x-robots-tag": "noindex, follow",
        },
      });
    }
  }

  if (partes.length === 4 && FUERA[partes[3]]) {
    const dest = FUERA[partes[3]];
    if (dest && dest !== url.pathname) return redir(dest, true);
  }

  if (partes.length === 1) {
    if (ESTATICAS.has(partes[0])) return;
    const dest = await destinoSlug(url.origin, partes[0]);
    if (dest && dest.path !== url.pathname) return redir(dest.path, dest.noindex);
    return;
  }

  if (partes.length === 3 && (await barrioAntiguo(url.origin, partes[0], partes[1], partes[2]))) {
    return redir(`/${partes[0]}/${partes[1]}`);
  }

  if (partes.length !== 4) return;

  const estatica = await fetchSeguro(url.origin + url.pathname, {
    method: "HEAD",
    headers: { "x-vem-probe": "1" },
    redirect: "manual",
  });
  if (!estatica) return;
  if (estatica.status !== 404) return;

  const dest = await destinoSlug(url.origin, partes[3]);
  if (dest && dest.path !== url.pathname) return redir(dest.path, dest.noindex);

  return altaAprobada(request, url, partes[3], partes);
}

export default async function middleware(request) {
  try {
    return await despachar(request);
  } catch {
    return;
  }
}
