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
    <div className="mb-5 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
      <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3 sm:block">
        <div className="min-w-0">
          <h1 className="truncate text-[24px] font-semibold tracking-tight sm:text-[26px]">
            {longLabel(date)}
          </h1>
          <p className="truncate text-[13px] text-muted-foreground">{subLabel(date)}</p>
        </div>

        {showCount && (
          <p
            className={cn(
              "shrink-0 text-[14px] tabular-nums sm:hidden",
              allDone ? "font-semibold text-accent" : "text-muted-foreground",
            )}
          >
            <span className={cn("font-semibold", allDone ? "text-accent" : "text-foreground")}>
              {doneTasks}
            </span>
            /{totalTasks} hechas
          </p>
        )}
      </div>

      {/* Columna derecha en escritorio; barra compacta inferior en móvil */}
      <div className="flex flex-col sm:items-end sm:gap-1">
        {showCount && (
          <p
            className={cn(
              "hidden text-[15px] tabular-nums sm:block",
              allDone ? "font-semibold text-accent" : "text-muted-foreground",
            )}
          >
            <span className={cn("font-semibold", allDone ? "text-accent" : "text-foreground")}>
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
              title={agendaOpen ? "Cerrar agenda del día" : "Abrir agenda del día"}
              onClick={onToggleAgenda}
            >
              <CalendarClock className="size-4" />
              Agenda
            </Button>
            {date !== today && (
              <Button variant="subtle" size="sm" onClick={() => onChange(today)}>
                <span className="sm:hidden">Hoy</span>
                <span className="hidden sm:inline">Volver a hoy</span>
              </Button>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              title="Día anterior"
              onClick={() => onChange(shiftIso(date, -1))}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              title="Día siguiente"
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
