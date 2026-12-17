// When a tab survives a deployment, its lazy imports may refer to retired assets.
// Reload at most once in a short interval per tab; never loop on an outage.
const key = "vem:chunk-recovery-at";
export function errorDeModulo(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|loading chunk [\w-]+ failed|unable to preload css|failed to load module script/i.test(msg);
}
export function recuperarCarga(): boolean {
  if (navigator.onLine === false) return false;
  try {
    const now = Date.now();
    const anterior = Number(sessionStorage.getItem(key) || "0");
    if (now - anterior < 120000) return false;
    sessionStorage.setItem(key, String(now));
    window.location.reload();
    return true;
  } catch {
    // Storage denied: show the manual recovery UI rather than risk a reload loop.
    return false;
  }
}
