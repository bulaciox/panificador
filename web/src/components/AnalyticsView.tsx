import { useState } from "react";
import {
  Archive,
  CalendarDays,
  CheckCircle2,
  Hourglass,
} from "lucide-react";

import { TaskCircle } from "@/components/TaskCircle";
import { Button } from "@/components/ui/button";
import type { TaskActions } from "@/hooks/useTasks";
import type {
  Analytics,
  AnalyticsCompletedDay,
  AnalyticsCompletedTask,
  AnalyticsDay,
  Task,
} from "@/lib/api";
import { columnDateLabel, shortDate, staleLabel } from "@/lib/dates";
import { colorDot, useFolderList } from "@/lib/folders";
import { cn } from "@/lib/utils";

interface AnalyticsViewProps {
  data: Analytics | undefined;
  isLoading: boolean;
  today: string;
  staleTasks?: Task[];
  actions?: TaskActions;
}

export function AnalyticsView({
  data,
  isLoading,
  today,
  staleTasks,
  actions,
}: AnalyticsViewProps) {
  if (isLoading && !data) {
    return (
      <p className="px-2 py-8 text-sm text-muted-foreground">
        Cargando análisis…
      </p>
    );
  }

  const monthDays = data?.monthDays ?? [];
  const weekCompletedDays = (data?.weekCompletedDays ?? []).slice(0, 5);
  const weekTotal = weekCompletedDays.reduce((acc, d) => acc + d.tasks.length, 0);
  const oldestPendingTasks = (staleTasks ?? []).slice(0, 5);

  return (
    <div className="space-y-7">
      {/* ── Fila superior: Heatmap compacto (izq) + 4-5 Tareas más antiguas (dcha) ── */}
      <div className="flex flex-col gap-6 border-b border-border pb-6 md:flex-row md:items-start">
        <MiniMonthHeatmap
          monthName={data?.monthName ?? "Mes actual"}
          monthDays={monthDays}
          today={today}
        />

        <div className="min-w-0 flex-1 md:border-l md:border-border md:pl-6">
          <OldestPendingTasksPanel
            tasks={oldestPendingTasks}
            today={today}
            actions={actions}
          />
        </div>
      </div>

      {/* ── Fila inferior: Tareas completadas en los últimos 5 días en columnas limpias ── */}
      <WeeklyColumnsSection
        weekDays={weekCompletedDays}
        weekTotal={weekTotal}
        actions={actions}
      />
    </div>
  );
}

// ─── Heatmap compacto del mes ─────────────────────────────────────────────────

const MINI_WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

