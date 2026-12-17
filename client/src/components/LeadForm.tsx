import { useState } from "react";
import { registrar } from "@/lib/metricas";
import { admitePresupuestoGestionado } from "@/lib/leads";

export default function LeadForm({ ruta, categoria, ciudad, negocio }: { ruta: string; categoria: string; ciudad: string; negocio?: string }) {
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [ok, setOk] = useState(false);
  const [error, setError] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [consentimiento, setConsentimiento] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!admitePresupuestoGestionado(categoria)) return;
    if (!consentimiento) { setError("Hace falta el consentimiento para tratar la solicitud."); return; }
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nombre, email, telefono, mensaje, ruta, categoria, ciudad, negocio, consentimiento, empresa }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) { setError(json.error || "No se ha enviado."); return; }
    registrar("lead_solicitud", ruta);
    setOk(true);
  }

  if (!admitePresupuestoGestionado(categoria)) return null;
  if (ok) return <p className="text-sm text-emerald-800">Solicitud guardada. Solo llegará a un profesional si ha autorizado recibir contactos. Ahora mismo ese envío está apagado.</p>;
  return (
    <form onSubmit={enviar} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
      <h2 className="font-bold">Pedir presupuesto</h2>
      <input className="w-full border rounded-lg p-2 text-sm" required placeholder="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      <input className="w-full border rounded-lg p-2 text-sm" required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="w-full border rounded-lg p-2 text-sm" required placeholder="Teléfono (9 dígitos)" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
      <textarea className="w-full border rounded-lg p-2 text-sm" required minLength={10} placeholder="Qué necesitas" value={mensaje} onChange={(e) => setMensaje(e.target.value)} />
      <input className="hidden" tabIndex={-1} autoComplete="off" value={empresa} onChange={(e) => setEmpresa(e.target.value)} aria-hidden="true" />
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={consentimiento} onChange={(e) => setConsentimiento(e.target.checked)} /> Acepto que Visto en Maps trate estos datos para gestionar la solicitud, según la política de privacidad.</label>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button className="rounded-full bg-[#1B4965] text-white px-4 py-2 text-sm" type="submit" disabled={!consentimiento}>Enviar solicitud</button>
    </form>
  );
}
