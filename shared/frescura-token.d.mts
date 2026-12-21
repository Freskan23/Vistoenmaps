export declare function firmarTokenFrescura(negocioId: string, secreto: string, opciones?: { ahora?: string | number | Date; dias?: number }): string;
export declare function verificarTokenFrescura(token: string, secreto: string, ahora?: Date): { ok: true; negocioId: string; expira: string } | { ok: false; error: "formato" | "firma" | "caducado" };
