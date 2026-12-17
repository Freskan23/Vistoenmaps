/**
 * Anuncios destacados de una ficha en su página de ciudad.
 * Las fotos salen de la web de cada negocio y viven en /anuncios/.
 */

export interface FotoAnuncio {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface AnuncioCiudad {
  categoria: string;
  ciudad: string;
  nombre: string;
  telefono: string;
  web: string;
  ficha: string;
  texto: string;
  servicios: string[];
  fotos: FotoAnuncio[];
}

export const SERVICIOS_CERRAJERO = [
  "Apertura de puertas 24 h",
  "Cambio de cerraduras y bombines",
  "Cerraduras de seguridad y antibumping",
  "Apertura de coches",
  "Cajas fuertes",
  "Persianas",
  "Puertas blindadas y acorazadas",
  "Amaestramiento",
  "Urgencias 24 h",
];

export const anunciosCiudad: AnuncioCiudad[] = [
  {
    categoria: "cerrajeros",
    ciudad: "l-hospitalet-de-llobregat",
    nombre: "Toc Toc Cerrajeros",
    telefono: "936 94 36 12",
    web: "https://cerrajeroshospitaletdellobregat.barcelona/",
    ficha: "/cerrajeros/l-hospitalet-de-llobregat/centro/toc-toc-cerrajeros-l-hospitalet-de-llobregat",
    texto: "¿Te has quedado fuera en L'Hospitalet? Toc Toc abre la puerta a cualquier hora, en Collblanc y en el resto de la ciudad, y deja la cerradura lista el mismo día. Una llamada y salimos.",
    servicios: SERVICIOS_CERRAJERO,
    fotos: [
      { src: "/anuncios/toc-toc/01.webp", alt: "Cerrajero con uniforme azul abre una puerta de portal en L'Hospitalet, maletín en la mano", width: 960, height: 540 },
      { src: "/anuncios/toc-toc/02.webp", alt: "Cerrajero agachado mide el bombín de una puerta azul antes de cambiarlo", width: 960, height: 720 },
      { src: "/anuncios/toc-toc/03.webp", alt: "Cerrajero de perfil trabaja la cerradura de una puerta de madera con una llave", width: 960, height: 960 },
    ],
  },
  {
    categoria: "cerrajeros",
    ciudad: "santa-coloma-de-gramenet",
    nombre: "Cerrajeros Von Puig",
    telefono: "936 94 15 69",
    web: "https://cerrajerossantacolomadegramanet.barcelona/",
    ficha: "/cerrajeros/santa-coloma-de-gramenet/centro/cerrajeros-von-puig-santa-coloma-de-gramenet",
    texto: "En Santa Coloma, Von Puig abre y cambia la cerradura sin dejarte esperando. De día o de madrugada: dices la calle y el cerrajero va de camino.",
    servicios: SERVICIOS_CERRAJERO,
    fotos: [
      { src: "/anuncios/von-puig/01.webp", alt: "Cerrajero de pelo canoso desmonta la cerradura de una puerta de madera en un portal", width: 960, height: 540 },
      { src: "/anuncios/von-puig/02.webp", alt: "Cerrajero arrodillado cambia la cerradura de una puerta de hierro en Santa Coloma", width: 960, height: 640 },
      { src: "/anuncios/von-puig/03.webp", alt: "Mano introduce una llave de latón en un bombín montado en una puerta verde", width: 960, height: 345 },
    ],
  },
  {
    categoria: "cerrajeros",
    ciudad: "badalona",
    nombre: "Cerrajeros Forum Badalona",
    telefono: "936 94 36 32",
    web: "https://badalonacerrajeros.barcelona/",
    ficha: "/cerrajeros/badalona/centro/cerrajeros-forum-badalona-badalona",
    texto: "Puerta cerrada en Badalona, de día o de noche. Forum Badalona abre sin romper la hoja cuando se puede, y si toca cambiar el bombín lo deja puesto en la misma visita.",
    servicios: SERVICIOS_CERRAJERO,
    fotos: [
      { src: "/anuncios/forum-badalona/01.webp", alt: "Cerrajero con gafas cambia el bombín de una puerta de madera en una calle de Badalona", width: 960, height: 540 },
      { src: "/anuncios/forum-badalona/02.webp", alt: "Manos encajan un bombín de latón en una puerta verde, con el taladro al lado", width: 960, height: 720 },
      { src: "/anuncios/forum-badalona/03.webp", alt: "Manos de un cerrajero duplican llaves en una máquina de copiado", width: 960, height: 641 },
    ],
  },
  {
    categoria: "cerrajeros",
    ciudad: "el-prat-de-llobregat",
    nombre: "Cerrajeros El Patio",
    telefono: "936 94 40 96",
    web: "https://cerrajeroselpratdellobregat.barcelona/",
    ficha: "/cerrajeros/el-prat-de-llobregat/centro/cerrajeros-el-patio-el-prat-de-llobregat",
    texto: "En El Prat, El Patio abre persianas, portales y puertas de casa a cualquier hora. Llamas, dices qué se ha atascado y el cerrajero llega con la herramienta.",
    servicios: SERVICIOS_CERRAJERO,
    fotos: [
      { src: "/anuncios/el-patio/01.webp", alt: "Cerrajero agachado abre la cerradura de una persiana metálica en El Prat", width: 960, height: 540 },
      { src: "/anuncios/el-patio/02.webp", alt: "Mano gira la llave de la cerradura de una puerta de cristal de un local", width: 960, height: 720 },
    ],
  },
  {
    categoria: "cerrajeros",
    ciudad: "sabadell",
    nombre: "Cerrajeros Parque del Norte",
    telefono: "936 94 14 38",
    web: "https://cerrajerossabadell.barcelona/",
    ficha: "/cerrajeros/sabadell/centro/cerrajeros-parque-del-norte-sabadell",
    texto: "En Sabadell, Parque del Norte mide el bombín, cambia la cerradura y monta puertas acorazadas. Si es una urgencia, el teléfono está abierto las 24 horas.",
    servicios: SERVICIOS_CERRAJERO,
    fotos: [
      { src: "/anuncios/parque-del-norte/01.webp", alt: "Manos miden un bombín de latón con un calibre, junto a la cerradura de la puerta", width: 960, height: 720 },
      { src: "/anuncios/parque-del-norte/02.webp", alt: "Dos cerrajeros instalan una puerta acorazada de madera en un rellano de Sabadell", width: 960, height: 540 },
      { src: "/anuncios/parque-del-norte/03.webp", alt: "Bulones de acero de una puerta acorazada vistos de canto", width: 960, height: 540 },
    ],
  },
  {
    categoria: "cerrajeros",
    ciudad: "terrassa",
    nombre: "Cerrajeros Les Mòmies",
    telefono: "936 94 36 97",
    web: "https://cerrajerosterrassa.barcelona/",
    ficha: "/cerrajeros/terrassa/centro/cerrajeros-les-momies-terrassa",
    texto: "Les Mòmies abre y refuerza cerraduras en Terrassa a cualquier hora. Bombín nuevo, cerrojo o una urgencia a media noche: una llamada y están en la puerta.",
    servicios: SERVICIOS_CERRAJERO,
    fotos: [
      { src: "/anuncios/les-momies/01.webp", alt: "Cerrajero calvo, de rodillas, cambia el bombín de una puerta de madera antigua", width: 960, height: 640 },
      { src: "/anuncios/les-momies/02.webp", alt: "Cerradura embutida desmontada sobre un banco, con su llave y un destornillador", width: 960, height: 720 },
    ],
  },
  {
    categoria: "cerrajeros",
    ciudad: "rubi",
    nombre: "Cerrajeros Can Rubí",
    telefono: "936 94 15 62",
    web: "https://cerrajerosrubi.barcelona/",
    ficha: "/cerrajeros/rubi/centro/cerrajeros-can-rubi-rubi",
    texto: "Can Rubí cubre Rubí las 24 horas: apertura, bombín nuevo y llaves que vuelven a abrir a la primera. Si te has quedado fuera, llama y salen.",
    servicios: SERVICIOS_CERRAJERO,
    fotos: [
      { src: "/anuncios/can-rubi/01.webp", alt: "Cerrajero con chaleco de trabajo entrega un juego de llaves nuevas junto a una puerta", width: 960, height: 540 },
      { src: "/anuncios/can-rubi/02.webp", alt: "Ganzúas, bombines y destornilladores sobre el banco de un cerrajero", width: 960, height: 720 },
      { src: "/anuncios/can-rubi/03.webp", alt: "Cerradura de manilla con bombín europeo montado en una puerta de madera clara", width: 960, height: 1048 },
    ],
  },
  {
    categoria: "cerrajeros",
    ciudad: "montgat",
    nombre: "Cerrajeros Mar de Montgat",
    telefono: "936 94 03 08",
    web: "https://montgatcerrajeros.es/",
    ficha: "/cerrajeros/montgat/centro/cerrajeros-mar-de-montgat-montgat",
    texto: "En Montgat, Mar de Montgat abre puertas y cancelas a cualquier hora, también las que el salitre ha dejado duras. Llamas y el cerrajero va para allá.",
    servicios: SERVICIOS_CERRAJERO,
    fotos: [
      { src: "/anuncios/mar-de-montgat/01.webp", alt: "Cerrajero agachado repara la cerradura de una cancela de hierro en un jardín", width: 960, height: 540 },
      { src: "/anuncios/mar-de-montgat/02.webp", alt: "Manos de un cerrajero atornillan la cerradura de una cancela de forja", width: 960, height: 768 },
      { src: "/anuncios/mar-de-montgat/03.webp", alt: "Mano de hombre sujeta un juego de llaves delante de una puerta de madera", width: 960, height: 719 },
    ],
  },
  {
    categoria: "cerrajeros",
    ciudad: "alella",
    nombre: "Cerrajeros Adella Costa",
    telefono: "936 94 15 04",
    web: "https://alellacerrajeros.es/",
    ficha: "/cerrajeros/alella/centro/cerrajeros-adella-costa-alella",
    texto: "Adella Costa abre y refuerza las puertas de Alella, de la casa del centro a la masía. Urgencia de madrugada o cambio de bombín: el teléfono no cierra.",
    servicios: SERVICIOS_CERRAJERO,
    fotos: [
      { src: "/anuncios/adella-costa/01.webp", alt: "Cerrajero con barba prueba la llave de una puerta acorazada oscura", width: 960, height: 640 },
      { src: "/anuncios/adella-costa/02.webp", alt: "Manos montan un bombín de seguridad en una puerta de madera con manilla de latón", width: 960, height: 640 },
      { src: "/anuncios/adella-costa/03.webp", alt: "Cerrajero con barba atornilla un cerrojo de seguridad en una puerta de madera", width: 960, height: 640 },
    ],
  },
  {
    categoria: "cerrajeros",
    ciudad: "vilassar-de-mar",
    nombre: "Cerrajeros Can Marfà",
    telefono: "936 94 18 90",
    web: "https://vilassardemarcerrajeros.es/",
    ficha: "/cerrajeros/vilassar-de-mar/centro/cerrajeros-can-marfa-vilassar-de-mar",
    texto: "Can Marfà abre puertas en Vilassar de Mar a cualquier hora y te deja las llaves nuevas en la mano. Una llamada y el cerrajero sale.",
    servicios: SERVICIOS_CERRAJERO,
    fotos: [
      { src: "/anuncios/can-marfa/01.webp", alt: "Cerrajero arrodillado abre una puerta de madera mientras un hombre mayor espera", width: 960, height: 720 },
      { src: "/anuncios/can-marfa/02.webp", alt: "Mano sostiene un juego de llaves delante de la puerta de una casa", width: 960, height: 720 },
      { src: "/anuncios/can-marfa/03.webp", alt: "Mano cierra la manilla de una puerta de terraza con cerradura", width: 960, height: 720 },
    ],
  },
];

export function anuncioCiudadDe(categoria: string | undefined, ciudad: string | undefined): AnuncioCiudad | undefined {
  if (!categoria || !ciudad) return undefined;
  return anunciosCiudad.find((a) => a.categoria === categoria && a.ciudad === ciudad);
}

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** HTML del anuncio para el prerender, encima del listado de la ciudad. */
export function htmlAnuncioCiudad(categoria: string, ciudad: string): string {
  const anuncio = anuncioCiudadDe(categoria, ciudad);
  if (!anuncio) return "";
  const tel = anuncio.telefono.replace(/\s/g, "");
  const fotos = anuncio.fotos
    .map(
      (foto) =>
        `<img src="${escapar(foto.src)}" alt="${escapar(foto.alt)}" width="${foto.width}" height="${foto.height}" loading="lazy" decoding="async">`,
    )
    .join("");
  const servicios = anuncio.servicios.map((s) => `<li>${escapar(s)}</li>`).join("");
  return `<aside class="anuncio-ciudad">
    <p><strong>Anuncio destacado</strong></p>
    <h2>${escapar(anuncio.nombre)}</h2>
    <p>${escapar(anuncio.texto)}</p>
    <p><a href="tel:${escapar(tel)}">Llamar ${escapar(anuncio.telefono)}</a> · <a href="${escapar(anuncio.web)}">Web</a> · <a href="${escapar(anuncio.ficha)}">Ficha en Visto en Maps</a></p>
    <ul>${servicios}</ul>
    <div>${fotos}</div>
  </aside>`;
}
