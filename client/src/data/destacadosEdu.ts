/**
 * Destacados propios de Edu (VIS: solo sus negocios, rotando).
 *
 * - Destacado nacional ("toda España"): rota entre todos sus cerrajeros.
 * - Destacado pequeño por provincias: en Barcelona/Cataluña rota sus cerrajeros
 *   del área de Barcelona; en el resto de provincias rota YoteaBro y Trankey.
 *
 * La elección es determinista por ruta (+ día), así el HTML prerenderizado y
 * React muestran el mismo negocio y cambia de una página a otra.
 */

export interface NegocioEdu {
  slug: string;
  nombre: string;
  categoria: string;
  ciudad: string;
  ciudadNombre: string;
  barrio: string;
  zona: "barcelona" | "madrid";
  telefono?: string;
  web?: string;
  direccion?: string;
  maps?: string;
  foto?: string;
}

export const NEGOCIOS_EDU: NegocioEdu[] = [
  {
    slug: "yoteabro-cerrajeros-chamartin-madrid",
    nombre: "YoteaBro Cerrajeros Chamartín",
    categoria: "cerrajeros",
    ciudad: "madrid",
    ciudadNombre: "Madrid",
    barrio: "chamartin",
    zona: "madrid",
    telefono: "919 932 967",
    web: "https://cerrajerosenchamartin.madrid/",
    direccion: "Av. de Alberto Alcocer, 43, Chamartín, 28016 Madrid",
  },
  {
    slug: "trankey-cerrajeros-madrid",
    nombre: "Trankey - Cerrajeros",
    categoria: "cerrajeros",
    ciudad: "madrid",
    ciudadNombre: "Madrid",
    barrio: "hortaleza",
    zona: "madrid",
    direccion: "C. Motilla del Palancar, 41, Hortaleza, 28043 Madrid",
    maps: "https://maps.app.goo.gl/A8wyscR9VGWhuuMF8",
  },
  {
    slug: "toc-toc-cerrajeros-l-hospitalet-de-llobregat",
    nombre: "Toc Toc Cerrajeros",
    categoria: "cerrajeros",
    ciudad: "l-hospitalet-de-llobregat",
    ciudadNombre: "L'Hospitalet de Llobregat",
    barrio: "centro",
    zona: "barcelona",
    telefono: "936 94 36 12",
    web: "https://cerrajeroshospitaletdellobregat.barcelona/",
    direccion: "Carrer d'Orient 6 (Collblanc), 08904 L'Hospitalet de Llobregat",
    foto: "/anuncios/toc-toc/01.webp",
  },
  {
    slug: "cerrajeros-von-puig-santa-coloma-de-gramenet",
    nombre: "Cerrajeros Von Puig",
    categoria: "cerrajeros",
    ciudad: "santa-coloma-de-gramenet",
    ciudadNombre: "Santa Coloma de Gramenet",
    barrio: "centro",
    zona: "barcelona",
    telefono: "936 94 15 69",
    web: "https://cerrajerossantacolomadegramanet.barcelona/",
    direccion: "Carrer de Josep Martorell 4, 08921 Santa Coloma de Gramenet",
    foto: "/anuncios/von-puig/01.webp",
  },
  {
    slug: "cerrajeros-forum-badalona-badalona",
    nombre: "Cerrajeros Forum Badalona",
    categoria: "cerrajeros",
    ciudad: "badalona",
    ciudadNombre: "Badalona",
    barrio: "centro",
    zona: "barcelona",
    telefono: "936 94 36 32",
    web: "https://badalonacerrajeros.barcelona/",
    direccion: "Plaça del Vapor 19B, 08915 Badalona",
    foto: "/anuncios/forum-badalona/01.webp",
  },
  {
    slug: "cerrajeros-el-patio-el-prat-de-llobregat",
    nombre: "Cerrajeros El Patio",
    categoria: "cerrajeros",
    ciudad: "el-prat-de-llobregat",
    ciudadNombre: "El Prat de Llobregat",
    barrio: "centro",
    zona: "barcelona",
    telefono: "936 94 40 96",
    web: "https://cerrajeroselpratdellobregat.barcelona/",
    direccion: "Carrer Primer de Maig 16, 08820 El Prat de Llobregat",
    foto: "/anuncios/el-patio/01.webp",
  },
  {
    slug: "cerrajeros-parque-del-norte-sabadell",
    nombre: "Cerrajeros Parque del Norte",
    categoria: "cerrajeros",
    ciudad: "sabadell",
    ciudadNombre: "Sabadell",
    barrio: "centro",
    zona: "barcelona",
    telefono: "936 94 14 38",
    web: "https://cerrajerossabadell.barcelona/",
    direccion: "Avinguda de Francesc Macià 35, 08206 Sabadell",
    foto: "/anuncios/parque-del-norte/01.webp",
  },
  {
    slug: "cerrajeros-les-momies-terrassa",
    nombre: "Cerrajeros Les Mòmies",
    categoria: "cerrajeros",
    ciudad: "terrassa",
    ciudadNombre: "Terrassa",
    barrio: "centro",
    zona: "barcelona",
    telefono: "936 94 36 97",
    web: "https://cerrajerosterrassa.barcelona/",
    direccion: "Carrer de Frederic Soler 57, 08224 Terrassa",
    foto: "/anuncios/les-momies/01.webp",
  },
  {
    slug: "cerrajeros-can-rubi-rubi",
    nombre: "Cerrajeros Can Rubí",
    categoria: "cerrajeros",
    ciudad: "rubi",
    ciudadNombre: "Rubí",
    barrio: "centro",
    zona: "barcelona",
    telefono: "936 94 15 62",
    web: "https://cerrajerosrubi.barcelona/",
    foto: "/anuncios/can-rubi/01.webp",
  },
  {
    slug: "cerrajeros-mar-de-montgat-montgat",
    nombre: "Cerrajeros Mar de Montgat",
    categoria: "cerrajeros",
    ciudad: "montgat",
    ciudadNombre: "Montgat",
    barrio: "centro",
    zona: "barcelona",
    telefono: "936 94 03 08",
    web: "https://montgatcerrajeros.es/",
    foto: "/anuncios/mar-de-montgat/01.webp",
  },
  {
    slug: "cerrajeros-adella-costa-alella",
    nombre: "Cerrajeros Adella Costa",
    categoria: "cerrajeros",
    ciudad: "alella",
    ciudadNombre: "Alella",
    barrio: "centro",
    zona: "barcelona",
    telefono: "936 94 15 04",
    web: "https://alellacerrajeros.es/",
    foto: "/anuncios/adella-costa/01.webp",
  },
  {
    slug: "cerrajeros-can-marfa-vilassar-de-mar",
    nombre: "Cerrajeros Can Marfà",
    categoria: "cerrajeros",
    ciudad: "vilassar-de-mar",
    ciudadNombre: "Vilassar de Mar",
    barrio: "centro",
    zona: "barcelona",
    telefono: "936 94 18 90",
    web: "https://vilassardemarcerrajeros.es/",
    foto: "/anuncios/can-marfa/01.webp",
  },
];

