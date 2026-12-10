import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

interface TaskCircleProps {
  completed: boolean;
  /** Hecha justamente el día que se está mirando: se pinta viva, no apagada. */
  fresh: boolean;
  small?: boolean;
  /** Estado transitorio mientras corre la micro-animación de completado. */
  completing?: boolean;
  onToggle: () => void;
}

export function TaskCircle({ completed, fresh, small, completing: completingProp, onToggle }: TaskCircleProps) {
  const [localCompleting, setLocalCompleting] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalCompleting(false);
  }, [completed]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const isCompleting = completingProp ?? localCompleting;
  const isDone = completed || isCompleting;
  const isFresh = fresh || isCompleting;

  const handleClick = () => {
    if (isCompleting) return;
    if (!completed) {
      setLocalCompleting(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setLocalCompleting(false), 460);
    }
    onToggle();
  };

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isDone}
      aria-label={isDone ? "Marcar como pendiente" : "Marcar como hecha"}
      disabled={isCompleting}
      onClick={handleClick}
      className={cn(
        "grid shrink-0 place-items-center rounded-full border-2 transition-colors",
        small ? "size-[18px]" : "size-[22px]",
        !isDone && "border-border bg-transparent hover:border-accent",
        isDone && isFresh && "border-accent bg-accent",
        isDone && !isFresh && "border-faded bg-faded",
        isCompleting && "animate-check-pop",
      )}
    >
      {isDone && (
        <Check
          strokeWidth={3}
          className={cn("text-surface", small ? "size-2.5" : "size-3")}
        />
      )}
    </button>
  );
}
