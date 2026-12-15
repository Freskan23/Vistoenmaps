import PaginaLegal from "./PaginaLegal";

export default function PrivacidadPage() {
  return (
    <PaginaLegal
      titulo="Política de privacidad"
      descripcion="Cómo trata Visto en Maps los datos personales: qué se recoge, para qué y cómo ejercer tus derechos."
      ruta="privacidad"
      actualizado="15 de diciembre de 2026"
      secciones={[
        {
          titulo: "Navegar por el directorio no exige darnos datos",
          parrafos: [
            "Puedes consultar cualquier ficha, categoría o ciudad sin registrarte ni facilitar dato personal alguno.",
            "Tratamos los datos que nos facilitas al escribirnos, solicitar ayuda para gestionar un presupuesto o crear una cuenta para gestionar la ficha de tu negocio.",
          ],
        },
        {
          titulo: "Qué datos y para qué",
          parrafos: [
            "Formulario de contacto: nombre, correo electrónico, teléfono si lo indicas y el mensaje. Se usan únicamente para responderte.",
            "Solicitudes de publicidad: nombre del negocio, email, web, sector y ámbito solicitado; se usan para gestionar disponibilidad y contratación. El anuncio solo incluye los datos comerciales aprobados.",
            "Solicitud de presupuesto: nombre, teléfono, correo, servicio, negocio de interés, zona y horario preferido. Los utilizamos para gestionar la petición y contactar contigo. No incluyas información médica ni otros datos sensibles.",
            "Reseñas propias: correo electrónico de acceso (no se publica), identificador de cuenta, alias público, puntuación, comentario y fecha. Los utilizamos para autenticar al autor, moderar y publicar su opinión si se aprueba. Evita incluir datos personales de terceros, información médica u otros datos sensibles. Puedes solicitar la retirada de tu reseña a través de contacto.",
            "Cuenta de negocio: correo electrónico y los datos de la ficha que tú mismo introduces. Se usan para que puedas gestionar tu presencia en el directorio.",
            "La base legal es tu consentimiento al enviar el formulario o crear la cuenta, y el interés legítimo en mantener el directorio actualizado.",
          ],
        },
        {
          titulo: "Datos de negocios publicados en el directorio",
          parrafos: [
            "Las fichas contienen información pública de empresas y profesionales (nombre comercial, dirección, teléfono de contacto, horario y valoraciones publicadas), obtenida de fuentes accesibles al público.",
            "Si eres el titular de un negocio y quieres modificar o retirar su ficha, escríbenos y lo hacemos.",
          ],
        },
        {
          titulo: "Con quién se comparten",
          parrafos: [
            "No vendemos los datos de las solicitudes en esta fase. Si para gestionar un presupuesto es necesario compartir tus datos con un profesional, solicitaremos tu autorización específica antes de hacerlo.",
            "Se emplean proveedores necesarios para que el sitio funcione: alojamiento web y base de datos. Estos proveedores tratan los datos por cuenta nuestra y bajo contrato.",
          ],
        },
        {
          titulo: "Cuánto tiempo se conservan",
          parrafos: [
            "Los mensajes de contacto y las solicitudes de presupuesto se conservan mientras dure la consulta y el tiempo necesario para atender posibles responsabilidades. Los datos de cuenta, mientras la cuenta siga activa. Las reseñas aprobadas permanecen visibles hasta su retirada; las solicitudes de supresión se tramitan mediante el formulario de contacto.",
          ],
        },
        {
          titulo: "Tus derechos",
          parrafos: [
            "Puedes solicitar acceso, rectificación, supresión, limitación, portabilidad u oposición escribiéndonos desde la página de contacto. También puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).",
          ],
        },
      ]}
    />
  );
}