function MiniMonthHeatmap({
  monthName,
  monthDays,
  today,
}: {
  monthName: string;
  monthDays: AnalyticsDay[];
  today: string;
}) {
  const startPadding = (() => {
    if (monthDays.length === 0) return 0;
    const firstDate = monthDays[0].date;
    const [y, m, d] = firstDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return (dt.getDay() + 6) % 7; // Lunes = 0, Domingo = 6
  })();

  const getHeatmapColor = (count: number, isFuture: boolean) => {
    if (isFuture) return "bg-muted/40 text-faded";
    if (count === 0) return "bg-muted/75 text-muted-foreground";
    if (count <= 2) return "bg-success-soft text-success font-medium";
    if (count <= 4) return "bg-success/35 text-foreground font-semibold";
    return "bg-success text-success-foreground font-semibold";
  };

  return (
    <section className="w-full md:w-[238px] md:shrink-0">
      <div className="mb-2.5 flex items-baseline justify-between">
        <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          {monthName}
        </h2>
        <div className="flex items-center gap-1 font-mono text-[11px] text-faded">
          <span>Menos</span>
          <span className="size-2.5 rounded-[2px] bg-muted/75" />
          <span className="size-2.5 rounded-[2px] bg-success-soft" />
          <span className="size-2.5 rounded-[2px] bg-success/35" />
          <span className="size-2.5 rounded-[2px] bg-success" />
          <span>Más</span>
        </div>
      </div>

      {/* Días de la semana */}
      <div className="mb-1 grid grid-cols-7 justify-items-center gap-1 text-center font-mono text-[11px] font-medium text-faded">
        {MINI_WEEKDAYS.map((wd, i) => (
          <div key={`${wd}-${i}`} className="w-7 text-center">{wd}</div>
        ))}
      </div>

      {/* Celdas */}
      <div className="grid grid-cols-7 justify-items-center gap-1">
        {Array.from({ length: startPadding }).map((_, i) => (
          <div key={`mini-pad-${i}`} className="size-7" aria-hidden />
        ))}

        {monthDays.map((day) => {
          const isToday = day.date === today;
          const isFuture = day.date > today;
          const dayNum = parseInt(day.date.split("-")[2], 10);

          return (
            <div
              key={day.date}
              className={cn(
                "flex size-7 items-center justify-center rounded-[4px] font-mono text-[11px] tabular-nums transition-transform hover:scale-105",
                getHeatmapColor(day.count, isFuture),
                isToday && "ring-2 ring-accent ring-offset-1 ring-offset-background",
              )}
              title={`${day.date}: ${day.count} ${day.count === 1 ? "tarea completada" : "tareas completadas"}`}
            >
              {dayNum}
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ─── Panel derecho: 4-5 tareas más antiguas sin completar ─────────────────────

function OldestPendingTasksPanel({
  tasks,
  today,
  actions,
}: {
  tasks: Task[];
  today: string;
  actions?: TaskActions;
}) {
  const folders = useFolderList();
  const [completingId, setCompletingId] = useState<string | null>(null);

  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between px-1.5">
        <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          Tareas más antiguas · {tasks.length}
        </h2>
      </div>

      {tasks.length === 0 ? (
        <div className="px-2 py-8 text-center">
          <Hourglass className="mx-auto mb-2 size-5 text-faded" />
          <p className="text-sm text-muted-foreground">
            Sin tareas pendientes antiguas.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/60">
          {tasks.map((task) => {
            const folder = folders.find((f) => f.id === task.folderId);
            const isCompleting = completingId === task.id;

            return (
              <li
                key={task.id}
                className={cn(
                  "group flex items-center gap-2.5 rounded-lg px-1.5 py-2 transition-colors hover:bg-muted/60",
                  isCompleting && "pointer-events-none animate-task-complete",
                )}
              >
                {actions && (
                  <TaskCircle
                    completed={task.isCompleted}
                    fresh={task.completedOnViewedDay}
                    completing={isCompleting}
                    onToggle={() => {
                      if (isCompleting) return;
                      if (!task.isCompleted) setCompletingId(task.id);
                      actions.toggleComplete
                        .mutateAsync({
                          id: task.id,
                          completed: task.isCompleted,
                          date: today,
                        })
                        .catch(() => {})
                        .finally(() =>
                          setCompletingId((current) =>
                            current === task.id ? null : current,
                          ),
                        );
                    }}
                  />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "line-clamp-2 break-words text-[14px] leading-snug transition-colors sm:block sm:line-clamp-none sm:truncate",
                        isCompleting ? "text-muted-foreground line-through" : "text-foreground",
                      )}
                      title={task.title}
                    >
                      {task.title}
                    </span>
                    {folder && (
                      <span className="hidden shrink-0 items-center gap-1 text-[11px] text-faded sm:flex">
                        <span
                          className={cn("size-1.5 rounded-full", colorDot(folder.color))}
                        />
                        {folder.name}
                      </span>
                    )}
                  </div>
                  <p className="hidden font-mono text-[12px] text-faded sm:block">
                    Asignada para {shortDate(task.scheduledDate)}
                  </p>
                </div>

                <span
                  className={cn(
                    "flex shrink-0 items-center gap-1 rounded-[4px] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums",
                    task.taskAge >= 30
                      ? "bg-danger-soft text-danger"
                      : task.taskAge >= 14
                        ? "bg-warning-soft text-warning"
                        : task.taskAge >= 7
                          ? "bg-carry-soft text-carry"
                          : "bg-muted text-muted-foreground",
                  )}
                  title={`Creada hace ${task.taskAge} días`}
                >
                  <Hourglass className="size-3" />
                  {task.taskAge > 0 ? staleLabel(task.taskAge) : "hoy"}
                </span>

                {actions && (
                  <div className="flex shrink-0 items-center transition-opacity focus-within:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="iconSm"
                      title="Asignar para hoy"
                      aria-label={`Asignar «${task.title}» para hoy`}
                      onClick={() =>
                        actions.update.mutate({
                          id: task.id,
                          input: { scheduledDate: today },
                        })
                      }
                    >
                      <CalendarDays className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="iconSm"
                      title="Mandar al archivo"
                      aria-label={`Mandar «${task.title}» al archivo`}
                      onClick={() => actions.archive.mutate(task.id)}
                    >
                      <Archive className="size-3.5" />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// ─── Tareas completadas en los últimos 5 días en columnas limpias ─────────────

function WeeklyColumnsSection({
  weekDays,
  weekTotal,
  actions,
}: {
  weekDays: AnalyticsCompletedDay[];
  weekTotal: number;
  actions?: TaskActions;
}) {
  const folders = useFolderList();

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between px-1">
        <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          Completadas últimos 5 días · {weekTotal}
        </h2>
      </div>

      {/* 5 columnas planas separadas por divisores sutiles */}
      <div className="flex gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-5 md:gap-0 md:divide-x md:divide-border/70">
        {weekDays.map((dayGroup, index) => {
          const { title, subtitle } = columnDateLabel(dayGroup.date);
          const hasTasks = dayGroup.tasks.length > 0;

          return (
            <div
              key={dayGroup.date}
              className={cn(
                "flex min-w-[140px] flex-1 flex-col md:min-w-0",
                index > 0 && "md:pl-3.5",
                index < weekDays.length - 1 && "md:pr-3.5",
              )}
            >
              {/* Encabezado del día */}
              <div className="mb-2 flex items-baseline justify-between border-b border-border/60 pb-1.5">
                <div className="min-w-0">
                  <p className="truncate font-serif text-[15px] font-normal leading-tight text-foreground">
                    {title}
                  </p>
                  <p className="font-mono text-[11px] text-faded">{subtitle}</p>
                </div>
                <span
                  className={cn(
                    "shrink-0 font-mono text-[11px] font-medium tabular-nums",
                    hasTasks ? "text-success" : "text-faded",
                  )}
                >
                  {dayGroup.tasks.length}
                </span>
              </div>

              {/* Lista de tareas completadas */}
              <div className="flex max-h-[260px] flex-1 flex-col space-y-1 overflow-y-auto pr-0.5">
                {!hasTasks ? (
                  <p className="py-4 text-center text-xs text-faded">—</p>
                ) : (
                  dayGroup.tasks.map((task) => (
                    <WeeklyTaskItem
                      key={task.id}
                      task={task}
                      folders={folders}
                      actions={actions}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function WeeklyTaskItem({
  task,
  folders,
  actions,
}: {
  task: AnalyticsCompletedTask;
  folders: ReturnType<typeof useFolderList>;
  actions?: TaskActions;
}) {
  const folder = folders.find((f) => f.id === task.folderId);

  return (
    <div
      className="group rounded-md px-1.5 py-1 transition-colors hover:bg-muted/60"
      title={task.title}
    >
      <div className="flex items-start gap-1.5">
        {actions ? (
          <button
            type="button"
            onClick={() =>
              actions.toggleComplete.mutate({
                id: task.id,
                completed: true,
                date: task.completedOn,
              })
            }
            className="-ml-1 -mt-0.5 grid size-6 shrink-0 place-items-center rounded text-success transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
            title="Desmarcar"
            aria-label={`Desmarcar ${task.title}`}
          >
            <CheckCircle2 className="size-3.5" />
          </button>
        ) : (
          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
        )}

        <span className="line-clamp-2 text-[13px] leading-snug text-foreground">
          {task.title}
        </span>
      </div>

      {folder && (
        <div className="mt-0.5 flex items-center gap-1 pl-5 font-mono text-[11px] text-faded">
          <span className={cn("size-1.5 shrink-0 rounded-full", colorDot(folder.color))} />
          <span className="truncate">{folder.name}</span>
        </div>
      )}
    </div>
  );
}
