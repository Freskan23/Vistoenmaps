// Lista compartida de categorías válidas y slugify (sin dependencias de Node, apto para navegador y API)
export const CATEGORIAS_MCP = [
  {
    "slug": "cerrajeros",
    "nombre": "Cerrajeros"
  },
  {
    "slug": "fontaneros",
    "nombre": "Fontaneros"
  },
  {
    "slug": "electricistas",
    "nombre": "Electricistas"
  },
  {
    "slug": "pintores",
    "nombre": "Pintores"
  },
  {
    "slug": "limpieza",
    "nombre": "Limpieza"
  },
  {
    "slug": "reformas",
    "nombre": "Reformas"
  },
  {
    "slug": "dentistas",
    "nombre": "Dentistas"
  },
  {
    "slug": "fisioterapeutas",
    "nombre": "Fisioterapeutas"
  },
  {
    "slug": "veterinarios",
    "nombre": "Veterinarios"
  },
  {
    "slug": "farmacias",
    "nombre": "Farmacias"
  },
  {
    "slug": "psicologos",
    "nombre": "Psicólogos"
  },
  {
    "slug": "gimnasios",
    "nombre": "Gimnasios"
  },
  {
    "slug": "cines",
    "nombre": "Cines"
  },
  {
    "slug": "teatros",
    "nombre": "Teatros"
  },
  {
    "slug": "parques",
    "nombre": "Parques"
  },
  {
    "slug": "turismo",
    "nombre": "Turismo"
  },
  {
    "slug": "restaurantes",
    "nombre": "Restaurantes"
  },
  {
    "slug": "bares",
    "nombre": "Bares"
  },
  {
    "slug": "cafeterias",
    "nombre": "Cafeterías"
  },
  {
    "slug": "comida-rapida",
    "nombre": "Comida rápida"
  },
  {
    "slug": "marketing-diseno",
    "nombre": "Marketing y diseño"
  },
  {
    "slug": "arte-manualidades",
    "nombre": "Arte y manualidades"
  },
  {
    "slug": "pavimentos-suelos",
    "nombre": "Pavimentos y suelos"
  },
  {
    "slug": "taxis-transporte-pasajeros",
    "nombre": "Taxis y VTC"
  },
  {
    "slug": "tatuajes",
    "nombre": "Tatuajes y piercings"
  },
  {
    "slug": "ocio-nocturno",
    "nombre": "Ocio nocturno"
  },
  {
    "slug": "talleres-mecanicos",
    "nombre": "Talleres mecánicos"
  },
  {
    "slug": "tejados-impermeabilizacion",
    "nombre": "Tejados e impermeabilización"
  },
  {
    "slug": "control-plagas",
    "nombre": "Control de plagas"
  },
  {
    "slug": "nautica-embarcaciones",
    "nombre": "Náutica y embarcaciones"
  },
  {
    "slug": "interiorismo-decoracion",
    "nombre": "Interiorismo y decoración"
  },
  {
    "slug": "academias-formacion",
    "nombre": "Academias y formación"
  },
  {
    "slug": "tiendas",
    "nombre": "Tiendas"
  },
  {
    "slug": "peluquerias-estetica",
    "nombre": "Peluquerías y estética"
  },
  {
    "slug": "eventos-bodas",
    "nombre": "Eventos y bodas"
  },
  {
    "slug": "mudanzas-trasteros",
    "nombre": "Mudanzas y trasteros"
  },
  {
    "slug": "energia-solar",
    "nombre": "Energía solar"
  },
  {
    "slug": "aislamiento-eficiencia",
    "nombre": "Aislamiento y eficiencia"
  },
  {
    "slug": "moda-ropa",
    "nombre": "Moda y ropa"
  },
  {
    "slug": "reparacion-electrodomesticos",
    "nombre": "Reparación de electrodomésticos"
  },
  {
    "slug": "jardineria",
    "nombre": "Jardinería"
  },
  {
    "slug": "transporte-logistica",
    "nombre": "Transporte y logística"
  },
  {
    "slug": "ventanas-cerramientos",
    "nombre": "Ventanas y cerramientos"
  },
  {
    "slug": "carpinteria-muebles",
    "nombre": "Carpintería y muebles"
  },
  {
    "slug": "inmobiliarias",
    "nombre": "Inmobiliarias"
  },
  {
    "slug": "tapiceria-cortinas",
    "nombre": "Tapicería y cortinas"
  },
  {
    "slug": "servicios-empresa",
    "nombre": "Servicios para empresas"
  },
  {
    "slug": "seguridad-alarmas",
    "nombre": "Seguridad y alarmas"
  },
  {
    "slug": "piscinas",
    "nombre": "Piscinas"
  },
  {
    "slug": "arquitectura",
    "nombre": "Arquitectura"
  },
  {
    "slug": "imprenta-rotulacion",
    "nombre": "Imprenta y rotulación"
  },
  {
    "slug": "informatica-moviles",
    "nombre": "Informática y móviles"
  },
  {
    "slug": "ocio-infantil",
    "nombre": "Ocio infantil"
  },
  {
    "slug": "residencias-mayores",
    "nombre": "Residencias y mayores"
  },
  {
    "slug": "autoescuelas",
    "nombre": "Autoescuelas"
  },
  {
    "slug": "ascensores",
    "nombre": "Ascensores"
  },
  {
    "slug": "fotografia-video",
    "nombre": "Fotografía y vídeo"
  },
  {
    "slug": "seguros",
    "nombre": "Seguros"
  },
  {
    "slug": "mascotas-servicios",
    "nombre": "Mascotas"
  },
  {
    "slug": "clinicas-medicas",
    "nombre": "Clínicas médicas"
  },
  {
    "slug": "coworking-oficinas",
    "nombre": "Coworking y oficinas"
  },
  {
    "slug": "masajes-bienestar",
    "nombre": "Masajes y bienestar"
  },
  {
    "slug": "ferreterias",
    "nombre": "Ferreterías"
  },
  {
    "slug": "deportes-clubes",
    "nombre": "Deportes y clubes"
  },
  {
    "slug": "alimentacion",
    "nombre": "Alimentación"
  },
  {
    "slug": "floristerias",
    "nombre": "Floristerías"
  },
  {
    "slug": "musica-danza",
    "nombre": "Música y danza"
  },
  {
    "slug": "joyerias",
    "nombre": "Joyerías y relojerías"
  },
  {
    "slug": "detectives",
    "nombre": "Detectives"
  },
  {
    "slug": "clubes-cannabis",
    "nombre": "Clubes cannábicos"
  },
  {
    "slug": "fotografia",
    "nombre": "Fotografía"
  },
  {
    "slug": "centros-estetica",
    "nombre": "Centros de estética"
  },
  {
    "slug": "alquiler-de-coches",
    "nombre": "Alquiler de coches"
  },
  {
    "slug": "funerarias",
    "nombre": "Funerarias"
  },
  {
    "slug": "terapias-infantiles",
    "nombre": "Terapias infantiles"
  },
  {
    "slug": "asesorias",
    "nombre": "Asesorías"
  }
];

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
