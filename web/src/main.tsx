import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import App from "./App.tsx";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: true, staleTime: 5_000 },
  },
});

// Si un despliegue reciente reemplazó los chunks lazy, recarga una sola vez automáticamente.
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  const reloadKey = "panificador:chunk-reload";
  if (sessionStorage.getItem(reloadKey) === "1") return;
  sessionStorage.setItem(reloadKey, "1");
  window.location.reload();
});
window.addEventListener("load", () => {
  sessionStorage.removeItem("panificador:chunk-reload");
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
);
