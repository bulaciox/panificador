import { useMemo } from "react";

import { TaskRow } from "@/components/TaskRow";
import { useManualOrder } from "@/hooks/useManualOrder";
import type { TaskActions } from "@/hooks/useTasks";
import type { Task } from "@/lib/api";
import { todayIso } from "@/lib/dates";

interface FolderViewProps {
  tasks: Task[] | undefined;
  isLoading: boolean;
  actions: TaskActions;
  sortByPriority: boolean;
}

/** Todo lo de una carpeta, sin importar el día al que esté asignado. */
export function FolderView({
  tasks,
  isLoading,
  actions,
  sortByPriority,
}: FolderViewProps) {
  const list = useMemo(() => tasks ?? [], [tasks]);
  const rawPending = useMemo(() => list.filter((task) => !task.isCompleted), [list]);
  const { order: manualPending, move } = useManualOrder(rawPending, (orderedIds) =>
    actions.reorder.mutate(orderedIds),
  );

  if (isLoading && !tasks) {
    return <p className="px-2 py-8 text-sm text-muted-foreground">Cargando…</p>;
  }

  if (list.length === 0) {
    return (
      <p className="px-2 py-12 text-center font-serif text-[18px] italic text-muted-foreground">
        La carpeta está vacía. Añade una tarea arriba.
      </p>
    );
  }

  const sort = (items: Task[]) =>
    sortByPriority ? [...items].sort((a, b) => b.priority - a.priority) : items;

  const pending = sortByPriority ? sort(rawPending) : manualPending;
  const completed = sort(list.filter((task) => task.isCompleted));
  const canReorder = !sortByPriority && pending.length > 1;

  return (
    <div className="space-y-5">
      <ul>
        {pending.map((task, index) => (
          <TaskRow
            key={task.id}
            task={task}
            viewedDate={todayIso()}
            actions={actions}
            sortByPriority={sortByPriority}
            showDate
            showFolder={false}
            canHide={false}
            onMoveUp={canReorder && index > 0 ? () => move(task.id, -1) : undefined}
            onMoveDown={
              canReorder && index < pending.length - 1 ? () => move(task.id, 1) : undefined
            }
          />
        ))}
      </ul>

      {completed.length > 0 && (
        <section>
          <h2 className="mb-1.5 px-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Hechas · {completed.length}
          </h2>
          <ul>
            {completed.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                viewedDate={todayIso()}
                actions={actions}
                sortByPriority={sortByPriority}
                showDate
                showFolder={false}
                canHide={false}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
