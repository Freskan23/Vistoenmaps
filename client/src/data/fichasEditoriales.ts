import type { Negocio, Barrio } from "./types";
// Alta editorial basada en web oficial y ficha pública de Google Maps, 16/12/2026.
export const fichaLaTatuajeria: Negocio = {
  "nombre": "La Tatuajería | Tatuajes Coruña",
  "slug": "la-tatuajeria-a-coruna",
  "categoria_slug": "tatuajes",
  "ciudad_slug": "a-coruna",
  "barrio_slug": "riazor",
  "direccion": "Av. Buenos Aires, 5, bajo, 15004 A Coruña",
  "telefono": "+34 881 89 56 03",
  "whatsapp": "+34 638 32 91 18",
  "email": "hola@latatuajeria.com",
  "web": "https://latatuajeria.com/",
  "horario": "Lunes a sábado: 11:00–14:00 y 17:00–20:00. Domingo: cerrado. Consulta el horario en festivos.",
  "coordenadas": {
    "lat": 43.36779,
    "lng": -8.41161
  },
  "valoracion_media": 5,
  "num_resenas": 877,
  "servicios_destacados": [
    "Tatuaje fine line",
    "Realismo y microrrealismo",
    "Tatuajes personalizados",
    "Piercing",
    "Ear styling",
    "Tatuaje tradicional"
  ],
  "url_google_maps": "https://www.google.com/maps/search/?api=1&query=La%20Tatuajer%C3%ADa%20A%20Coru%C3%B1a&query_place_id=ChIJixbLtYR8Lg0R1dtrGU9rtEw",
  "descripcion": "Estudio de tatuajes y piercing situado frente a la playa de Riazor, en A Coruña. Especializado en línea fina y realismo, desarrolla diseños adaptados a las ideas de cada cliente. También ofrece tatuaje tradicional, ornamental y asesoramiento de piercing y ear styling. Consulta su galería y solicita cita a través de su web oficial.",
  "servicios_detallados": [
    {
      "nombre": "Fine line",
      "descripcion": "Tatuajes de líneas delicadas y diseños minimalistas."
    },
    {
      "nombre": "Realismo y microrrealismo",
      "descripcion": "Piezas con atención a los detalles y las sombras."
    },
    {
      "nombre": "Tatuajes personalizados",
      "descripcion": "Proyectos que parten de las referencias y preferencias de cada cliente."
    },
    {
      "nombre": "Piercing y ear styling",
      "descripcion": "Perforaciones y asesoramiento sobre combinaciones de joyería."
    }
  ],
  "redes_sociales": {
    "instagram": "https://www.instagram.com/la.tatuajeria/"
  },
  "categoria_ok": true,
  "meta_descripcion": "La Tatuajería en A Coruña, estudio de tatuajes fine line y realismo frente a Riazor. Consulta dirección, contacto, servicios y opiniones de Google Maps."
};
export const barrioRiazor: Barrio = {
  "slug": "riazor",
  "nombre": "Riazor",
  "ciudad_slug": "a-coruna",
  "coordenadas": {
    "lat": 43.36779,
    "lng": -8.41161
  }
};
export const rutaLaTatuajeria = "/tatuajes/a-coruna/riazor/la-tatuajeria-a-coruna";
export function incorporarFichasEditoriales<T extends {slug:string;categoria_slug?:string;ciudad_slug?:string;barrio_slug?:string}>(lista:T[]){return lista.some(n=>n.slug===fichaLaTatuajeria.slug&&n.categoria_slug==="tatuajes"&&n.ciudad_slug==="a-coruna")?lista:[...lista,fichaLaTatuajeria];}
export function incorporarBarriosEditoriales(lista:Barrio[]){return lista.some(b=>b.slug==="riazor"&&b.ciudad_slug==="a-coruna")?lista:[...lista,barrioRiazor];}
