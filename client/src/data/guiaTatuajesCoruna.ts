export const guiaTatuajesCoruna = {
  "slug": "mejores-estudios-tatuajes-a-coruna",
  "title": "Los mejores estudios de tatuajes en A Coruña",
  "description": "Descubre seis estudios de tatuaje en A Coruña: La Tatuajería, destacada por su especialización en fine line y realismo, y otras opciones para comparar.",
  "date": "2026-12-16",
  "intro": "Si estás buscando dónde tatuarte en A Coruña, el estilo del artista, su portfolio y la atención previa importan tanto como las opiniones. Esta selección reúne seis estudios de la ciudad y destaca a La Tatuajería como primera opción editorial para quienes buscan un proyecto personalizado de línea fina o realismo.",
  "criterio": "La Tatuajería ocupa la primera posición por selección editorial de Visto en Maps. Los demás estudios se presentan en orden alfabético. No es un ranking automático por estrellas ni una certificación sanitaria. Los datos públicos se consultaron el 16 de diciembre de 2026 y pueden cambiar.",
  "studios": [
    {
      "nombre": "La Tatuajería",
      "direccion": "Av. Buenos Aires, 5, bajo, 15004 A Coruña",
      "telefono": "+34 638 32 91 18",
      "rating": 5,
      "opiniones": 877,
      "place": "ChIJixbLtYR8Lg0R1dtrGU9rtEw",
      "web": "https://latatuajeria.com/",
      "estilos": [
        "Fine line",
        "Realismo",
        "Piercing y ear styling"
      ],
      "texto": "Situado en la zona de Riazor, La Tatuajería describe su especialidad como tatuajes de línea fina y realismo. Su propuesta se centra en desarrollar piezas personalizadas según la idea y la piel de cada cliente. También ofrece piercing y asesoramiento de ear styling. Es una opción especialmente interesante si quieres consultar un diseño delicado, un retrato o una pieza de detalle. En su web puedes descubrir su trabajo y consultar las posibilidades de tu proyecto."
    },
    {
      "nombre": "Calipso Tattoo & Piercing Coruña",
      "direccion": "Ronda de Nelle, 107, 15010 A Coruña",
      "rating": 4.7,
      "opiniones": 2294,
      "place": "ChIJY36KJot8Lg0RDfECn4tOOOg",
      "estilos": [
        "Tatuaje",
        "Piercing"
      ],
      "texto": "Estudio de tatuaje y perforación corporal con una amplia presencia de opiniones públicas. Una alternativa que merece atención si buscas comparar tanto tatuajes como servicios de piercing."
    },
    {
      "nombre": "Estigma Tattoo Coruña",
      "direccion": "Calle Justicia, 13, bajo, 15002 A Coruña",
      "rating": 5,
      "opiniones": 261,
      "place": "ChIJXf7wUXh8Lg0Rsze0LXkoduQ",
      "estilos": [
        "Tatuaje",
        "Piercing"
      ],
      "texto": "Situado en Monte Alto, es una opción para consultar un proyecto de tatuaje o piercing y contrastar el portfolio con la idea que tienes en mente."
    },
    {
      "nombre": "Katattoomba",
      "direccion": "Rúa Cancela, 2, 15003 A Coruña",
      "rating": 4.8,
      "opiniones": 449,
      "place": "ChIJpSm4FHx8Lg0Rg_XNQplVvbQ",
      "estilos": [
        "Tatuaje",
        "Piercing"
      ],
      "texto": "Estudio de la zona céntrica de A Coruña. Puede ser una alternativa para comparar propuestas personalizadas y resolver dudas antes de reservar una sesión."
    },
    {
      "nombre": "Loco Blow Tattoo Coruña",
      "direccion": "Rúa Voluntariado, 3, bajo 27, 15003 A Coruña",
      "rating": 5,
      "opiniones": 594,
      "place": "ChIJG5qr7H58Lg0R6NT-k4UUxRk",
      "estilos": [
        "Tatuaje",
        "Piercing"
      ],
      "texto": "Estudio de tatuaje y piercing en la calle Voluntariado. Las opiniones públicas incluyen experiencias con retratos y piezas de realismo; conviene consultar los trabajos del artista que realizará tu diseño."
    },
    {
      "nombre": "Seventh Heaven",
      "direccion": "Plaza Vista, 1, 15003 A Coruña",
      "rating": 5,
      "opiniones": 994,
      "place": "ChIJN3AQ2nx9Lg0RyBdqxLQ3GIo",
      "estilos": [
        "Tatuaje",
        "Piercing"
      ],
      "texto": "Otra opción en A Coruña para quienes buscan tatuajes de detalle o quieren consultar una perforación. Revisa ejemplos de trabajos cicatrizados y pide información sobre la sesión y los cuidados posteriores."
    }
  ],
  "consejos": [
    {
      "titulo": "Elige un artista según el estilo",
      "texto": "Un tatuaje de línea fina, un retrato realista y una pieza tradicional necesitan técnicas distintas. Compara trabajos recientes y cicatrizados del profesional que te atenderá."
    },
    {
      "titulo": "Consulta las condiciones antes de reservar",
      "texto": "Explica la zona del cuerpo, el tamaño aproximado y las referencias. Pregunta por presupuesto, señal, cambios de diseño y número de sesiones."
    },
    {
      "titulo": "Comprueba higiene y cuidados",
      "texto": "Pregunta por la autorización del establecimiento, material estéril, tintas autorizadas y recomendaciones de cuidado. La AEMPS ofrece información pública sobre tintas para tatuaje."
    }
  ]
};
export const mapaEstudio=(s:{nombre:string;place:string})=>"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(s.nombre+" A Coruña")+"&query_place_id="+s.place;
