import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Menu, X } from "lucide-react";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { AddTaskBar } from "@/components/AddTaskBar";
import { ArchivePanel } from "@/components/ArchivePanel";
import { DayHeader } from "@/components/DayHeader";
import { DayView } from "@/components/DayView";
import { FolderView } from "@/components/FolderView";
import { LoginScreen } from "@/components/LoginScreen";
import { Sidebar, type View } from "@/components/Sidebar";
import { SortToggle } from "@/components/SortToggle";
import { ToastBar, type ToastNotice } from "@/components/ToastBar";
import { UpcomingView } from "@/components/UpcomingView";
import { Button } from "@/components/ui/button";
import { useAnalytics, useStale } from "@/hooks/useAnalytics";
import { useHabitActions, useHabits } from "@/hooks/useHabits";
import { useStrengthActions, useStrengths } from "@/hooks/useStrengths";
import {
  useArchive,
  useCounts,
  useDay,
  useFolderActions,
  useFolders,
  useFolderTasks,
  useHidden,
  useTaskActions,
  useUpcoming,
} from "@/hooks/useTasks";
import { api, onUnauthorized } from "@/lib/api";
import { shiftIso, todayIso } from "@/lib/dates";
import { colorDot, FoldersContext } from "@/lib/folders";
import { strengthStreak } from "@/lib/strengths";
import { cn } from "@/lib/utils";

const AgendaPanel = lazy(() =>
  import("@/components/AgendaPanel").then((m) => ({ default: m.AgendaPanel })),
);
const AnalyticsView = lazy(() =>
  import("@/components/AnalyticsView").then((m) => ({ default: m.AnalyticsView })),
);
const HabitsView = lazy(() =>
  import("@/components/HabitsView").then((m) => ({ default: m.HabitsView })),
);
const StaleTasksView = lazy(() =>
  import("@/components/StaleTasksView").then((m) => ({ default: m.StaleTasksView })),
);
const StrengthsView = lazy(() =>
  import("@/components/StrengthsView").then((m) => ({ default: m.StrengthsView })),
);

/**
 * Portería de la app: tema y candado. Mientras haga falta contraseña no se monta el resto,
 * así que no se dispara ninguna consulta a la API antes de tener sesión.
 */
export type Theme = "light" | "gray" | "dark";

