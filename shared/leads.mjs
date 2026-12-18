// Fase piloto: servicios del hogar, sin categorías sanitarias ni otras sensibles.
// Archivo .mjs compartido para que las funciones ESM de Vercel (/api/leads) puedan importarlo sin error de resolución.
export const CATEGORIAS_PRESUPUESTO = new Set([
  "reformas",
  "piscinas",
  "energia-solar",
  "mudanzas-trasteros",
  "fontaneros",
  "electricistas",
  "cerrajeros",
  "control-plagas",
  "ventanas-cerramientos",
  "tejados-impermeabilizacion",
  "aislamiento-eficiencia",
  "carpinteria-muebles",
  "pintores",
  "pavimentos-suelos",
  "limpieza",
  "jardineria",
  "reparacion-electrodomesticos",
  "arquitectura",
  "interiorismo-decoracion",
  "tapiceria-cortinas",
  "ascensores",
  "seguridad-alarmas",
]);

/** @param {string} categoria */
export function admitePresupuestoGestionado(categoria) {
  return CATEGORIAS_PRESUPUESTO.has(categoria);
}

/** @param {string} telefono */
export function telefonoPresupuestoValido(telefono) {
  return /^\+?[\d\s().-]+$/.test(telefono) && telefono.replace(/\D/g, "").length >= 9 && telefono.replace(/\D/g, "").length <= 15;
}
