import { describe, it, expect } from "vitest";
import { estadoFrescura, etiquetaFrescura, etiquetaMesAno, etiquetaPublicaFrescura, rutaFichaNegocio } from "../../../shared/frescura.mjs";
import { firmarTokenFrescura, verificarTokenFrescura } from "../../../shared/frescura-token.mjs";

const ahora = new Date("2026-12-21T12:00:00Z");
const hace = (d: number) => new Date(ahora.getTime() - d * 86400000).toISOString();

describe("estado de frescura", () => {
  it("sin confirmar", () => {
    expect(estadoFrescura(null, ahora)).toEqual({ estado: "pendiente", dias: null });
    expect(etiquetaFrescura(undefined, ahora)).toBe("Pendiente de confirmar");
  });
  it("<90 días al día", () => {
    expect(estadoFrescura(hace(10), ahora).estado).toBe("al_dia");
    expect(etiquetaFrescura(hace(10), ahora)).toBe("Al día · confirmado hace 10 días");
    expect(etiquetaFrescura(hace(0), ahora)).toBe("Al día · confirmado hoy");
    expect(etiquetaFrescura(hace(1), ahora)).toBe("Al día · confirmado hace 1 día");
    expect(estadoFrescura(hace(89), ahora).estado).toBe("al_dia");
  });
  it(">=90 días conviene revisar", () => {
    expect(estadoFrescura(hace(90), ahora).estado).toBe("revisar");
    expect(etiquetaFrescura(hace(120), ahora)).toBe("Conviene revisar · confirmado hace 120 días");
  });
  it("etiquetas mes/año y públicas", () => {
    expect(etiquetaMesAno("2026-12-05T10:00:00Z")).toBe("dic 2026");
    expect(etiquetaMesAno("2026-12-31T23:30:00Z")).toBe("ene 2027");
    expect(etiquetaPublicaFrescura(null)).toBe("");
    expect(etiquetaPublicaFrescura("2026-12-05T10:00:00Z")).toBe("Datos confirmados por el propietario · dic 2026");
    expect(rutaFichaNegocio({ categoria_slug: "a", ciudad_slug: "b", slug: "c" })).toBe("/a/b/centro/c");
  });
});

describe("tokens HMAC", () => {
  const s = "secreto-test";
  it("firma y verifica", () => {
    const t = firmarTokenFrescura("abc", s, { ahora });
    expect(verificarTokenFrescura(t, s, ahora)).toMatchObject({ ok: true, negocioId: "abc" });
  });
  it("rechaza firma alterada o secreto distinto", () => {
    const t = firmarTokenFrescura("abc", s, { ahora });
    expect(verificarTokenFrescura(t + "x", s, ahora)).toMatchObject({ ok: false });
    expect(verificarTokenFrescura(t, "otro", ahora)).toEqual({ ok: false, error: "firma" });
    const [, f] = t.split(".");
    const falso = Buffer.from(JSON.stringify({ n: "otro", e: 9999999999 })).toString("base64url") + "." + f;
    expect(verificarTokenFrescura(falso, s, ahora)).toEqual({ ok: false, error: "firma" });
    expect(verificarTokenFrescura("basura", s, ahora)).toEqual({ ok: false, error: "formato" });
  });
  it("caduca a los 30 días", () => {
    const t = firmarTokenFrescura("abc", s, { ahora });
    expect(verificarTokenFrescura(t, s, new Date(ahora.getTime() + 29 * 86400000)).ok).toBe(true);
    expect(verificarTokenFrescura(t, s, new Date(ahora.getTime() + 31 * 86400000))).toEqual({ ok: false, error: "caducado" });
  });
});
