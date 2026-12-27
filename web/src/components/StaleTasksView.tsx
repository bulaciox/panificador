import { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  ArrowDownWideNarrow,
  Clock,
  Compass,
  Hourglass,
  MoreHorizontal,
  Search,
  Target,
  X,
  Zap,
} from "lucide-react";

import { InlineComposer } from "@/components/InlineComposer";
import { TaskCircle } from "@/components/TaskCircle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckIcon,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { TaskActions } from "@/hooks/useTasks";
import type { Task } from "@/lib/api";
import { nextQuarterHourTime, shortDate, staleLabel } from "@/lib/dates";
import { colorDot, useFolderList } from "@/lib/folders";
import { cn } from "@/lib/utils";

const EMPTY_TASKS: Task[] = [];

interface StaleTasksViewProps {
  tasks: Task[] | undefined;
  isLoading: boolean;
  today: string;
  actions: TaskActions;
}

type FilterLevel = "all" | "critical" | "stale" | "aging";
type SortOption = "oldest" | "newest" | "priority";

const SORT_LABELS: Record<SortOption, string> = {
  oldest: "Más antigua",
  newest: "Más reciente",
  priority: "Prioridad",
};

export function StaleTasksView({
  tasks,
  isLoading,
  today,
  actions,
}: StaleTasksViewProps) {
  const [filter, setFilter] = useState<FilterLevel>("all");
  const [sort, setSort] = useState<SortOption>("oldest");
  const [search, setSearch] = useState("");
  const [refocusingTask, setRefocusingTask] = useState<Task | null>(null);
  const [bannerOpen, setBannerOpen] = useState(
    () => localStorage.getItem("staleBannerClosed") !== "true",
  );

  const dismissBanner = () => {
    setBannerOpen(false);
    localStorage.setItem("staleBannerClosed", "true");
  };

  const allTasks = tasks ?? EMPTY_TASKS;

  const counts = useMemo(
    () => ({
      all: allTasks.length,
      critical: allTasks.filter((t) => t.taskAge >= 30).length,
      stale: allTasks.filter((t) => t.taskAge >= 14 && t.taskAge < 30).length,
      aging: allTasks.filter((t) => t.taskAge >= 7 && t.taskAge < 14).length,
    }),
    [allTasks],
  );

  const filteredTasks = useMemo(() => {
    let list = [...allTasks];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((t) => t.title.toLowerCase().includes(q));
    }

    if (filter === "critical") list = list.filter((t) => t.taskAge >= 30);
    else if (filter === "stale") list = list.filter((t) => t.taskAge >= 14 && t.taskAge < 30);
    else if (filter === "aging") list = list.filter((t) => t.taskAge >= 7 && t.taskAge < 14);

    if (sort === "oldest") list.sort((a, b) => b.taskAge - a.taskAge);
    else if (sort === "newest") list.sort((a, b) => a.taskAge - b.taskAge);
    else if (sort === "priority") list.sort((a, b) => b.priority - a.priority);

    return list;
  }, [allTasks, filter, sort, search]);

  const oldestAge = allTasks.length > 0 ? Math.max(...allTasks.map((t) => t.taskAge)) : 0;

  if (isLoading && !tasks) {
    return (
      <p className="px-2 py-8 text-sm text-muted-foreground">
        Cargando tareas por antigüedad…
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {/* ── Recordatorio discreto anti-perfeccionismo (sin caja pesada) ── */}
      {bannerOpen && (
        <div className="flex items-start gap-3 border-l-2 border-accent pl-3 py-0.5 text-[13px] text-muted-foreground">
          <p className="flex-1 leading-relaxed">
            <span className="font-medium text-foreground">Hecho es mejor que perfecto.</span>{" "}
            Desbloquea cualquier tarea empezando con un micro-paso de 2 min, bajando el listón a un borrador rápido o dedicándole solo 15 min hoy.
          </p>
          <button
            type="button"
            onClick={dismissBanner}
            className="grid size-6 shrink-0 place-items-center rounded text-faded hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
            title="Cerrar consejo"
            aria-label="Cerrar consejo"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* ── Resumen compacto en línea ── */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 font-mono text-[12px] tabular-nums text-muted-foreground">
        <span>
          <strong className="font-medium text-foreground">{counts.all}</strong> acumuladas
        </span>
        {oldestAge > 0 && (
          <span>
            Más antigua:{" "}
            <strong className="font-medium text-foreground">{staleLabel(oldestAge)}</strong>
          </span>
        )}
        {counts.critical > 0 && (
          <span>
            <strong className="font-medium text-danger">{counts.critical}</strong>{" "}
            {counts.critical === 1 ? "crítica" : "críticas"} (+30d)
          </span>
        )}
      </div>

      {/* ── Filtros, buscador y ordenación (Radix DropdownMenu) ── */}
      <div className="flex flex-col gap-2.5 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filtrar por antigüedad">
          <Button
            variant={filter === "all" ? "subtle" : "ghost"}
            size="sm"
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            Todas ({counts.all})
          </Button>
          <Button
            variant={filter === "critical" ? "subtle" : "ghost"}
            size="sm"
            aria-pressed={filter === "critical"}
            onClick={() => setFilter("critical")}
            className={cn(counts.critical > 0 && "text-danger")}
          >
            +30d ({counts.critical})
          </Button>
          <Button
            variant={filter === "stale" ? "subtle" : "ghost"}
            size="sm"
            aria-pressed={filter === "stale"}
            onClick={() => setFilter("stale")}
            className={cn(counts.stale > 0 && "text-warning")}
          >
            14–29d ({counts.stale})
          </Button>
          <Button
            variant={filter === "aging" ? "subtle" : "ghost"}
            size="sm"
            aria-pressed={filter === "aging"}
            onClick={() => setFilter("aging")}
            className={cn(counts.aging > 0 && "text-carry")}
          >
            7–13d ({counts.aging})
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 sm:w-44">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faded" />
            <input
              id="stale-search"
              name="stale-search"
              aria-label="Buscar tarea"
              type="text"
              placeholder="Buscar…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 w-full rounded-md border border-border bg-surface pl-8 pr-7 text-[13px] text-foreground placeholder:text-faded focus:border-accent focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-faded hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" title="Ordenar por">
                <ArrowDownWideNarrow className="size-4" />
                {SORT_LABELS[sort]}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(["oldest", "newest", "priority"] as const).map((option) => (
                <DropdownMenuItem key={option} onSelect={() => setSort(option)}>
                  {SORT_LABELS[option]}
                  <DropdownMenuCheckIcon checked={sort === option} />
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* ── Lista plana de tareas (coherente con Hoy) ── */}
      {filteredTasks.length === 0 ? (
        <div className="px-2 py-12 text-center">
          <Hourglass className="mx-auto mb-3 size-6 text-faded" />
          <p className="text-sm text-muted-foreground">
            {allTasks.length === 0
              ? "No tienes tareas antiguas pendientes."
              : "No hay tareas que coincidan con este filtro."}
          </p>
          {allTasks.length > 0 && (
            <p className="mt-1 text-[13px] text-faded">
              Prueba a cambiar el filtro o limpiar la búsqueda.
            </p>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-border/60">
          {filteredTasks.map((task) => (
            <RefocusTaskRow
              key={task.id}
              task={task}
              today={today}
              actions={actions}
              onOpenRefocusModal={() => setRefocusingTask(task)}
            />
          ))}
        </ul>
      )}

      {/* ── Modal de Reenfoque Guiado ── */}
      {refocusingTask && (
        <RefocusWizardModal
          task={refocusingTask}
          today={today}
          actions={actions}
          onClose={() => setRefocusingTask(null)}
        />
      )}
    </div>
  );
}

// ─── Fila plana de tarea con acciones de reenfoque ─────────────────────────────

function RefocusTaskRow({
  task,
  today,
  actions,
  onOpenRefocusModal,
}: {
  task: Task;
  today: string;
  actions: TaskActions;
  onOpenRefocusModal: () => void;
}) {
  const folders = useFolderList();
  const folder = folders.find((f) => f.id === task.folderId);
  const [addingMicroStep, setAddingMicroStep] = useState(false);
  const [completing, setCompleting] = useState(false);

  const handleLowerTheBar = () => {
    const isAlreadyDraft = task.title.toLowerCase().startsWith("borrador");
    const newTitle = isAlreadyDraft
      ? task.title
      : `Borrador rápido de: ${task.title}`;
    const newNote = task.notes
      ? `${task.notes}\n[Enfoque: Versión 1.0 rápida. Hecho > Perfecto.]`
      : "[Enfoque: Versión 1.0 rápida. Hecho > Perfecto.]";

    actions.update.mutate({
      id: task.id,
      input: { title: newTitle, notes: newNote },
    });
  };

  const handleTimebox15 = () => {
    const startTime = nextQuarterHourTime(15);
    actions.update.mutate(
      { id: task.id, input: { scheduledDate: today } },
      {
        onSuccess: () => {
          actions.plan.mutate({
            id: task.id,
            startTime,
            durationMinutes: 15,
            date: today,
          });
        },
      },
    );
  };

  const agePillClass =
    task.taskAge >= 30
      ? "bg-danger-soft text-danger"
      : task.taskAge >= 14
        ? "bg-warning-soft text-warning"
        : task.taskAge >= 7
          ? "bg-carry-soft text-carry"
          : "bg-muted text-muted-foreground";

  return (
    <li
      className={cn(
        "py-1",
        completing && "pointer-events-none animate-task-complete",
      )}
    >
      <div className="group flex items-center gap-2.5 rounded-md px-2 py-2 transition-colors hover:bg-muted/60 sm:gap-3">
        <TaskCircle
          completed={task.isCompleted}
          fresh={task.completedOnViewedDay}
          completing={completing}
          onToggle={() => {
            if (completing) return;
            if (!task.isCompleted) setCompleting(true);
            actions.toggleComplete
              .mutateAsync({
                id: task.id,
                completed: task.isCompleted,
                date: today,
              })
              .catch(() => {})
              .finally(() => setCompleting(false));
          }}
        />

        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "line-clamp-2 break-words text-[15px] leading-snug transition-colors sm:block sm:line-clamp-none sm:truncate",
              completing ? "text-muted-foreground line-through" : "text-foreground",
            )}
            title={task.title}
          >
            {task.title}
          </p>
          {task.notes && (
            <p className="mt-0.5 line-clamp-1 text-[12px] text-muted-foreground">
              {task.notes}
            </p>
          )}
        </div>

        {folder && (
          <span
            className="hidden shrink-0 items-center gap-1 font-mono text-[11px] text-faded md:flex"
            title={folder.name}
          >
            <span className={cn("size-2 rounded-full", colorDot(folder.color))} />
            {folder.name}
          </span>
        )}

        <span
          className={cn(
            "flex shrink-0 items-center gap-1 rounded-[4px] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums",
            agePillClass,
          )}
          title={`Creada hace ${task.taskAge} días · asignada para ${shortDate(task.scheduledDate)}`}
        >
          <Hourglass className="size-3" />
          {staleLabel(task.taskAge)}
        </span>

        {/* Acciones: botón Reenfocar neutro + atajos rápidos en el menú ⋯ */}
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenRefocusModal}
            className="h-7 gap-1 px-2 text-[12px]"
            title="Abrir asistente de reenfoque"
            aria-label={`Reenfocar ${task.title}`}
          >
            <Compass className="size-3.5 text-muted-foreground" />
            <span className="hidden sm:inline">Reenfocar</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="iconSm" title="Acciones rápidas">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setAddingMicroStep(true)}>
                <Zap />
                Añadir micro-paso (2 min)
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={handleLowerTheBar}>
                <Target />
                Bajar el listón (borrador)
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={handleTimebox15}>
                <Clock />
                Bloque de 15 min hoy
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => actions.archive.mutate(task.id)}>
                <Archive />
                Archivar sin culpa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Subtareas / pasos intermedios con el mismo árbol vertical que Hoy */}
      {(task.children.length > 0 || addingMicroStep) && (
        <ul className="mt-0.5 space-y-0.5 pb-1">
          {task.children.map((child) => (
            <li
              key={child.id}
              className="ml-[19px] flex items-center gap-2.5 border-l border-border py-1 pl-4 pr-2"
            >
              <TaskCircle
                completed={child.isCompleted}
                fresh={child.completedOnViewedDay}
                small
                onToggle={() =>
                  actions.toggleComplete.mutate({
                    id: child.id,
                    completed: child.isCompleted,
                    date: today,
                  })
                }
              />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-[14px]",
                  child.isCompleted
                    ? "text-faded line-through"
                    : "text-foreground",
                )}
              >
                {child.title}
              </span>
            </li>
          ))}
          {addingMicroStep && (
            <li className="ml-[19px] border-l border-border pl-3">
              <InlineComposer
                placeholder="Micro-paso de 2 min (ej: abrir el doc y escribir 2 líneas)…"
                onCancel={() => setAddingMicroStep(false)}
                onSubmit={(title) => {
                  actions.create.mutate({
                    title,
                    parentId: task.id,
                    scheduledDate: today,
                    folderId: task.folderId,
                  });
                  setAddingMicroStep(false);
                }}
              />
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

// ─── Modal del Asistente de Reenfoque ─────────────────────────────────────────

function RefocusWizardModal({
  task,
  today,
  actions,
  onClose,
}: {
  task: Task;
  today: string;
  actions: TaskActions;
  onClose: () => void;
}) {
  const [selectedStrategy, setSelectedStrategy] = useState<
    "micro" | "lower_bar" | "timebox" | "archive"
  >("micro");
  const [customMicroStep, setCustomMicroStep] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);

  const suggestedMicroSteps = [
    "Escribir solo 2 frases de borrador inicial",
    "Abrir el archivo/enlace y dejarlo en pantalla",
    "Hacer un esquema rápido de 3 viñetas",
    "Enviar un mensaje corto para pedir lo necesario",
  ];

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const getFocusable = () => {
      const root = dialogRef.current;
      if (!root) return [];
      return Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;

      const focusable = getFocusable();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first || !dialogRef.current?.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !dialogRef.current?.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  const handleApplyStrategy = () => {
    if (selectedStrategy === "micro") {
      const step = customMicroStep.trim() || suggestedMicroSteps[0];
      actions.create.mutate(
        {
          title: step,
          parentId: task.id,
          scheduledDate: today,
          folderId: task.folderId,
        },
        {
          onSuccess: () => {
            actions.update.mutate({ id: task.id, input: { scheduledDate: today } });
            onClose();
          },
        },
      );
    } else if (selectedStrategy === "lower_bar") {
      const isAlreadyDraft = task.title.toLowerCase().startsWith("borrador");
      const newTitle = isAlreadyDraft ? task.title : `Borrador rápido de: ${task.title}`;
      actions.update.mutate(
        {
          id: task.id,
          input: {
            title: newTitle,
            notes: task.notes
              ? `${task.notes}\n[Objetivo: Versión mínima suficiente. Permitido que sea imperfecta.]`
              : "[Objetivo: Versión mínima suficiente. Permitido que sea imperfecta.]",
          },
        },
        { onSuccess: onClose },
      );
    } else if (selectedStrategy === "timebox") {
      const startTime = nextQuarterHourTime(15);
      actions.update.mutate(
        { id: task.id, input: { scheduledDate: today } },
        {
          onSuccess: () => {
            actions.plan.mutate({
              id: task.id,
              startTime,
              durationMinutes: 15,
              date: today,
            });
            onClose();
          },
        },
      );
    } else if (selectedStrategy === "archive") {
      actions.archive.mutate(task.id, { onSuccess: onClose });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="refocus-modal-title"
        className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-surface p-5 shadow-lg animate-pop-in"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar asistente"
          className="absolute right-4 top-4 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          <X className="size-4" />
        </button>

        <div className="mb-4 border-b border-border pb-3.5 pr-7">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Reenfocar tarea
          </p>
          <h2 id="refocus-modal-title" className="mt-1 font-serif text-[22px] font-normal leading-tight tracking-[-0.015em] text-foreground">
            {task.title}
          </h2>
          <p className="mt-1 font-mono text-[12px] text-muted-foreground">
            Creada hace {staleLabel(task.taskAge)}. Elige una forma sin fricción de desbloquearla.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Estrategias de reenfoque"
          className="divide-y divide-border overflow-hidden rounded-lg border border-border"
        >
          {/* Opción 1: Micro-paso */}
          <div
            className={cn(
              "transition-colors",
              selectedStrategy === "micro" ? "bg-accent-soft/35" : "hover:bg-muted/40",
            )}
          >
            <button
              type="button"
              role="radio"
              aria-checked={selectedStrategy === "micro"}
              autoFocus
              onClick={() => setSelectedStrategy("micro")}
              className="flex w-full items-start gap-2.5 p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/60"
            >
              <Zap className="mt-0.5 size-4 shrink-0 text-accent" />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium text-foreground">
                  Primer paso mínimo (2 minutos)
                </p>
                <p className="text-[12px] text-muted-foreground">
                  Crea una subtarea tan pequeña que no dé pereza empezar.
                </p>
              </div>
            </button>

            {selectedStrategy === "micro" && (
              <div className="space-y-2 px-3 pb-3 pl-9">
                <div className="flex flex-wrap gap-1.5">
                  {suggestedMicroSteps.map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => setCustomMicroStep(step)}
                      className={cn(
                        "rounded-[4px] border px-2 py-1 text-[12px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                        customMicroStep === step
                          ? "border-accent bg-accent text-accent-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {step}
                    </button>
                  ))}
                </div>
                <input
                  id="custom-micro-step"
                  name="custom-micro-step"
                  aria-label="Escribe tu propio micro-paso"
                  type="text"
                  placeholder="O escribe tu propio micro-paso…"
                  value={customMicroStep}
                  onChange={(e) => setCustomMicroStep(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-[13px] text-foreground placeholder:text-faded focus:border-accent focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Opción 2: Bajar el listón */}
          <button
            type="button"
            role="radio"
            aria-checked={selectedStrategy === "lower_bar"}
            onClick={() => setSelectedStrategy("lower_bar")}
            className={cn(
              "flex w-full items-start gap-2.5 p-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/60",
              selectedStrategy === "lower_bar" ? "bg-accent-soft/35" : "hover:bg-muted/40",
            )}
          >
            <Target className="mt-0.5 size-4 shrink-0 text-success" />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium text-foreground">
                Bajar el listón: borrador rápido
              </p>
              <p className="text-[12px] text-muted-foreground">
                Renombra a «Borrador rápido» y permítete entregar algo suficiente.
              </p>
            </div>
          </button>

          {/* Opción 3: Timebox 15 min */}
          <button
            type="button"
            role="radio"
            aria-checked={selectedStrategy === "timebox"}
            onClick={() => setSelectedStrategy("timebox")}
            className={cn(
              "flex w-full items-start gap-2.5 p-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/60",
              selectedStrategy === "timebox" ? "bg-accent-soft/35" : "hover:bg-muted/40",
            )}
          >
            <Clock className="mt-0.5 size-4 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium text-foreground">
                Bloque de 15 minutos hoy
              </p>
              <p className="text-[12px] text-muted-foreground">
                Agenda 15 min en el próximo hueco. Al acabar tienes permiso para parar.
              </p>
            </div>
          </button>

          {/* Opción 4: Archivar sin culpa */}
          <button
            type="button"
            role="radio"
            aria-checked={selectedStrategy === "archive"}
            onClick={() => setSelectedStrategy("archive")}
            className={cn(
              "flex w-full items-start gap-2.5 p-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/60",
              selectedStrategy === "archive" ? "bg-accent-soft/35" : "hover:bg-muted/40",
            )}
          >
            <Archive className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium text-foreground">
                Archivar sin culpa
              </p>
              <p className="text-[12px] text-muted-foreground">
                Si lleva semanas pendiente y no es imprescindible, apártala de tu vista.
              </p>
            </div>
          </button>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="default" size="sm" onClick={handleApplyStrategy}>
            Aplicar
          </Button>
        </div>
      </div>
    </div>
  );
}
