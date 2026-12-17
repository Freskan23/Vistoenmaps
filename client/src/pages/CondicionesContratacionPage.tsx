import PaginaLegal from "./PaginaLegal";
import { TEXTO_IVA, TITULAR } from "@/lib/destacadosContrato";

export default function CondicionesContratacionPage() {
  return (
    <PaginaLegal
      titulo="Condiciones de contratación"
      descripcion="Condiciones del destacado de pago en Visto en Maps: precio sin IVA, pago único y sin renovación automática."
      ruta="condiciones-contratacion"
      actualizado="17 de diciembre de 2026"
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
            "El servicio es para empresas y profesionales (B2B). Consiste en destacar una ficha ya aprobada en el directorio: aparece la primera y marcada en su categoría, dentro de una comunidad autónoma o en toda España, y el enlace a su web se puede seguir.",
            "El destacado regional cuesta 100 €/año (sin IVA). El destacado nacional cuesta 1.100 €/año (sin IVA). El pago es único y cubre un año desde la activación. No hay renovación automática: para seguir otro año hay que contratar de nuevo.",
            "Hay diez plazas de lanzamiento regionales y diez nacionales. En una categoría solo puede haber un destacado nacional o destacados regionales, no las dos cosas a la vez. Dentro de una comunidad, una categoría solo tiene un destacado regional.",
          ],
        },
        {
          titulo: "Precio e impuestos",
          parrafos: [
            TEXTO_IVA,
            "En el pago se piden los datos de facturación (empresa, NIF y dirección). Stripe emite la factura con esos datos. El importe cargado es exactamente 100 € o 1.100 €, sin añadir impuestos.",
          ],
        },
        {
          titulo: "Pago y activación",
          parrafos: [
            "El pago se hace con tarjeta o Bizum, en euros, a través de Stripe. Al empezar se reserva la plaza 30 minutos. Si el pago no se completa, la reserva se cancela y la plaza queda libre.",
            "Cuando Stripe confirma el cobro, el destacado se activa solo. No hace falta un nuevo despliegue de la web. La ficha tiene que estar aprobada y vinculada a la cuenta que paga.",
          ],
        },
        {
          titulo: "Cancelación",
          parrafos: [
            "Antes de pagar se puede abandonar el proceso. Una vez activado el destacado no hay devolución ni cancelación del año contratado. El detalle está en la página de cancelaciones.",
          ],
        },
      ]}
    />
  );
}
