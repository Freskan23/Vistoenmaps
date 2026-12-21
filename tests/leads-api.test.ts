import { describe, expect, it } from "vitest";
import handler, { construirNotaLeads } from "../api/leads";
import { admitePresupuestoGestionado as sharedAdmite } from "../shared/leads.mjs";
import { admitePresupuestoGestionado as clientAdmite } from "../client/src/lib/leads";

function mockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown;
  const res = {
    setHeader(key: string, value: string) {
      headers[key.toLowerCase()] = value;
      return res;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(data: unknown) {
      body = data;
      return res;
    },
    end() {
      return res;
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
    get headers() {
      return headers;
    },
  };
  return res;
}

describe("api/leads", () => {
  it("devuelve 401 en GET sin autorización en vez de 500", async () => {
    const res = mockRes();
    await handler({ method: "GET", headers: {} } as any, res as any);
    expect(res.statusCode).toBe(401);
    expect(res.headers["cache-control"]).toBe("no-store");
  });

  it("devuelve 405 en métodos no soportados", async () => {
    const res = mockRes();
    await handler({ method: "DELETE", headers: {} } as any, res as any);
    expect(res.statusCode).toBe(405);
    expect(res.headers["allow"]).toBe("GET, POST");
  });

  it("mantiene alineado shared/leads.mjs con client/src/lib/leads.ts", () => {
    for (const slug of ["reformas", "cerrajeros", "fontaneros", "dentistas", "psicologos", "desconocido"]) {
      expect(sharedAdmite(slug)).toBe(clientAdmite(slug));
    }
  });
  it("oculta la nota de aviso cuando lead_negocio y lead_recordatorio están activas", () => {
    expect(
      construirNotaLeads([
        { clave: "lead_negocio", activo: true, disponible: true },
        { clave: "lead_recordatorio", activo: true, disponible: true },
      ]),
    ).toBe("");
    expect(
      construirNotaLeads([
        { clave: "lead_negocio", activo: false, disponible: false },
        { clave: "lead_recordatorio", activo: false, disponible: false },
      ]),
    ).toContain("siguen inactivas");
  });
});
