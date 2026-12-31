import PaginaLegal from "./PaginaLegal";
import usePlanesAnualesTerminados from "@/lib/usePlanesAnualesTerminados";
import { TEXTO_IVA, TITULAR, TEXTO_FUNDADOR_HASTA, TEXTO_PRECIOS_SEMANALES, TEXTO_EXCLUSIVIDAD_SEMANAL, TEXTO_FIN_PLANES_ANUALES } from "@/lib/destacadosContrato";

export default function CondicionesContratacionPage() {
  const terminados = usePlanesAnualesTerminados();
  return (
    <PaginaLegal
      titulo="Condiciones de contratación"
      descripcion="Condiciones del destacado de pago en Visto en Maps: precio sin IVA, contratación y renovación."
      ruta="condiciones-contratacion"
      actualizado="31 de diciembre de 2026"
      secciones={[
        {
          titulo: "Quién presta el servicio y quién cobra",
          parrafos: [
            `${TITULAR.nombre} es una ${TITULAR.forma}. Presta el servicio de destacado y es quien cobra.`,
            `Domicilio: ${TITULAR.direccion}. EIN: ${TITULAR.ein}. Contacto: ${TITULAR.email}.`,
          ],
        },
        {
          titulo: "Qué se contrata",
          parrafos: [
            "El servicio es para empresas y profesionales (B2B). Consiste en destacar una ficha ya aprobada en el directorio: aparece la primera y marcada en su categoría, dentro del ámbito contratado (código postal, ciudad, comunidad autónoma o toda España), y el enlace a su web se puede seguir.",
            terminados ? TEXTO_FIN_PLANES_ANUALES : TEXTO_FUNDADOR_HASTA,
            TEXTO_PRECIOS_SEMANALES,
            (terminados ? "Los planes anuales" : "La Tarifa Fundador y el Pack Agencias") + " son pagos únicos anuales, sin renovación automática. Al terminar el año, para seguir hay que contratar de nuevo.",
            "Los Destacados semanales se renuevan automáticamente cada semana. Para detener las siguientes renovaciones, escribe a hola@vistoenmaps.com.",
            (terminados ? TEXTO_EXCLUSIVIDAD_SEMANAL : "Desde el 1 de enero de 2027: 1 sola plaza exclusiva por categoría y zona en los Destacados semanales, en cada nivel: código postal, ciudad, comunidad autónoma y toda España."),
            ...(terminados ? [] : ["Hasta el 31 de diciembre de 2026, en una categoría solo puede haber un destacado nacional o destacados regionales, no las dos cosas a la vez. Dentro de una comunidad, una categoría solo tiene un destacado regional."]),
          ],
        },
        {
          titulo: "Precio e impuestos",
          parrafos: [
            TEXTO_IVA,
            "En el pago se piden los datos de facturación (empresa, NIF y dirección). Stripe emite la factura con esos datos. El importe cargado es exactamente el precio indicado, sin añadir impuestos.",
          ],
        },
        {
          titulo: "Pago y activación",
          parrafos: [
            "El pago se hace con tarjeta o Bizum, en euros, a través de Stripe. Al empezar se reserva la plaza 30 minutos. Si el pago no se completa, la reserva se cancela y la plaza queda libre.",
            "Cuando se confirma el pago, activamos el destacado. La ficha tiene que estar aprobada.",
          ],
        },
        {
          titulo: "Cancelación",
          parrafos: [
            "Antes de pagar se puede abandonar el proceso. Una vez activado el destacado no hay devolución ni cancelación del periodo contratado. El detalle está en la página de cancelaciones.",
          ],
        },
      ]}
    />
  );
}
