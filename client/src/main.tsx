import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { iniciarFaviconVivo } from "./lib/faviconVivo";

import { recuperarCarga } from "./lib/recuperarCarga";

// Vite emits this when an async chunk or its CSS cannot be fetched.
window.addEventListener("vite:preloadError", (event) => {
  if (recuperarCarga()) event.preventDefault();
});
createRoot(document.getElementById("root")!).render(<App />);

// El ojo del favicon mira y parpadea en la pestaña.
iniciarFaviconVivo();
