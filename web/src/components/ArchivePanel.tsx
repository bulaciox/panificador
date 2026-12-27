import { useMemo, useState } from "react";
import { Archive, CheckSquare, Search, Square, Trash2, Undo2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { TaskActions } from "@/hooks/useTasks";
import type { Task } from "@/lib/api";
import { inlineDate, todayIso } from "@/lib/dates";
import { PRIORITY_META } from "@/lib/priority";
import { cn } from "@/lib/utils";

interface ArchivePanelProps {
  tasks: Task[] | undefined;
  isLoading: boolean;
  actions: TaskActions;
}

const MONTH_FORMATTER = new Intl.DateTimeFormat("es-ES", {
  month: "long",
  year: "numeric",
});

function monthGroupKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

function monthGroupLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  if (!year || !month) return monthKey;
  return MONTH_FORMATTER.format(new Date(year, month - 1, 1));
}

export function ArchivePanel({ tasks, isLoading, actions }: ArchivePanelProps) {
  const [search, setSearch] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [batchBusy, setBatchBusy] = useState(false);

  const list = useMemo(() => tasks ?? [], [tasks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (task) =>
        task.title.toLowerCase().includes(q) ||
        task.children.some((child) => child.title.toLowerCase().includes(q)),
    );
  }, [list, search]);

  const groups = useMemo(() => {
    const byMonth = new Map<string, Task[]>();
    const sorted = [...filtered].sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));
    for (const task of sorted) {
      const key = monthGroupKey(task.scheduledDate);
      const bucket = byMonth.get(key);
      if (bucket) bucket.push(task);
      else byMonth.set(key, [task]);
    }
    return Array.from(byMonth.entries()).map(([key, items]) => ({
      key,
      label: monthGroupLabel(key),
      items,
    }));
  }, [filtered]);

  if (isLoading && !tasks) {
    return <p className="px-2 py-8 text-sm text-muted-foreground">Cargando…</p>;
  }

  if (list.length === 0) {
    return (
      <div className="px-2 py-12 text-center">
        <Archive className="mx-auto mb-3 size-6 text-faded" />
        <p className="font-serif text-[18px] italic text-muted-foreground">
          El archivo está vacío.
        </p>
        <p className="mt-1 text-[13px] text-faded">
          Lo que mandes aquí deja de arrastrarse día tras día, pero no se pierde.
        </p>
      </div>
    );
  }

  const activeSelected = Array.from(selectedIds).filter((id) =>
    list.some((task) => task.id === id),
  );
  const allFilteredSelected =
    filtered.length > 0 && filtered.every((task) => selectedIds.has(task.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const exitSelection = () => {
    setSelecting(false);
    setSelectedIds(new Set());
  };

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const task of filtered) next.delete(task.id);
      } else {
        for (const task of filtered) next.add(task.id);
      }
      return next;
    });
  };

  const handleBatchRestore = async () => {
    if (activeSelected.length === 0 || batchBusy) return;
    setBatchBusy(true);
    const today = todayIso();
    try {
      await Promise.all(
        activeSelected.map((id) => actions.unarchive.mutateAsync({ id, date: today })),
      );
      exitSelection();
    } finally {
      setBatchBusy(false);
    }
  };

  const handleBatchDelete = async () => {
    if (activeSelected.length === 0 || batchBusy) return;
    const count = activeSelected.length;
    if (
      !window.confirm(
        `¿Eliminar definitivamente ${count} ${count === 1 ? "tarea archivada" : "tareas archivadas"}?`,
      )
    ) {
      return;
    }
    setBatchBusy(true);
    try {
      await Promise.all(activeSelected.map((id) => actions.remove.mutateAsync(id)));
      exitSelection();
    } finally {
      setBatchBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Barra de búsqueda y selección en lote */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faded" />
          <input
            id="archive-search"
            name="archive-search"
            aria-label="Buscar en el archivo"
            type="text"
            placeholder={`Buscar entre ${list.length} archivadas…`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-8 w-full rounded-md border border-border bg-surface pl-8 pr-7 text-[13px] text-foreground placeholder:text-faded focus:border-accent focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-faded hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <Button
          variant={selecting ? "subtle" : "outline"}
          size="sm"
          aria-pressed={selecting}
          onClick={() => (selecting ? exitSelection() : setSelecting(true))}
        >
          {selecting ? "Listo" : "Seleccionar"}
        </Button>
      </div>

      {/* Controles de lote cuando el modo selección está activo */}
      {selecting && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={toggleSelectAllFiltered}>
              {allFilteredSelected ? "Deseleccionar" : "Todas"}
            </Button>
            <span className="font-mono text-[12px] tabular-nums text-muted-foreground">
              {activeSelected.length}{" "}
              {activeSelected.length === 1 ? "seleccionada" : "seleccionadas"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={activeSelected.length === 0 || batchBusy}
              onClick={handleBatchRestore}
            >
              <Undo2 className="size-3.5" />
              Devolver a hoy
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={activeSelected.length === 0 || batchBusy}
              onClick={handleBatchDelete}
            >
              <Trash2 className="size-3.5" />
              Eliminar
            </Button>
          </div>
        </div>
      )}

      {groups.length === 0 ? (
        <div className="px-2 py-12 text-center">
          <p className="font-serif text-[18px] italic text-muted-foreground">
            Ninguna tarea archivada coincide con «{search}».
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.key}>
              <h2 className="mb-1.5 px-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                {group.label} · {group.items.length}
              </h2>
              <ul className="space-y-0.5">
                {group.items.map((task) => (
                  <ArchivedRow
                    key={task.id}
                    task={task}
                    actions={actions}
                    selecting={selecting}
                    selected={selectedIds.has(task.id)}
                    onToggleSelect={() => toggleSelect(task.id)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function ArchivedRow({
  task,
  actions,
  selecting,
  selected,
  onToggleSelect,
  depth = 0,
}: {
  task: Task;
  actions: TaskActions;
  selecting: boolean;
  selected: boolean;
  onToggleSelect: () => void;
  depth?: number;
}) {
  return (
    <li className={cn(depth > 0 && "ml-[11px] border-l border-border pl-4")}>
      <div
        className={cn(
          "group flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-muted/60",
          selecting && depth === 0 && selected && "bg-accent-soft/45",
        )}
      >
        {selecting && depth === 0 ? (
          <button
            type="button"
            role="checkbox"
            aria-checked={selected}
            aria-label={`Seleccionar «${task.title}»`}
            onClick={onToggleSelect}
            className="grid size-6 shrink-0 place-items-center rounded text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            {selected ? (
              <CheckSquare className="size-4" />
            ) : (
              <Square className="size-4 text-muted-foreground" />
            )}
          </button>
        ) : (
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              task.priority > 0 ? PRIORITY_META[task.priority].dot : "bg-border",
            )}
          />
        )}

        <div
          className={cn("min-w-0 flex-1", selecting && depth === 0 && "cursor-pointer")}
          onClick={selecting && depth === 0 ? onToggleSelect : undefined}
        >
          <p
            className={cn(
              "line-clamp-2 break-words text-[15px] leading-snug sm:block sm:line-clamp-none sm:truncate",
              task.isCompleted ? "text-faded line-through" : "text-muted-foreground",
            )}
          >
            {task.title}
          </p>
          {depth === 0 && (
            <p className="mt-0.5 font-mono text-[12px] text-faded">
              Estaba en el {inlineDate(task.scheduledDate)}
            </p>
          )}
        </div>

        {depth === 0 && !selecting && (
          <div className="flex shrink-0 items-center transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100">
            <Button
              variant="ghost"
              size="iconSm"
              title="Devolver a hoy"
              aria-label={`Devolver «${task.title}» a hoy`}
              onClick={() => actions.unarchive.mutate({ id: task.id, date: todayIso() })}
            >
              <Undo2 className="size-4" />
            </Button>
            <Button
              variant="danger"
              size="iconSm"
              title="Eliminar definitivamente"
              aria-label={`Eliminar «${task.title}» definitivamente`}
              onClick={() => {
                if (window.confirm(`¿Eliminar definitivamente «${task.title}»?`)) {
                  actions.remove.mutate(task.id);
                }
              }}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        )}
      </div>

      {task.children.length > 0 && (
        <ul>
          {task.children.map((child) => (
            <ArchivedRow
              key={child.id}
              task={child}
              actions={actions}
              selecting={selecting}
              selected={false}
              onToggleSelect={onToggleSelect}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
