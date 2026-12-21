import test from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_EMAIL_DEFAULT,
  ADMIN_FROM,
  obtenerAdminEmail,
  escaparHtml,
  construirEmailNuevaOpinion,
  construirEmailNuevoNegocio,
  construirEmailLoteAgencia,
  enviarEmailAdmin,
} from "../shared/notificar-admin.mjs";

test("obtenerAdminEmail usa ADMIN_EMAIL si existe y hace fallback al email de Edu", () => {
  assert.equal(obtenerAdminEmail({}), ADMIN_EMAIL_DEFAULT);
  assert.equal(obtenerAdminEmail({ ADMIN_EMAIL: "  " }), ADMIN_EMAIL_DEFAULT);
  assert.equal(obtenerAdminEmail({ ADMIN_EMAIL: "otro@vistoenmaps.com" }), "otro@vistoenmaps.com");
});

test("construirEmailNuevaOpinion escapa HTML y enlaza a /admin/opiniones", () => {
  const { subject, html } = construirEmailNuevaOpinion({
    negocioNombre: "Cerrajeros <Test>",
    fichaRuta: "/cerrajeros/madrid/chamartin/test",
    alias: "Mario",
    estrellas: 5,
    comentario: "Muy rápido <script>alert(1)</script>",
    servicio: "Apertura 24h",
    origen: "qr",
  });
  assert.equal(subject, "Nueva reseña pendiente: Cerrajeros <Test> (5★)");
  assert.ok(html.includes("https://vistoenmaps.com/admin/opiniones"));
  assert.ok(html.includes("https://vistoenmaps.com/cerrajeros/madrid/chamartin/test"));
  assert.ok(html.includes("QR de mostrador"));
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
});

test("construirEmailNuevoNegocio soporta alta y reclamacion y enlaza a /admin/negocios", () => {
  const alta = construirEmailNuevoNegocio({
    tipo: "alta",
    nombre: "Fontanería Sol",
    categoria: "fontaneros",
    ciudad: "Madrid",
    email: "hola@sol.es",
    telefono: "600111222",
  });
  assert.equal(alta.subject, "Nuevo negocio pendiente de aprobar: Fontanería Sol");
  assert.ok(alta.html.includes("https://vistoenmaps.com/admin/negocios"));
  assert.ok(!alta.html.includes("supabase.com/dashboard"));

  const rec = construirEmailNuevoNegocio({
    tipo: "reclamacion",
    nombre: "Webker",
    fichaNombre: "Webker | Diseño Web y SEO",
    ciudad: "Vitoria",
  });
  assert.equal(rec.subject, "Nueva reclamación pendiente: Webker | Diseño Web y SEO");
  assert.ok(rec.html.includes("Nueva reclamación de ficha"));
});

test("construirEmailLoteAgencia enlaza a /admin/agencias", () => {
  const { subject, html } = construirEmailLoteAgencia({
    agenciaNombre: "Agencia SEO Local",
    archivoNombre: "clientes.xlsx",
    creadas: 12,
    actualizadas: 3,
    estadoPublicacion: "pendiente",
  });
  assert.ok(subject.includes("pendiente de aprobar"));
  assert.ok(subject.includes("12 nuevas, 3 act."));
  assert.ok(html.includes("https://vistoenmaps.com/admin/agencias"));
});

test("enviarEmailAdmin llama a Resend con remitente oficial y gestiona falta de API key", async () => {
  const sinKey = await enviarEmailAdmin({ subject: "Test", html: "<p>Hi</p>", apiKey: "" });
  assert.equal(sinKey.ok, false);

  let captured = null;
  const mockFetch = async (url, opts) => {
    captured = { url, opts, body: JSON.parse(opts.body) };
    return {
      ok: true,
      status: 200,
      async json() {
        return { id: "re_123" };
      },
    };
  };

  const res = await enviarEmailAdmin({
    subject: "Asunto prueba",
    html: "<p>Hola</p>",
    apiKey: "re_test_key",
    to: ADMIN_EMAIL_DEFAULT,
    fetchImpl: mockFetch,
  });

  assert.equal(res.ok, true);
  assert.equal(res.id, "re_123");
  assert.equal(captured.url, "https://api.resend.com/emails");
  assert.equal(captured.body.from, ADMIN_FROM);
  assert.deepEqual(captured.body.to, [ADMIN_EMAIL_DEFAULT]);
  assert.equal(escaparHtml('<"a"&>'), "&lt;&quot;a&quot;&amp;&gt;");
});
