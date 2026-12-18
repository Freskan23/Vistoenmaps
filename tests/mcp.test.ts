import { describe, expect, it } from "vitest";
import categoriasJson from "../client/src/data/categorias.json";
import handler from "../api/mcp";
import {
  CATEGORIAS_MCP,
  MCP_TOOLS,
  esCategoriaValida,
  extraerTokenMcp,
  generarTokenMcp,
  hashTokenMcp,
  negociarProtocolo,
  normalizarNegocioActualizar,
  normalizarNegocioCrear,
  slugify,
  urlPublicaNegocio,
} from "../shared/mcp.mjs";

function mockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown;
  let ended = false;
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
      ended = true;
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
    get ended() {
      return ended;
    },
  };
  return res;
}

describe("shared/mcp.mjs", () => {
  it("mantiene alineadas todas las categorías con client/src/data/categorias.json", () => {
    expect(CATEGORIAS_MCP.length).toBe(categoriasJson.length);
    for (const cat of categoriasJson) {
      expect(esCategoriaValida(cat.slug)).toBe(true);
    }
    expect(esCategoriaValida("categoria-inventada")).toBe(false);
  });

  it("genera tokens seguros vem_mcp_<32 hex> con hash SHA-256 y prefijo de 12 caracteres", () => {
    const t = generarTokenMcp();
    expect(t.token).toMatch(/^vem_mcp_[0-9a-f]{32}$/);
    expect(t.prefix).toBe(t.token.slice(0, 12));
    expect(t.hash).toBe(hashTokenMcp(t.token));
    expect(t.hash).toHaveLength(64);
  });

  it("extrae token tanto de Authorization Bearer como de x-api-key", () => {
    expect(extraerTokenMcp({ authorization: "Bearer vem_mcp_abc123" })).toBe("vem_mcp_abc123");
    expect(extraerTokenMcp({ "x-api-key": "vem_mcp_xyz789" })).toBe("vem_mcp_xyz789");
    expect(extraerTokenMcp({})).toBe("");
  });

  it("normaliza slugs y URLs públicas correctamente", () => {
    expect(slugify("Clínica Dental Ñoño & Hijos")).toBe("clinica-dental-nono-hijos");
    expect(
      urlPublicaNegocio({
        categoria_slug: "dentistas",
        ciudad_slug: "madrid",
        barrio_slug: "salamanca",
        slug: "clinica-dental-madrid",
      }),
    ).toBe("https://vistoenmaps.com/dentistas/madrid/salamanca/clinica-dental-madrid");
  });

  it("negocia versiones de protocolo MCP 2025-03-26 y 2024-11-05", () => {
    expect(negociarProtocolo("2025-03-26")).toBe("2025-03-26");
    expect(negociarProtocolo("2024-11-05")).toBe("2024-11-05");
    expect(negociarProtocolo("2099-01-01")).toBe("2025-03-26");
  });

  it("valida y normaliza crear_negocio rechazando categorías o campos inválidos", () => {
    const badCat = normalizarNegocioCrear({
      nombre: "Fontanería Sol",
      categoria_slug: "inexistente",
      ciudad: "Madrid",
      direccion: "Calle Mayor 10",
    });
    expect(badCat.ok).toBe(false);

    const badCp = normalizarNegocioCrear({
      nombre: "Fontanería Sol",
      categoria_slug: "fontaneros",
      ciudad: "Madrid",
      direccion: "Calle Mayor 10",
      codigo_postal: "2800",
    });
    expect(badCp.ok).toBe(false);

    const ok = normalizarNegocioCrear({
      nombre: "Fontanería Sol",
      categoria_slug: "fontaneros",
      ciudad: "Madrid",
      barrio: "Chamberí",
      direccion: "Calle Mayor 10",
      codigo_postal: "28010",
      web: "fontaneriasol.es",
      email: "Hola@FontaneriaSol.es",
      servicios_destacados: ["Urgencias 24h", "Fugas"],
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.data.slug).toBe("fontaneria-sol-madrid");
      expect(ok.data.barrio_slug).toBe("chamberi");
      expect(ok.data.web).toBe("https://fontaneriasol.es");
      expect(ok.data.email).toBe("hola@fontaneriasol.es");
      expect(ok.data.direccion).toBe("Calle Mayor 10, 28010, Madrid");
    }
  });

  it("valida actualizar_negocio exigiendo identificador y al menos un campo", () => {
    expect(normalizarNegocioActualizar({ telefono: "600000000" }).ok).toBe(false);
    expect(normalizarNegocioActualizar({ negocio_slug: "test-madrid" }).ok).toBe(false);
    const upd = normalizarNegocioActualizar({
      negocio_slug: "test-madrid",
      telefono: "600123123",
      horario: "L-V 9:00-20:00",
    });
    expect(upd.ok).toBe(true);
    if (upd.ok) {
      expect(upd.data.patch).toEqual({
        telefono: "600123123",
        horario: "L-V 9:00-20:00",
      });
    }
  });

  it("expone las 5 herramientas MCP esperadas", () => {
    expect(MCP_TOOLS.map((t) => t.name)).toEqual([
      "listar_categorias",
      "buscar_negocios",
      "crear_negocio",
      "actualizar_negocio",
      "mis_altas",
    ]);
  });
});

describe("api/mcp HTTP & auth", () => {
  it("responde 204 con cabeceras CORS en OPTIONS", async () => {
    const res = mockRes();
    await handler({ method: "OPTIONS", headers: {} } as any, res as any);
    expect(res.statusCode).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe("*");
    expect(res.ended).toBe(true);
  });

  it("responde 405 con info en GET", async () => {
    const res = mockRes();
    await handler({ method: "GET", headers: {} } as any, res as any);
    expect(res.statusCode).toBe(405);
    expect(res.headers["allow"]).toBe("POST, OPTIONS");
  });

  it("responde 401 JSON-RPC cuando falta la clave de colaborador", async () => {
    const res = mockRes();
    await handler(
      {
        method: "POST",
        headers: {},
        body: { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
      } as any,
      res as any,
    );
    expect(res.statusCode).toBe(401);
    expect((res.body as any)?.jsonrpc).toBe("2.0");
    expect((res.body as any)?.id).toBe(1);
    expect((res.body as any)?.error?.code).toBe(-32001);
  });

  it("responde 400 JSON-RPC ante JSON mal formado", async () => {
    const res = mockRes();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer vem_mcp_fake" },
        body: "{malformed",
      } as any,
      res as any,
    );
    expect(res.statusCode).toBe(400);
    expect((res.body as any)?.error?.code).toBe(-32700);
  });
});
