/**
 * Raíl de tiempo de la agenda diaria.
 * En reposo toda la franja cabe en el alto del panel (marcas por hora). Al arrastrar
 * un bloque, la escala se amplía a intervalos de 15 min (con scroll anclado al punto
 * agarrado) y vuelve a la vista de horas al soltar. Dos bloques solapados se pintan en columnas.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { X } from "lucide-react";

import { PlanPill } from "@/components/PlanMenu";
import { TaskCircle } from "@/components/TaskCircle";
import type { TaskActions } from "@/hooks/useTasks";
import type { Task } from "@/lib/api";
import {
  ACTIVE_PX_PER_MIN,
  agendaWindow,
  assignColumns,
  blockLabel,
  buildScale,
  dragWindow,
  fitPxPerMin,
  formatTime,
  gapLabel,
  nowMinute,
  parseTime,
  type Block,
} from "@/lib/agenda";
import { nextQuarterHourTime } from "@/lib/dates";
import { habitColor } from "@/lib/habits";
import { useFolderList } from "@/lib/folders";
import { cn } from "@/lib/utils";

const RAIL_WIDTH = 44; // px reservados para las etiquetas de hora
/** Los cambios de hora/duración se ajustan a saltos de 15 min. */
const SNAP_MIN = 15;
const CONTENT_GAP = 10; // px de separación entre la línea vertical y los bloques
/** Padding vertical del contenedor de scroll (py-4 arriba y abajo). */
const VIEWPORT_PADDING = 28;
/** Movimiento mínimo en px antes de considerar un clic como arrastre. */
const DRAG_THRESHOLD_PX = 4;

interface AgendaTimelineProps {
  tasks: Task[];
  viewedDate: string;
  today: string;
  actions: TaskActions;
  scrollRef: RefObject<HTMLDivElement | null>;
  viewportHeight: number;
  /** Cuando se suelta una tarea desde la lista sobre el raíl. */
  onDropTask: (taskId: string, startMinute: number) => void;
}

interface PendingPlan {
  startMinute: number;
  durationMinutes: number;
}

