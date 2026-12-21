import { describe, expect, it } from "vitest";
import { deflateRawSync } from "node:zlib";
import {
  analizarLoteFilas,
  detectarSeparadorCsv,
  filasDesdeMatriz,
  generarPlantillaCsv,
  normalizarFilaAgencia,
  parsearCsvTexto,
  resolverCategoriaSlug,
} from "../../../shared/agencias-csv.mjs";
import { leerXlsxBuffer } from "./xlsxReader";

function buildMinimalZip(files: Record<string, string>): ArrayBuffer {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const [name, content] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const rawBytes = encoder.encode(content);
    const compressed = new Uint8Array(deflateRawSync(rawBytes));

    const local = new Uint8Array(30 + nameBytes.length + compressed.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 8, true);
    lv.setUint32(18, compressed.length, true);
    lv.setUint32(22, rawBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    local.set(compressed, 30 + nameBytes.length);
    localParts.push(local);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 8, true);
    cv.setUint32(20, compressed.length, true);
    cv.setUint32(24, rawBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length;
  }

  const cdSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, centralParts.length, true);
  ev.setUint16(10, centralParts.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);

  const total = offset + cdSize + eocd.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const p of [...localParts, ...centralParts, eocd]) {
    out.set(p, pos);
    pos += p.length;
  }
  return out.buffer;
}

describe("agencias-csv", () => {
  it("genera plantilla UTF-8 con BOM y separador ; válida en round-trip", () => {
    const csv = generarPlantillaCsv();
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(detectarSeparadorCsv(csv)).toBe(";");
    const matriz = parsearCsvTexto(csv);
    expect(matriz.length).toBe(2);
    const parsed = filasDesdeMatriz(matriz);
    expect(parsed.ok).toBe(true);
    expect(parsed.filas[0].nombre).toContain("Ejemplo");
    expect(parsed.filas[0].categoria_slug).toBe("cerrajeros");
  });

  it("parsea CSV con comas, comillas escapadas, saltos internos y tildes", () => {
    const csv = [
      'Nombre,Categoría,Ciudad,Dirección,Teléfono,Web,Descripción',
      '"Clínica Dental Niño, S.L.","Dentistas","Córdoba","C/ Escritora Cecilia, 3","604 47 52 45","clinicanino.es","Especialistas en ""ortodoncia""\ny estética"',
    ].join("\n");
    expect(detectarSeparadorCsv(csv)).toBe(",");
    const matriz = parsearCsvTexto(csv);
    const parsed = filasDesdeMatriz(matriz);
    expect(parsed.ok).toBe(true);
    const norm = normalizarFilaAgencia(parsed.filas[0], 2);
    expect(norm.ok).toBe(true);
    expect(norm.data?.categoria_slug).toBe("dentistas");
    expect(norm.data?.web).toBe("https://clinicanino.es/");
    expect(norm.data?.ciudad_slug).toBe("cordoba");
    expect(norm.data?.descripcion).toContain('"ortodoncia"');
  });

  it("resuelve categorías por slug o por nombre con tildes y sugiere si no existe", () => {
    expect(resolverCategoriaSlug("control-plagas").slug).toBe("control-plagas");
    expect(resolverCategoriaSlug("Control de plagas").slug).toBe("control-plagas");
    expect(resolverCategoriaSlug("Psicólogos").slug).toBe("psicologos");
    const bad = resolverCategoriaSlug("cerrajero");
    expect(bad.slug).toBeNull();
    expect(bad.sugerencias).toContain("cerrajeros");
  });

  it("detecta duplicados dentro del mismo lote y respeta el límite de filas", () => {
    const lote = analizarLoteFilas(
      [
        { nombre: "Fontanería Sol", categoria_slug: "fontaneros", ciudad: "Sevilla", direccion: "Calle Sol 10", telefono: "954111222" },
        { nombre: "Fontanería Sol", categoria_slug: "fontaneros", ciudad: "Sevilla", direccion: "Calle Sol 10", telefono: "954111222" },
        { nombre: "Fontanería Luna", categoria_slug: "fontaneros", ciudad: "Sevilla", direccion: "Av. Luna 5", telefono: "954111222" },
        { nombre: "Sin Cat", categoria_slug: "no-existe", ciudad: "Madrid", direccion: "Calle 1" },
      ],
      3,
    );
    expect(lote.truncado).toBe(true);
    expect(lote.resumen.validas).toBe(1);
    expect(lote.resumen.duplicadosArchivo).toBe(2);
  });

  it("extrae coordenadas de google_maps_url cuando no se indican lat/lng", () => {
    const res = normalizarFilaAgencia(
      {
        nombre: "Taller Norte",
        categoria_slug: "talleres-mecanicos",
        ciudad: "Bilbao",
        direccion: "Calle Norte 8",
        google_maps_url: "https://www.google.com/maps/place/Taller+Norte/@43.263,-2.935,17z/data=!3d43.26301!4d-2.93499",
      },
      2,
    );
    expect(res.ok).toBe(true);
    expect(res.data?.lat).toBeCloseTo(43.26301, 4);
    expect(res.data?.lng).toBeCloseTo(-2.93499, 4);
  });

  it("lee un archivo .xlsx comprimido con sharedStrings", async () => {
    const ssXml =
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      "<si><t>nombre</t></si><si><t>categoria_slug</t></si><si><t>ciudad</t></si><si><t>direccion</t></si>" +
      "<si><t>Reformas Núñez</t></si><si><t>reformas</t></si><si><t>Málaga</t></si><si><t>Calle Larios 5</t></si>" +
      "</sst>";
    const sheetXml =
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
      '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>' +
      '<row r="2"><c r="A2" t="s"><v>4</v></c><c r="B2" t="s"><v>5</v></c><c r="C2" t="s"><v>6</v></c><c r="D2" t="s"><v>7</v></c></row>' +
      "</sheetData></worksheet>";
    const buf = buildMinimalZip({
      "xl/sharedStrings.xml": ssXml,
      "xl/worksheets/sheet1.xml": sheetXml,
    });
    const matriz = await leerXlsxBuffer(buf);
    const parsed = filasDesdeMatriz(matriz);
    expect(parsed.ok).toBe(true);
    expect(parsed.filas).toHaveLength(1);
    expect(parsed.filas[0].nombre).toBe("Reformas Núñez");
    expect(parsed.filas[0].ciudad).toBe("Málaga");
  });
});
