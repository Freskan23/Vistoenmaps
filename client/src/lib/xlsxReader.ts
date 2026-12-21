/**
 * Lector ligero de archivos Excel (.xlsx) sin dependencias externas.
 * Lee el directorio central ZIP, descomprime xl/sharedStrings.xml y
 * la primera hoja (xl/worksheets/sheet1.xml) usando DecompressionStream.
 */

interface ZipEntry {
  name: string;
  compressionMethod: number;
  compressedSize: number;
  localHeaderOffset: number;
}

function readUint16(view: DataView, offset: number): number {
  return view.getUint16(offset, true);
}

function readUint32(view: DataView, offset: number): number {
  return view.getUint32(offset, true);
}

function decodeUtf8(bytes: Uint8Array): string {
  return new TextDecoder("utf-8").decode(bytes);
}

function findEocd(bytes: Uint8Array): number {
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      return i;
    }
  }
  return -1;
}

function listZipEntries(bytes: Uint8Array): Map<string, ZipEntry> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = findEocd(bytes);
  if (eocd < 0) throw new Error("El archivo .xlsx no es un ZIP válido.");

  const cdOffset = readUint32(view, eocd + 16);
  const totalEntries = readUint16(view, eocd + 10);
  const entries = new Map<string, ZipEntry>();

  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (readUint32(view, pos) !== 0x02014b50) break;
    const compressionMethod = readUint16(view, pos + 10);
    const compressedSize = readUint32(view, pos + 20);
    const nameLen = readUint16(view, pos + 28);
    const extraLen = readUint16(view, pos + 30);
    const commentLen = readUint16(view, pos + 32);
    const localHeaderOffset = readUint32(view, pos + 42);
    const name = decodeUtf8(bytes.subarray(pos + 46, pos + 46 + nameLen));
    entries.set(name, { name, compressionMethod, compressedSize, localHeaderOffset });
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

async function extractEntryText(bytes: Uint8Array, entry: ZipEntry): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const off = entry.localHeaderOffset;
  if (readUint32(view, off) !== 0x04034b50) {
    throw new Error("Cabecera ZIP corrupta para " + entry.name);
  }
  const nameLen = readUint16(view, off + 26);
  const extraLen = readUint16(view, off + 28);
  const dataStart = off + 30 + nameLen + extraLen;
  const compressed = bytes.subarray(dataStart, dataStart + entry.compressedSize);

  if (entry.compressionMethod === 0) {
    return decodeUtf8(compressed);
  }
  if (entry.compressionMethod === 8) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Tu navegador no soporta la descompresión directa de .xlsx. Guarda el archivo como CSV.");
    }
    const stream = new Blob([compressed as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    const buf = await new Response(stream).arrayBuffer();
    return decodeUtf8(new Uint8Array(buf));
  }
  throw new Error("Método de compresión ZIP no soportado (" + entry.compressionMethod + ").");
}

function unescapeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&amp;/g, "&");
}

function parseSharedStrings(xml: string): string[] {
  const list: string[] = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let m: RegExpExecArray | null;
  while ((m = siRegex.exec(xml)) !== null) {
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tm: RegExpExecArray | null;
    let text = "";
    while ((tm = tRegex.exec(m[1])) !== null) {
      text += unescapeXml(tm[1]);
    }
    list.push(text);
  }
  return list;
}

function colRefToIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, "").toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, col - 1);
}

function parseSheetRows(xml: string, sharedStrings: string[]): string[][] {
  const rows: string[][] = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rm: RegExpExecArray | null;
  while ((rm = rowRegex.exec(xml)) !== null) {
    const cells: string[] = [];
    const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    let cm: RegExpExecArray | null;
    while ((cm = cellRegex.exec(rm[1])) !== null) {
      const attrs = cm[1];
      const body = cm[2];
      const rMatch = attrs.match(/\br="([A-Za-z]+\d+)"/);
      const tMatch = attrs.match(/\bt="([^"]+)"/);
      const type = tMatch ? tMatch[1] : "";
      const colIdx = rMatch ? colRefToIndex(rMatch[1]) : cells.length;

      let value = "";
      if (type === "inlineStr") {
        const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        let tm: RegExpExecArray | null;
        while ((tm = tRegex.exec(body)) !== null) {
          value += unescapeXml(tm[1]);
        }
      } else {
        const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        const raw = vMatch ? unescapeXml(vMatch[1]) : "";
        if (type === "s") {
          const idx = Number(raw);
          value = Number.isInteger(idx) && sharedStrings[idx] !== undefined ? sharedStrings[idx] : "";
        } else {
          value = raw;
        }
      }

      while (cells.length <= colIdx) cells.push("");
      cells[colIdx] = value;
    }
    if (cells.some((c) => c.trim() !== "")) {
      rows.push(cells);
    }
  }
  return rows;
}

export async function leerXlsxBuffer(buffer: ArrayBuffer): Promise<string[][]> {
  const bytes = new Uint8Array(buffer);
  const entries = listZipEntries(bytes);

  const sheetEntry =
    entries.get("xl/worksheets/sheet1.xml") ||
    Array.from(entries.values()).find((e) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(e.name));
  if (!sheetEntry) {
    throw new Error("No se encontró ninguna hoja de cálculo válida dentro del archivo .xlsx.");
  }

  let sharedStrings: string[] = [];
  const ssEntry = entries.get("xl/sharedStrings.xml");
  if (ssEntry) {
    const ssXml = await extractEntryText(bytes, ssEntry);
    sharedStrings = parseSharedStrings(ssXml);
  }

  const sheetXml = await extractEntryText(bytes, sheetEntry);
  return parseSheetRows(sheetXml, sharedStrings);
}
