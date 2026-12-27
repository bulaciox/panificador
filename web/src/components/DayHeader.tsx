import { CalendarClock, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { longLabel, shiftIso, subLabel, todayIso } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface DayHeaderProps {
  date: string;
  onChange: (date: string) => void;
  /** Controles de la vista (el orden), a la izquierda de las flechas de día. */
  action?: React.ReactNode;
  /** Estado del panel de agenda. */
  agendaOpen: boolean;
  onToggleAgenda: () => void;
  /** Contador de tareas raíz hechas y totales del día (solo se muestra si hay tareas). */
  doneTasks?: number;
  totalTasks?: number;
}

/** Cabecera del día, con saltos discretos para revisar ayer o mañana. */
export function DayHeader({ date, onChange, action, agendaOpen, onToggleAgenda, doneTasks, totalTasks }: DayHeaderProps) {
  const today = todayIso();
  const showCount = totalTasks !== undefined && totalTasks > 0;
  const allDone = showCount && doneTasks === totalTasks;

  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3 sm:block">
        <div className="min-w-0">
          <h1 className="truncate font-serif text-[28px] font-normal leading-[1.12] tracking-[-0.02em] text-balance sm:text-[32px]">
            {longLabel(date)}
          </h1>
          <p className="mt-1.5 truncate font-mono text-[12px] tracking-[0.01em] text-muted-foreground">
            {subLabel(date)}
          </p>
        </div>

        {showCount && (
          <p
            className={cn(
              "shrink-0 font-mono text-[12px] tabular-nums sm:hidden",
              allDone ? "font-medium text-accent" : "text-muted-foreground",
            )}
          >
            <span className={cn("font-medium", allDone ? "text-accent" : "text-foreground")}>
              {doneTasks}
            </span>
            /{totalTasks} hechas
          </p>
        )}
      </div>

      {/* Columna derecha en escritorio; barra compacta inferior en móvil */}
      <div className="flex flex-col sm:items-end sm:gap-1.5">
        {showCount && (
          <p
            className={cn(
              "hidden font-mono text-[12px] tabular-nums sm:block",
              allDone ? "font-medium text-accent" : "text-muted-foreground",
            )}
          >
            <span className={cn("font-medium", allDone ? "text-accent" : "text-foreground")}>
              {doneTasks}
            </span>
            /{totalTasks} hechas
          </p>
        )}
        <div className="flex items-center justify-between gap-1 sm:justify-end">
          <div className="flex items-center gap-1">
            {action}
            <Button
              variant={agendaOpen ? "subtle" : "ghost"}
              size="sm"
              aria-pressed={agendaOpen}
              title={agendaOpen ? "Cerrar agenda del día (A)" : "Abrir agenda del día (A)"}
              onClick={onToggleAgenda}
            >
              <CalendarClock className="size-4" />
              Agenda
            </Button>
            {date !== today && (
              <Button variant="subtle" size="sm" title="Volver a hoy (T)" onClick={() => onChange(today)}>
                <span className="sm:hidden">Hoy</span>
                <span className="hidden sm:inline">Volver a hoy</span>
              </Button>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              title="Día anterior ([)"
              aria-label="Día anterior"
              onClick={() => onChange(shiftIso(date, -1))}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              title="Día siguiente (])"
              aria-label="Día siguiente"
              onClick={() => onChange(shiftIso(date, 1))}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
