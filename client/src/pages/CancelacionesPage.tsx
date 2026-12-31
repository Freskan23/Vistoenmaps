import PaginaLegal from "./PaginaLegal";
import usePlanesAnualesTerminados from "@/lib/usePlanesAnualesTerminados";
import { TITULAR } from "@/lib/destacadosContrato";

export default function CancelacionesPage() {
  const terminados = usePlanesAnualesTerminados();
  return (
    <PaginaLegal
      titulo="Política de cancelaciones"
      descripcion="Cancelación y renovación de los destacados en Visto en Maps. Sin devolución una vez activado."
      ruta="cancelaciones"
      actualizado="31 de diciembre de 2026"
      secciones={[
        {
          titulo: "Antes de pagar",
          parrafos: [
            "La plaza se reserva 30 minutos al abrir el pago. Si no se completa, la reserva caduca y otra ficha puede ocuparla. Cerrar la página de pago no genera ningún cargo.",
          ],
        },
        {
          titulo: "Una vez activado",
          parrafos: [
            "No hay devolución cuando el destacado ya está activo. El periodo contratado sigue hasta su fecha de fin. No se cancela a mitad de periodo ni se cambia por otra categoría o zona.",
            `${TITULAR.nombre} no acepta reembolsos de destacados activados. Para cualquier duda: ${TITULAR.email}.`,
          ],
        },
        {
          titulo: "Renovación",
          parrafos: [
            (terminados ? "Los planes anuales contratados hasta el 31 de diciembre de 2026" : "La Tarifa Fundador y el Pack Agencias") + " no se renuevan solos. Al terminar el periodo contratado el destacado pasa a expirado y la ficha deja de ir la primera. No se vuelve a cobrar. Si se quiere seguir, hay que contratarlo otra vez al precio vigente, que se muestra sin IVA.",
            "Los Destacados semanales se renuevan automáticamente cada semana. Para detener las siguientes renovaciones, escribe a hola@vistoenmaps.com.",
            "Unos 30 días y 7 días antes del fin se avisa por correo, cuando ese aviso está activado, con un enlace para recontratar.",
          ],
        },
      ]}
    />
  );
}
