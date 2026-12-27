import { X } from "lucide-react";

export interface ToastNotice {
  id: number;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastBarProps {
  toast: ToastNotice | null;
  onDismiss: () => void;
}

/** Aviso discreto con opción de deshacer, coherente con Monografía de Archivo. */
export function ToastBar({ toast, onDismiss }: ToastBarProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-[13px] text-foreground shadow-lg shadow-black/10 animate-pop-in"
    >
      <span className="min-w-0 truncate">{toast.message}</span>
      {toast.onUndo && (
        <button
          type="button"
          onClick={() => {
            toast.onUndo?.();
            onDismiss();
          }}
          className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[12px] font-medium text-accent transition-colors hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          {toast.undoLabel ?? "Deshacer"}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Cerrar notificación"
        className="grid size-6 shrink-0 place-items-center rounded text-faded hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
