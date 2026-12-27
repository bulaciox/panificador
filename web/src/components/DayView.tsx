import { useMemo, useState } from "react";
import { EyeOff, Undo2 } from "lucide-react";

import { TaskRow } from "@/components/TaskRow";
import { Button } from "@/components/ui/button";
import { useManualOrder } from "@/hooks/useManualOrder";
import type { TaskActions } from "@/hooks/useTasks";
import type { Day, Task } from "@/lib/api";

interface DayViewProps {
  day: Day | undefined;
  hidden: Task[] | undefined;
  isLoading: boolean;
  actions: TaskActions;
  sortByPriority: boolean;
}

export function DayView({
  day,
  hidden,
  isLoading,
  actions,
  sortByPriority,
}: DayViewProps) {
  if (isLoading && !day) {
    return <p className="px-2 py-8 text-sm text-muted-foreground">Cargando…</p>;
  }

  const tasks = day?.tasks ?? [];
  const sort = (list: Task[], sortByRecency = false) => {
    if (sortByPriority) {
      return [...list].sort((a, b) => b.priority - a.priority);
    }
    if (sortByRecency) {
      // Las de ayer primero (menor daysCarried / taskAge), luego hace 2 días, luego 3 días
      return [...list].sort(
        (a, b) =>
          (a.daysCarried || a.taskAge) - (b.daysCarried || b.taskAge) ||
          a.sortOrder - b.sortOrder,
      );
    }
    return list;
  };

  const isRecentCarried = (t: Task) =>
    t.carriedOver &&
    ((t.daysCarried > 0 && t.daysCarried <= 3) || (t.taskAge > 0 && t.taskAge <= 3));

  const scheduled = sort(tasks.filter((t) => !t.isCompleted && !t.carriedOver));
  const recentCarried = sort(
    tasks.filter((t) => !t.isCompleted && isRecentCarried(t)),
    true,
  );
  const olderCarried = sort(
    tasks.filter((t) => !t.isCompleted && t.carriedOver && !isRecentCarried(t)),
  );
  const completed = sort(tasks.filter((t) => t.isCompleted));

  return (
    <div className="space-y-6">
      {tasks.length === 0 && (
        <p className="px-2 py-12 text-center font-serif text-[18px] italic text-muted-foreground">
          Nada por aquí. Día limpio.
        </p>
      )}

      <Section
        tasks={scheduled}
        actions={actions}
        sortByPriority={sortByPriority}
        day={day}
        reorderable
      />

      {completed.length > 0 && (
        <Section
          label={`Hechas · ${completed.length}`}
          tasks={completed}
          actions={actions}
          sortByPriority={sortByPriority}
          day={day}
        />
      )}

      {recentCarried.length > 0 && (
        <Section
          label={`Tareas de los últimos 3 días · ${recentCarried.length}`}
          hint="Pendientes de ayer o hace pocos días para tener a mano."
          tasks={recentCarried}
          actions={actions}
          sortByPriority={sortByPriority}
          day={day}
          reorderable
        />
      )}

      {olderCarried.length > 0 && (
        <Section
          label={
            recentCarried.length > 0
              ? `Resto de días anteriores · ${olderCarried.length}`
              : `De días anteriores · ${olderCarried.length}`
          }
          hint="Siguen pendientes; archívalas u ocúltalas por hoy si no tocan."
          tasks={olderCarried}
          actions={actions}
          sortByPriority={sortByPriority}
          day={day}
          reorderable
        />
      )}

      <HiddenSection tasks={hidden ?? []} actions={actions} />
    </div>
  );
}

interface SectionProps {
  label?: string;
  hint?: string;
  tasks: Task[];
  actions: TaskActions;
  sortByPriority: boolean;
  day: Day | undefined;
  reorderable?: boolean;
}

function Section({
  label,
  hint,
  tasks,
  actions,
  sortByPriority,
  day,
  reorderable = false,
}: SectionProps) {
  const stableTasks = useMemo(() => tasks, [tasks]);
  const { order, move } = useManualOrder(stableTasks, (orderedIds) =>
    actions.reorder.mutate(orderedIds),
  );
  const items = reorderable && !sortByPriority ? order : tasks;

  if (items.length === 0) return null;

  const canReorder = reorderable && !sortByPriority && items.length > 1;

  return (
    <section>
      {label && (
        <div className="mb-1.5 px-2">
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            {label}
          </h2>
          {hint && <p className="mt-0.5 text-[12px] text-faded">{hint}</p>}
        </div>
      )}
      <ul>
        {items.map((task, index) => (
          <TaskRow
            key={task.id}
            task={task}
            viewedDate={day?.date ?? task.scheduledDate}
            actions={actions}
            sortByPriority={sortByPriority}
            onMoveUp={canReorder && index > 0 ? () => move(task.id, -1) : undefined}
            onMoveDown={
              canReorder && index < items.length - 1 ? () => move(task.id, 1) : undefined
            }
          />
        ))}
      </ul>
    </section>
  );
}

/** Las que se mandaron a desaparecer por hoy: siguen ahí si te arrepientes. */
function HiddenSection({ tasks, actions }: { tasks: Task[]; actions: TaskActions }) {
  const [open, setOpen] = useState(false);

  if (tasks.length === 0) return null;

  return (
    <section className="border-t border-border pt-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 px-2 text-[12px] text-muted-foreground hover:text-foreground"
      >
        <EyeOff className="size-3.5" />
        {tasks.length === 1
          ? "1 tarea oculta por hoy"
          : `${tasks.length} tareas ocultas por hoy`}
        <span className="text-faded">{open ? "ocultar" : "ver"}</span>
      </button>

      {open && (
        <ul className="mt-1">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/60"
            >
              <span className="size-[18px] shrink-0 rounded-full border-2 border-dashed border-border" />
              <span className="min-w-0 flex-1 truncate text-[14px] text-faded">
                {task.title}
              </span>
              <Button
                variant="ghost"
                size="iconSm"
                title="Devolver a este día"
                onClick={() => actions.unhide.mutate(task.id)}
              >
                <Undo2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