/** Slugs de todas las fichas propias de Edu (incluye duplicados de YoteaBro/Trankey). */
export const SLUGS_FICHAS_EDU = new Set<string>([
  ...NEGOCIOS_EDU.map((n) => n.slug),
  "yoteabro-madrid",
  "trankey-cerrajeros-chamartin",
]);

export function fichaDe(n: NegocioEdu): string {
  return `/${n.categoria}/${n.ciudad}/${n.barrio}/${n.slug}`;
}

export function hashRuta(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function normaliza(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Día (UTC) para que la rotación también cambie con el tiempo. */
export function diaRotacion(fecha: Date = new Date()): number {
  return Math.floor(fecha.getTime() / 86400000);
}

export interface SeleccionDestacados {
  nacional: NegocioEdu;
  provincial: NegocioEdu;
  zonaBarcelona: boolean;
}

export function seleccionarDestacados(
  ruta: string,
  zonaBarcelona: boolean,
  dia: number = diaRotacion(),
): SeleccionDestacados {
  const limpia = (ruta || "/").split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";
  const todos = NEGOCIOS_EDU;
  const iNac = (hashRuta("nacional|" + limpia) + dia) % todos.length;
  const nacional = todos[iNac];
  const pool = zonaBarcelona
    ? todos.filter((n) => n.zona === "barcelona")
    : todos.filter((n) => n.zona === "madrid");
  let iProv = (hashRuta("provincial|" + limpia) + dia) % pool.length;
  let provincial = pool[iProv];
  if (provincial.slug === nacional.slug && pool.length > 1) {
    iProv = (iProv + 1) % pool.length;
    provincial = pool[iProv];
  }
  if (provincial.slug === nacional.slug) {
    // Pool de Madrid con un solo candidato distinto: usar el otro de Madrid.
    const otro = pool.find((n) => n.slug !== nacional.slug) || todos.find((n) => n.slug !== nacional.slug)!;
    provincial = otro;
  }
  return { nacional, provincial, zonaBarcelona };
}

export function esZonaBarcelonaTexto(texto: string | undefined | null): boolean {
  if (!texto) return false;
  const t = normaliza(texto);
  return t.includes("barcelona") || t.includes("catalu");
}
