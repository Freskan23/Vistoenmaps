import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Component, ReactNode } from "react";
import { errorDeModulo, recuperarCarga } from "@/lib/recuperarCarga";

interface Props { children: ReactNode }
interface State { hasError: boolean; error: Error | null; recovering: boolean }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null, recovering: false };
  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error) {
    console.error("[Visto en Maps] Error de página", error);
    if (errorDeModulo(error) && recuperarCarga()) this.setState({ recovering: true });
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 p-5 text-[#102e45]">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm" role="alert">
          <img src="/logo-pin.png" alt="Visto en Maps" className="mx-auto w-12 h-12 object-contain mb-5"/>
          <AlertTriangle className="mx-auto text-orange-500 mb-3" size={34}/>
          <h1 className="text-xl font-extrabold">{this.state.recovering ? "Actualizando la página…" : "No se ha podido cargar la página"}</h1>
          <p className="mt-3 text-sm text-slate-600">{this.state.recovering ? "Estamos cargando la versión más reciente." : "Puede tratarse de una actualización o un problema de conexión. Vuelve a intentarlo."}</p>
          <button type="button" onClick={()=>window.location.reload()} className="mt-5 w-full min-h-11 rounded-xl bg-[#102e45] text-white font-bold flex items-center justify-center gap-2"><RotateCcw size={17}/> Recargar página</button>
          <a href="/" className="mt-3 flex items-center justify-center gap-2 min-h-11 text-sm font-bold text-[#102e45]"><Home size={17}/> Volver al inicio</a>
        </section>
      </main>
    );
  }
}