export function AgendaTimeline({
  tasks,
  viewedDate,
  today,
  actions,
  scrollRef,
  viewportHeight,
  onDropTask,
}: AgendaTimelineProps) {
  const folders = useFolderList();
  const isToday = viewedDate === today;

  const [activeAnchor, setActiveAnchor] = useState<number | null>(null);
  const [exiting, setExiting] = useState(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = activeAnchor !== null || exiting;

  // Vista previa optimista local mientras la mutación /plan termina, evitando que el bloque
  // rebote a su hora antigua al soltar.
  const [pendingPlans, setPendingPlans] = useState<Record<string, PendingPlan>>({});

  // Minuto bajo el cursor durante un drag externo (null = sin drag).
  const [dropMinute, setDropMinute] = useState<number | null>(null);
  const [emptyDragOver, setEmptyDragOver] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const [nowTick, setNowTick] = useState<number>(() => nowMinute());

  // Limpia overrides optimistas cuando el servidor ya ha reflejado los nuevos valores.
  useEffect(() => {
    setPendingPlans((prev) => {
      const entries = Object.entries(prev);
      if (entries.length === 0) return prev;
      let changed = false;
      const next: Record<string, PendingPlan> = {};
      for (const [id, pending] of entries) {
        const task = tasks.find((t) => t.id === id);
        const matchesServer =
          task?.plannedStart === formatTime(pending.startMinute) &&
          task?.plannedMinutes === pending.durationMinutes;
        if (matchesServer || !task) {
          changed = true;
        } else {
          next[id] = pending;
        }
      }
      return changed ? next : prev;
    });
  }, [tasks]);

  useEffect(() => {
    if (!isToday) return;
    setNowTick(nowMinute());
    const id = setInterval(() => setNowTick(nowMinute()), 60_000);
    return () => clearInterval(id);
  }, [isToday]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, []);

  // Solo las tareas raíz con hora planificada (o con override optimista en curso).
  const planned = useMemo(
    () =>
      tasks.filter(
        (t) => t.parentId === null && (t.plannedStart != null || pendingPlans[t.id] != null),
      ),
    [tasks, pendingPlans],
  );

  const blocks = useMemo(() => {
    const rawBlocks = planned.map((t) => {
      const override = pendingPlans[t.id];
      const startMinute = override ? override.startMinute : parseTime(t.plannedStart!);
      const durationMinutes = override ? override.durationMinutes : (t.plannedMinutes ?? 30);
      return {
        id: t.id,
        title: t.title,
        folderId: t.folderId,
        startMinute,
        endMinute: startMinute + durationMinutes,
        isCompleted: t.isCompleted,
        completedOnViewedDay: t.completedOnViewedDay,
      };
    });
    return assignColumns(rawBlocks);
  }, [planned, pendingPlans]);

  const now = isToday ? nowTick : null;

  const idleWin = useMemo(() => agendaWindow(blocks, now), [blocks, now]);
  const wideWin = useMemo(() => dragWindow(blocks, now), [blocks, now]);

  const wide = active || dropMinute !== null;
  const win = wide ? wideWin : idleWin;

  const availableHeight = viewportHeight - VIEWPORT_PADDING;
  const tightPxPerMin = fitPxPerMin(idleWin.end - idleWin.start, availableHeight);
  const widePxPerMin = fitPxPerMin(wideWin.end - wideWin.start, availableHeight);
  const pxPerMin = active
    ? Math.max(ACTIVE_PX_PER_MIN, tightPxPerMin)
    : wide
      ? widePxPerMin
      : tightPxPerMin;

  const scale = useMemo(
    () => buildScale(blocks, pxPerMin, win),
    [blocks, pxPerMin, win],
  );

  // Al entrar en zoom, conservamos la posición visual exacta en pantalla del minuto agarrado,
  // teniendo en cuenta el scrollTop que ya tuviera el panel.
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || activeAnchor === null) return;
    const prevViewportOffset =
      (activeAnchor - idleWin.start) * tightPxPerMin - scroller.scrollTop;
    const nextContentY = (activeAnchor - wideWin.start) * pxPerMin;
    scroller.scrollTop = Math.max(0, nextContentY - prevViewportOffset);
  }, [activeAnchor]); // eslint-disable-line react-hooks/exhaustive-deps

  const startExit = () => {
    setActiveAnchor(null);
    setExiting(true);
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    exitTimerRef.current = setTimeout(() => setExiting(false), 260);
  };

  const railLabels = useMemo(() => {
    const MIN_LABEL_GAP_PX = 16;
    const step = active ? 15 : 60;
    const labels: number[] = [];
    const first = Math.ceil(scale.windowStart / step) * step;
    let lastY = -Infinity;
    for (let m = first; m <= scale.windowEnd; m += step) {
      const y = scale.y(m);
      if (y - lastY >= MIN_LABEL_GAP_PX) {
        labels.push(m);
        lastY = y;
      }
    }
    return labels;
  }, [scale, active]);

  // Calcula el minuto (snap 15) a partir de un clientY sobre el raíl.
  // `rect.top` ya refleja el scroll del contenedor padre, así que NO se suma scrollTop.
  const minuteFromClientY = (clientY: number): number => {
    const rect = contentRef.current?.getBoundingClientRect();
    if (!rect || pxPerMin <= 0) return scale.windowStart;
    const relY = clientY - rect.top;
    const raw = relY / pxPerMin + scale.windowStart;
    return Math.max(
      scale.windowStart,
      Math.min(scale.windowEnd - 30, Math.round(raw / SNAP_MIN) * SNAP_MIN),
    );
  };

  const handleReschedule = (id: string, startMinute: number, durationMinutes: number) => {
    setPendingPlans((prev) => ({
      ...prev,
      [id]: { startMinute, durationMinutes },
    }));
    actions.plan.mutate(
      {
        id,
        startTime: formatTime(startMinute),
        durationMinutes,
        date: viewedDate,
      },
      {
        onError: () => {
          setPendingPlans((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
        },
      },
    );
  };

  if (planned.length === 0) {
    return (
      <div
        className={cn(
          "relative flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-14 text-center transition-colors",
          emptyDragOver
            ? "border-accent bg-accent-soft/40"
            : "border-border/80 bg-transparent",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setEmptyDragOver(true);
        }}
        onDragLeave={() => setEmptyDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setEmptyDragOver(false);
          const taskId = e.dataTransfer.getData("text/task-id");
          if (!taskId) return;
          // Sin bloques previos no hay escala visible: colocamos en el próximo cuarto de hora.
          const defaultMinute = parseTime(nextQuarterHourTime(30));
          onDropTask(taskId, defaultMinute);
        }}
      >
        <p className="text-sm text-muted-foreground">
          {emptyDragOver
            ? "Suelta para planificar 30 min"
            : "Aún no hay bloques planificados."}
        </p>
        <p className="mt-1 text-[13px] text-faded">
          Usa{" "}
          <span className="font-medium text-foreground">⋯ → Planificar…</span> en
          cualquier tarea, o{" "}
          <span className="font-medium text-foreground">arrástrala aquí</span>.
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative"
      style={{
        height: scale.totalHeight,
        transition: !active ? "height 420ms cubic-bezier(0.25,0.46,0.45,0.94)" : undefined,
      }}
    >
      {/* ── Etiquetas de hora ───────────────────────────────────────── */}
      {railLabels.map((m) => (
        <div
          key={m}
          className="absolute left-0 z-10 flex items-center"
          style={{ top: scale.y(m) - 7, width: RAIL_WIDTH - 4 }}
        >
          <span className="w-full text-right font-mono text-[11px] tabular-nums text-muted-foreground">
            {formatTime(m)}
          </span>
        </div>
      ))}

      {/* ── Línea guía vertical ────────────────────────────────────── */}
      <div
        className="absolute top-0 w-px bg-border"
        style={{ left: RAIL_WIDTH - 1, height: scale.totalHeight }}
      />

      {/* ── Capa de contenido (a la derecha del raíl, con margen) ──── */}
      <div
        ref={contentRef}
        className="absolute top-0 bottom-0"
        style={{ left: RAIL_WIDTH + CONTENT_GAP, right: 0 }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setDropMinute(minuteFromClientY(e.clientY));
        }}
        onDragLeave={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          setDropMinute(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          const taskId = e.dataTransfer.getData("text/task-id");
          if (!taskId) {
            setDropMinute(null);
            return;
          }
          const minute = minuteFromClientY(e.clientY);
          setDropMinute(null);
          setPendingPlans((prev) => ({
            ...prev,
            [taskId]: { startMinute: minute, durationMinutes: 30 },
          }));
          onDropTask(taskId, minute);
        }}
      >
        {/* Huecos entre bloques: solo informan del tiempo libre */}
        {scale.gaps.map((gap) => {
          const gapMinutes = gap.endMinute - gap.startMinute;
          const topPx = scale.y(gap.startMinute);
          const heightPx = scale.y(gap.endMinute) - topPx;
          const label = gapLabel(gapMinutes);
          return (
            <div
              key={`gap-${gap.startMinute}`}
              className="pointer-events-none absolute left-0 right-0 flex items-center pl-2"
              style={{ top: topPx, height: heightPx }}
            >
              {label && <span className="text-[12px] text-faded">{label}</span>}
            </div>
          );
        })}

        {/* Línea de ahora */}
        {now !== null && now >= scale.windowStart && now <= scale.windowEnd && (
          <div
            className="pointer-events-none absolute left-0 right-0 z-10 flex items-center"
            style={{ top: scale.y(now) - 5 }}
          >
            <div className="-ml-1 size-2.5 shrink-0 rounded-full bg-accent" />
            <div className="h-px flex-1 bg-accent" />
          </div>
        )}

        {/* Bloques */}
        {blocks.map((block) => {
          const task = tasks.find((t) => t.id === block.id);
          if (!task) return null;

          const topPx = scale.y(block.startMinute);
          const heightPx = Math.max(24, scale.y(block.endMinute) - topPx - 2);
          const folder = folders.find((f) => f.id === block.folderId);

          const gutter = block.cols > 1 ? 4 : 0;
          const colWidthPct = 100 / block.cols;
          const leftPct = block.col * colWidthPct;

          const colorName = folder?.color;
          const alpha = block.isCompleted ? 0.25 : 0.18;
          const c = colorName ? habitColor(colorName) : null;
          const bgStyle = c
            ? {
                backgroundColor: `rgba(${c.rgb[0]},${c.rgb[1]},${c.rgb[2]},${alpha})`,
                borderColor: `rgba(${c.rgb[0]},${c.rgb[1]},${c.rgb[2]},0.4)`,
              }
            : {};

          return (
            <AgendaBlock
              key={block.id}
              block={block}
              task={task}
              scaleY={scale.y}
              topPx={topPx}
              heightPx={heightPx}
              leftStyle={`calc(${leftPct}% + ${gutter / 2}px)`}
              widthStyle={`calc(${colWidthPct}% - ${gutter}px)`}
              bgStyle={bgStyle}
              hasColor={!!colorName}
              pxPerMin={pxPerMin}
              animate={!active}
              scrollRef={scrollRef}
              onDragStart={() => {
                if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
                setExiting(false);
                setActiveAnchor(block.startMinute);
              }}
              onDragEnd={startExit}
              onToggle={() =>
                actions.toggleComplete.mutate({
                  id: block.id,
                  completed: block.isCompleted,
                })
              }
              onUnplan={() => actions.unplan.mutate(block.id)}
              onReschedule={(startMinute, durationMinutes) =>
                handleReschedule(block.id, startMinute, durationMinutes)
              }
            />
          );
        })}

        {/* Indicador de drop: línea + hora */}
        {dropMinute !== null && (
          <div
            className="pointer-events-none absolute left-0 right-0 z-30 flex items-center gap-1"
            style={{ top: scale.y(dropMinute) - 1 }}
          >
            <span className="rounded bg-accent px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-accent-foreground">
              {formatTime(dropMinute)}
            </span>
            <div className="h-0.5 flex-1 rounded-full bg-accent" />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Un bloque de la agenda, arrastrable con tres zonas:
 *  - Borde superior  → cambia la hora de inicio (mantiene el fin).
 *  - Cuerpo (centro) → mueve el bloque entero (mantiene la duración).
 *  - Borde inferior  → cambia la duración (mantiene el inicio).
 *
 * Incluye umbral de 4px para evitar zoom accidental al hacer clic, auto-scroll continuo
 * con requestAnimationFrame cerca de los bordes y vista previa magnética al grid de 15 min.
 */
function AgendaBlock({
  block,
  task,
  scaleY,
  topPx,
  heightPx,
  leftStyle,
  widthStyle,
  bgStyle,
  hasColor,
  pxPerMin,
  animate,
  scrollRef,
  onDragStart,
  onDragEnd,
  onToggle,
  onUnplan,
  onReschedule,
}: {
  block: Block;
  task: Task;
  scaleY: (minute: number) => number;
  topPx: number;
  heightPx: number;
  leftStyle: string;
  widthStyle: string;
  bgStyle: React.CSSProperties;
  hasColor: boolean;
  pxPerMin: number;
  animate: boolean;
  scrollRef: RefObject<HTMLDivElement | null>;
  onDragStart: () => void;
  onDragEnd: () => void;
  onToggle: () => void;
  onUnplan: () => void;
  onReschedule: (startMinute: number, durationMinutes: number) => void;
}) {
  const duration = block.endMinute - block.startMinute;
  const [drag, setDrag] = useState<{
    kind: "move" | "top" | "bottom";
    dy: number;
  } | null>(null);

  const sessionRef = useRef<{
    kind: "move" | "top" | "bottom";
    pointerId: number;
    startY: number;
    lastClientY: number;
    startScroll: number | null;
    activated: boolean;
    rafId: number | null;
  } | null>(null);

  const stopAutoScroll = () => {
    const s = sessionRef.current;
    if (s?.rafId != null) {
      cancelAnimationFrame(s.rafId);
      s.rafId = null;
    }
  };

  useEffect(() => stopAutoScroll, []);

  const snap = (min: number) => Math.round(min / SNAP_MIN) * SNAP_MIN;

  let previewStart = block.startMinute;
  let previewDuration = duration;
  if (drag) {
    const deltaMin = snap(drag.dy / pxPerMin);
    if (drag.kind === "move") {
      previewStart = Math.max(0, Math.min(1440 - duration, block.startMinute + deltaMin));
    } else if (drag.kind === "bottom") {
      previewDuration = Math.max(
        SNAP_MIN,
        Math.min(Math.min(720, 1440 - block.startMinute), duration + deltaMin),
      );
    } else {
      const minStart = Math.max(0, block.endMinute - 720);
      previewStart = Math.max(
        minStart,
        Math.min(block.endMinute - SNAP_MIN, block.startMinute + deltaMin),
      );
      previewDuration = block.endMinute - previewStart;
    }
  }

  const updateDragFromPointer = (clientY: number) => {
    const session = sessionRef.current;
    if (!session || !session.activated) return;
    const scroller = scrollRef.current;
    if (scroller && session.startScroll === null) {
      session.startScroll = scroller.scrollTop;
    }
    const scrollDelta = scroller
      ? scroller.scrollTop - (session.startScroll ?? scroller.scrollTop)
      : 0;
    const dy = clientY - session.startY + scrollDelta;
    setDrag({ kind: session.kind, dy });
  };

  const ensureAutoScrollLoop = () => {
    const session = sessionRef.current;
    if (!session || session.rafId != null) return;

    const tick = () => {
      const s = sessionRef.current;
      const scroller = scrollRef.current;
      if (!s || !s.activated || !scroller) {
        if (s) s.rafId = null;
        return;
      }

      const rect = scroller.getBoundingClientRect();
      const EDGE = 44;
      const SPEED = 8;
      let delta = 0;
      if (s.lastClientY < rect.top + EDGE) delta = -SPEED;
      else if (s.lastClientY > rect.bottom - EDGE) delta = SPEED;

      if (delta !== 0) {
        const prevTop = scroller.scrollTop;
        scroller.scrollTop += delta;
        if (scroller.scrollTop !== prevTop) {
          updateDragFromPointer(s.lastClientY);
        }
        s.rafId = requestAnimationFrame(tick);
      } else {
        s.rafId = null;
      }
    };

    session.rafId = requestAnimationFrame(tick);
  };

  const begin = (kind: "move" | "top" | "bottom") => (e: React.PointerEvent) => {
    if (block.isCompleted || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    sessionRef.current = {
      kind,
      pointerId: e.pointerId,
      startY: e.clientY,
      lastClientY: e.clientY,
      startScroll: null,
      activated: false,
      rafId: null,
    };
  };

  const onMove = (e: React.PointerEvent) => {
    const session = sessionRef.current;
    if (!session || session.pointerId !== e.pointerId) return;

    session.lastClientY = e.clientY;

    if (!session.activated) {
      if (Math.abs(e.clientY - session.startY) < DRAG_THRESHOLD_PX) return;
      session.activated = true;
      onDragStart();
      setDrag({ kind: session.kind, dy: e.clientY - session.startY });
      return;
    }

    updateDragFromPointer(e.clientY);
    ensureAutoScrollLoop();
  };

  const onEnd = (e: React.PointerEvent) => {
    const session = sessionRef.current;
    if (!session || session.pointerId !== e.pointerId) return;

    stopAutoScroll();
    const wasActivated = session.activated;
    sessionRef.current = null;

    if (wasActivated && drag) {
      const changed =
        previewStart !== block.startMinute || previewDuration !== duration;
      if (changed) onReschedule(previewStart, previewDuration);
    }

    setDrag(null);
    if (wasActivated) onDragEnd();
  };

  const dragHandlers = {
    onPointerMove: onMove,
    onPointerUp: onEnd,
    onPointerCancel: onEnd,
    style: { touchAction: "none" as const },
  };

  const dragging = drag !== null;
  // Vista previa ajustada al grid de 15 min y acotada al raíl para que lo que ves sea exacto.
  const liveTop = dragging ? scaleY(previewStart) : topPx;
  const liveHeight = dragging
    ? Math.max(24, scaleY(previewStart + previewDuration) - liveTop - 2)
    : heightPx;
  const compact = liveHeight < 46;

  return (
    <div
      className={cn(
        "group/block absolute isolate overflow-hidden rounded-md border border-border transition-shadow",
        !hasColor && "border-border bg-muted",
        block.isCompleted && "opacity-60",
        dragging && "z-20 shadow-lg ring-2 ring-accent/50",
      )}
      style={{
        top: liveTop,
        height: liveHeight,
        left: leftStyle,
        width: widthStyle,
        transition:
          animate && !dragging
            ? "top 0.2s cubic-bezier(0.25,0.46,0.45,0.94), height 0.2s cubic-bezier(0.25,0.46,0.45,0.94)"
            : undefined,
        ...bgStyle,
      }}
    >
      {/* Cuerpo: mover el bloque entero */}
      <div
        className={cn(
          "flex h-full items-start gap-1.5 px-2 py-1",
          !block.isCompleted && (dragging ? "cursor-grabbing" : "cursor-grab"),
        )}
        onPointerDown={begin("move")}
        {...dragHandlers}
      >
        <div className="min-w-0 flex-1 overflow-hidden">
          {!compact && (
            <p className="truncate font-mono text-[11px] tabular-nums text-muted-foreground">
              {dragging
                ? blockLabel(formatTime(previewStart), previewDuration)
                : blockLabel(formatTime(block.startMinute), duration)}
            </p>
          )}
          <p
            className={cn(
              "truncate text-[13px] font-medium leading-tight",
              block.isCompleted && "line-through",
              compact && "mt-0.5",
            )}
          >
            {task.title}
          </p>
        </div>

        <div
          className="relative z-10 mt-0.5 flex shrink-0 items-center gap-0.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {!dragging && !block.isCompleted && (
            <PlanPill
              currentStart={formatTime(block.startMinute)}
              currentMinutes={duration}
              onPlan={(startTime, durationMinutes) =>
                onReschedule(parseTime(startTime), durationMinutes)
              }
              onUnplan={onUnplan}
              className="h-6 bg-transparent px-1 text-muted-foreground hover:bg-background/60 hover:text-foreground focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/block:opacity-100"
            />
          )}
          {!dragging && (
            <button
              type="button"
              onClick={onUnplan}
              title="Quitar de la agenda"
              aria-label={`Quitar ${task.title} de la agenda`}
              className="grid size-6 place-items-center rounded text-muted-foreground transition-opacity hover:bg-background/60 hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/block:opacity-100"
            >
              <X className="size-3" />
            </button>
          )}
          <TaskCircle
            completed={block.isCompleted}
            fresh={block.completedOnViewedDay}
            small
            onToggle={onToggle}
          />
        </div>
      </div>

      {/* Bordes: redimensionar (no cubren los botones de la esquina derecha) */}
      {!block.isCompleted && (
        <>
          <div
            className="absolute left-0 right-14 top-0 h-2 cursor-ns-resize"
            onPointerDown={begin("top")}
            {...dragHandlers}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize"
            onPointerDown={begin("bottom")}
            {...dragHandlers}
          />
        </>
      )}
    </div>
  );
}
