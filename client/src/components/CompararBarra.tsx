import { useEffect, useState } from "react";
import { Link } from "wouter";
import { leerComparar } from "@/lib/comparar";

export default function CompararBarra() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setIds(leerComparar());
    sync();
    window.addEventListener("vem-comparar", sync);
    return () => window.removeEventListener("vem-comparar", sync);
  }, []);
  if (ids.length < 2) return null;
  return (
    <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#1B4965] text-white px-4 py-2 shadow-lg text-sm">
      <Link href={`/comparar?ids=${ids.join(",")}`}>{`Ver comparación (${ids.length})`}</Link>
    </div>
  );
}
