export const BASE_URL: string;
export const PROTOCOLOS_SOPORTADOS: string[];
export const PROTOCOLO_DEFECTO: string;
export const CATEGORIAS_MCP: { slug: string; nombre: string }[];
export const MCP_TOOLS: Array<{
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}>;

export function esCategoriaValida(slug: unknown): boolean;
export function getCategoriaMcp(slug: unknown): { slug: string; nombre: string } | null;
export function slugify(texto: unknown): string;
export function hashTokenMcp(token: unknown): string;
export function generarTokenMcp(): { token: string; hash: string; prefix: string };
export function extraerTokenMcp(headers: Record<string, string | string[] | undefined> | undefined): string;
export function urlPublicaNegocio(input: {
  categoria_slug: string;
  ciudad_slug: string;
  barrio_slug?: string | null;
  slug: string;
}): string;
export function negociarProtocolo(requested: unknown): string;
export function jsonRpcOk(id: unknown, result: unknown): { jsonrpc: "2.0"; id: unknown; result: unknown };
export function jsonRpcError(
  id: unknown,
  code: number,
  message: string,
  data?: unknown,
): { jsonrpc: "2.0"; id: unknown; error: { code: number; message: string; data?: unknown } };
export function toolOk(payload: unknown): { content: { type: "text"; text: string }[] };
export function toolError(
  message: string,
  extra?: Record<string, unknown>,
): { isError: true; content: { type: "text"; text: string }[] };
export function normalizarNegocioCrear(args: unknown):
  | {
      ok: true;
      data: {
        slug: string;
        nombre: string;
        categoria_slug: string;
        ciudad_slug: string;
        ciudad_nombre: string;
        barrio_slug: string;
        barrio_nombre: string;
        direccion: string;
        telefono: string | null;
        web: string | null;
        email: string | null;
        descripcion: string | null;
        servicios_destacados: string[];
        horario: string | null;
        url_google_maps: string | null;
        lat: number | null;
        lng: number | null;
      };
    }
  | { ok: false; error: string };
export function normalizarNegocioActualizar(args: unknown):
  | {
      ok: true;
      data: {
        negocio_slug?: string;
        negocio_id?: string;
        patch: Record<string, unknown>;
      };
    }
  | { ok: false; error: string };