export default function App() {
  const queryClient = useQueryClient();
  const [locked, setLocked] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "gray" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.classList.remove("dark", "gray");
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else if (theme === "gray") {
      document.documentElement.classList.add("gray");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  const auth = useQuery({
    queryKey: ["auth"],
    queryFn: () => api.authStatus(),
    staleTime: Infinity,
    retry: false,
  });

  // Si una cookie caduca a media sesión, cualquier 401 devuelve a la pantalla de acceso.
  useEffect(() => {
    onUnauthorized(() => setLocked(true));
    return () => onUnauthorized(null);
  }, []);

  useEffect(() => {
    if (auth.data) setLocked(auth.data.required && !auth.data.authenticated);
  }, [auth.data]);

  if (auth.isPending) return <div className="min-h-screen bg-background" />;

  const isLocked = locked || Boolean(auth.data?.required && !auth.data?.authenticated);

  if (isLocked) {
    return (
      <LoginScreen
        onEntered={() => {
          setLocked(false);
          queryClient.setQueryData(["auth"], { required: true, authenticated: true });
          queryClient.invalidateQueries();
        }}
      />
    );
  }

  return <Planner theme={theme} onSetTheme={setTheme} />;
}

function Planner({ theme, onSetTheme }: { theme: Theme; onSetTheme: (t: Theme) => void }) {
  const [view, setView] = useState<View>({ kind: "today" });
  const [today, setToday] = useState(todayIso);
  const [date, setDate] = useState(todayIso);
  const todayRef = useRef(today);
  todayRef.current = today;
  const [menuOpen, setMenuOpen] = useState(false);
  const [agendaOpen, setAgendaOpen] = useState(
    () => window.innerWidth >= 1024 && localStorage.getItem("agendaOpen") === "true",
  );
  const [habitError, setHabitError] = useState<string | null>(null);
  const [appError, setAppError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastSeqRef = useRef(0);
  const [sortByPriority, setSortByPriority] = useState(
    () => localStorage.getItem("sortByPriority") === "true",
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem("sidebarCollapsed") === "true",
  );

  const notify = (notice: Omit<ToastNotice, "id">) => {
    toastSeqRef.current += 1;
    setToast({ id: toastSeqRef.current, ...notice });
  };

  // Si la pestaña queda abierta de un día para otro, avanza "hoy" automáticamente al volver.
  useEffect(() => {
    const syncToday = () => {
      const current = todayIso();
      if (current === todayRef.current) return;
      const previousToday = todayRef.current;
      todayRef.current = current;
      setToday(current);
      setDate((prev) => (prev === previousToday ? current : prev));
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") syncToday();
    };

    window.addEventListener("focus", syncToday);
    document.addEventListener("visibilitychange", onVisibility);
    const interval = setInterval(syncToday, 60_000);
    return () => {
      window.removeEventListener("focus", syncToday);
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("sortByPriority", String(sortByPriority));
  }, [sortByPriority]);

  useEffect(() => {
    localStorage.setItem("sidebarCollapsed", String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  useEffect(() => {
    localStorage.setItem("agendaOpen", String(agendaOpen));
  }, [agendaOpen]);

  // Los avisos de hábitos (p. ej. el límite de días saltados) se van solos.
  useEffect(() => {
    if (!habitError) return;
    const timer = setTimeout(() => setHabitError(null), 5000);
    return () => clearTimeout(timer);
  }, [habitError]);

  useEffect(() => {
    if (!appError) return;
    const timer = setTimeout(() => setAppError(null), 5000);
    return () => clearTimeout(timer);
  }, [appError]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Atajos globales seguros (solo fuera de campos editables y diálogos modales).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;

      const key = event.key.toLowerCase();
      if (key === "n") {
        event.preventDefault();
        const existing = document.getElementById("new-task-title") as HTMLInputElement | null;
        if (existing) {
          existing.focus();
        } else {
          setView({ kind: "today" });
          setDate(todayRef.current);
          requestAnimationFrame(() => {
            (document.getElementById("new-task-title") as HTMLInputElement | null)?.focus();
          });
        }
      } else if (key === "a" && view.kind === "today") {
        event.preventDefault();
        setAgendaOpen((open) => {
          const next = !open;
          if (next && window.innerWidth >= 1024 && window.innerWidth < 1280) {
            setSidebarCollapsed(true);
          }
          return next;
        });
      } else if (key === "[" && view.kind === "today") {
        event.preventDefault();
        setDate((prev) => shiftIso(prev, -1));
      } else if (key === "]" && view.kind === "today") {
        event.preventDefault();
        setDate((prev) => shiftIso(prev, 1));
      } else if (key === "t") {
        event.preventDefault();
        setView({ kind: "today" });
        setDate(todayRef.current);
      } else if (
        key === "o" &&
        (view.kind === "today" || view.kind === "upcoming" || view.kind === "folder")
      ) {
        event.preventDefault();
        setSortByPriority((value) => !value);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [view.kind]);

  const isDay = view.kind === "today";
  const isHabits = view.kind === "habits";
  const isStrengths = view.kind === "strengths";
  const isAnalytics = view.kind === "analytics";
  const isStale = view.kind === "stale";
  // Fuera de la vista de un día, lo que se crea o se completa cuenta como de hoy.
  const viewedDate = isDay ? date : today;

  // Ventana de la rejilla de hábitos: dos semanas que terminan hoy.
  const habitDays = useMemo(() => {
    return Array.from({ length: 14 }, (_, index) => shiftIso(today, index - 13));
  }, [today]);

  const habits = useHabits(habitDays[0], habitDays[habitDays.length - 1], isHabits);
  const habitActions = useHabitActions(setHabitError);

  const strengths = useStrengths(isStrengths);
  const strengthActions = useStrengthActions(setAppError);

  const analytics = useAnalytics(isAnalytics);
  const stale = useStale(isAnalytics || isStale);

  const folders = useFolders();
  const counts = useCounts();
  const day = useDay(date, isDay);
  const hidden = useHidden(date, isDay);
  const upcoming = useUpcoming(view.kind === "upcoming");
  const archive = useArchive(view.kind === "archive");
  const folderTasks = useFolderTasks(view.kind === "folder" ? view.id : null);
  const actions = useTaskActions(viewedDate, setAppError, notify);
  const folderActions = useFolderActions(setAppError);

  const folderList = folders.data ?? [];
  const currentFolder =
    view.kind === "folder" ? folderList.find((item) => item.id === view.id) : undefined;

  const openView = (next: View) => {
    setView(next);
    setMenuOpen(false);
    if (next.kind === "today") setDate(today);
  };

  const showComposer = isDay || view.kind === "folder";

  // El orden solo aplica a listas de tareas: ni el archivo ni los hábitos lo usan.
  const sortToggle = (
    <SortToggle
      sortByPriority={sortByPriority}
      onToggle={() => setSortByPriority((value) => !value)}
    />
  );

  return (
    <FoldersContext value={folderList}>
      <div className="flex min-h-screen overflow-x-clip bg-background">
        <Sidebar
          view={view}
          onSelect={openView}
          folders={folderList}
          counts={counts.data}
          folderActions={folderActions}
          theme={theme}
          onSetTheme={onSetTheme}
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        />

        <div className="flex min-w-0 flex-1">
          {/* columna principal */}
          <div className="flex min-w-0 flex-1 flex-col">
          {/* En escritorio no hay barra superior: los controles viven en la cabecera de cada
              vista. Aquí arriba solo queda lo que el móvil necesita, con la lateral plegada. */}
          <header className="sticky top-0 z-10 flex items-center gap-1 border-b border-border bg-background/85 px-3.5 py-2 backdrop-blur md:hidden">
            <Button
              variant="ghost"
              size="iconSm"
              title="Menú"
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="size-4" />
            </Button>
            <span className="font-serif text-[18px] font-medium tracking-[-0.015em]">Panificador</span>
          </header>

          <main
            className={cn(
              "@container mx-auto w-full px-3.5 pb-24 pt-5 sm:px-6 sm:pt-8",
              // La rejilla de hábitos necesita más ancho que una lista de tareas.
              isHabits ? "max-w-6xl" : "max-w-4xl",
            )}
          >
            {isDay && (
              <DayHeader
                date={date}
                onChange={setDate}
                action={sortToggle}
                agendaOpen={agendaOpen}
                onToggleAgenda={() =>
                  setAgendaOpen((open) => {
                    const next = !open;
                    if (next && window.innerWidth >= 1024 && window.innerWidth < 1280) {
                      setSidebarCollapsed(true);
                    }
                    return next;
                  })
                }
                doneTasks={day.data?.tasks.filter((t) => t.parentId === null && t.isCompleted).length}
                totalTasks={day.data?.tasks.filter((t) => t.parentId === null).length}
              />
            )}

            {view.kind === "upcoming" && (
              <ViewHeader
                title="Futuras"
                subtitle="Lo que has planificado para más adelante."
                action={sortToggle}
              />
            )}

            {view.kind === "archive" && (
              <ViewHeader
                title="Archivo"
                subtitle="Tareas apartadas de la vista. Puedes devolverlas a hoy cuando quieras."
              />
            )}

            {view.kind === "folder" && (
              <ViewHeader
                title={currentFolder?.name ?? "Carpeta"}
                subtitle="Todo lo de esta carpeta, sin importar el día."
                dot={colorDot(currentFolder?.color)}
                action={sortToggle}
              />
            )}

            {isHabits && (
              <ViewHeader
                title="Hábitos"
                subtitle="Cadenas de días, al margen de las tareas. Hoy es la última columna."
              />
            )}

            {isStrengths && (
              <ViewHeader
                title="Fortalezas"
                subtitle={strengthSubtitle(strengthStreak(strengths.data))}
              />
            )}

            {isAnalytics && (
              <ViewHeader
                title="Análisis"
                subtitle={analyticsSubtitle()}
              />
            )}

            {isStale && (
              <ViewHeader
                title="Antiguas"
                subtitle="Tareas acumuladas en el tiempo. Desbloquéalas superando el perfeccionismo."
              />
            )}

            {appError && (
              <div
                role="alert"
                className="mb-4 flex items-center gap-2 rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-[13px] text-danger animate-pop-in"
              >
                <span className="flex-1">{appError}</span>
                <button
                  type="button"
                  onClick={() => setAppError(null)}
                  aria-label="Cerrar aviso"
                  className="rounded p-0.5 hover:bg-danger/10"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}

            {showComposer && (
              <div className="mb-4">
                <AddTaskBar
                  placeholder={
                    currentFolder
                      ? `Añadir a ${currentFolder.name}…`
                      : "Añadir una tarea…"
                  }
                  onAdd={(title, priority) =>
                    actions.create.mutate({
                      title,
                      priority,
                      scheduledDate: viewedDate,
                      folderId: view.kind === "folder" ? view.id : null,
                    })
                  }
                />
              </div>
            )}

            {isDay && (
              <DayView
                day={day.data}
                hidden={hidden.data}
                isLoading={day.isLoading}
                actions={actions}
                sortByPriority={sortByPriority}
              />
            )}

            {view.kind === "upcoming" && (
              <UpcomingView
                days={upcoming.data}
                isLoading={upcoming.isLoading}
                actions={actions}
                sortByPriority={sortByPriority}
                onOpenDay={(value) => {
                  setDate(value);
                  setView({ kind: "today" });
                }}
              />
            )}

            {view.kind === "archive" && (
              <ArchivePanel
                tasks={archive.data}
                isLoading={archive.isLoading}
                actions={actions}
              />
            )}

            {view.kind === "folder" && (
              <FolderView
                tasks={folderTasks.data}
                isLoading={folderTasks.isLoading}
                actions={actions}
                sortByPriority={sortByPriority}
              />
            )}

            <Suspense fallback={<p className="px-2 py-8 text-sm text-muted-foreground">Cargando…</p>}>
              {isStrengths && (
                <StrengthsView
                  feed={strengths.data}
                  isLoading={strengths.isLoading}
                  actions={strengthActions}
                />
              )}

              {isHabits && (
                <HabitsView
                  habits={habits.data}
                  isLoading={habits.isLoading}
                  days={habitDays}
                  today={today}
                  actions={habitActions}
                  error={habitError}
                  onDismissError={() => setHabitError(null)}
                />
              )}

              {isAnalytics && (
                <AnalyticsView
                  data={analytics.data}
                  isLoading={analytics.isLoading}
                  today={today}
                  staleTasks={stale.data}
                  actions={actions}
                />
              )}

              {isStale && (
                <StaleTasksView
                  tasks={stale.data}
                  isLoading={stale.isLoading}
                  today={today}
                  actions={actions}
                />
              )}
            </Suspense>
          </main>
          </div>

          {/* Panel de agenda: solo en la vista de un día */}
          {isDay && agendaOpen && (
            <Suspense fallback={null}>
              <AgendaPanel
                open={agendaOpen}
                onClose={() => setAgendaOpen(false)}
                day={day.data}
                viewedDate={date}
                today={today}
                actions={actions}
              />
            </Suspense>
          )}
        </div>
      </div>
      <ToastBar toast={toast} onDismiss={() => setToast(null)} />
    </FoldersContext>
  );
}

/** El subtítulo de Fortalezas tira de la racha para dar un empujón. */
function strengthSubtitle(streak: number): string {
  if (streak === 0) return "Momentos en los que fuiste fuerte, día a día.";
  if (streak === 1) return "Hoy ya has apuntado algo. Mañana, otra vez.";
  return `${streak} días seguidos apuntando algo. No lo rompas.`;
}

function analyticsSubtitle(): string {
  return "Tu ritmo de tareas completadas, día a día.";
}

function ViewHeader({
  title,
  subtitle,
  dot,
  action,
}: {
  title: string;
  subtitle: string;
  dot?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex items-end gap-3 border-b border-border pb-4">
      <div className="min-w-0 flex-1">
        <h1 className="flex items-center gap-2.5 font-serif text-[28px] font-normal leading-[1.12] tracking-[-0.02em] text-balance sm:text-[32px]">
          {dot && <span className={cn("size-2.5 shrink-0 rounded-full", dot)} />}
          <span className="truncate">{title}</span>
        </h1>
        <p className="mt-1.5 font-mono text-[12px] text-muted-foreground">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
