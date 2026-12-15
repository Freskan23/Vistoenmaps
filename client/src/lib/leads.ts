// Fase piloto: servicios del hogar, sin categorías sanitarias ni otras sensibles.
const categorias = new Set(["reformas","piscinas","energia-solar","mudanzas-trasteros","fontaneros","electricistas","cerrajeros","control-plagas","ventanas-cerramientos","tejados-impermeabilizacion","aislamiento-eficiencia","carpinteria-muebles","pintores","pavimentos-suelos","limpieza","jardineria","reparacion-electrodomesticos","arquitectura","interiorismo-decoracion","tapiceria-cortinas","ascensores","seguridad-alarmas"]);
export function admitePresupuestoGestionado(categoria: string): boolean {
  return categorias.has(categoria);
}
export function telefonoPresupuestoValido(telefono: string): boolean {
  return /^\+?[\d\s().-]+$/.test(telefono) && telefono.replace(/\D/g, "").length >= 9 && telefono.replace(/\D/g, "").length <= 15;
}
