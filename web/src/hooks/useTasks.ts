import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, type CreateTaskInput, type UpdateTaskInput } from "@/lib/api";

export function useDay(date: string, enabled = true) {
  return useQuery({ queryKey: ["day", date], queryFn: () => api.day(date), enabled });
}

export function useUpcoming(enabled: boolean) {
  return useQuery({ queryKey: ["upcoming"], queryFn: () => api.upcoming(), enabled });
}

export function useHidden(date: string, enabled = true) {
  return useQuery({
    queryKey: ["hidden", date],
    queryFn: () => api.hidden(date),
    enabled,
  });
}

export function useArchive(enabled: boolean) {
  return useQuery({ queryKey: ["archive"], queryFn: () => api.archive(), enabled });
}

export function useFolders() {
  return useQuery({ queryKey: ["folders"], queryFn: () => api.folders() });
}

export function useFolderTasks(id: string | null) {
  return useQuery({
    queryKey: ["folder", id],
    queryFn: () => api.folderTasks(id!),
    enabled: id !== null,
  });
}

export function useCounts() {
  return useQuery({ queryKey: ["counts"], queryFn: () => api.counts() });
}

export interface TaskNotification {
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

/**
 * Todas las acciones sobre tareas, con invalidación selectiva de caché según el alcance
 * de cada mutación, notificación de errores y avisos discretos con deshacer.
 */
export function useTaskActions(
  viewedDate: string,
  onError?: (message: string) => void,
  onNotify?: (notice: TaskNotification) => void,
) {
  const queryClient = useQueryClient();

  const invalidate = (keys: readonly string[]) => {
    for (const key of keys) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };

  const handleError = (error: Error) => {
    onError?.(error.message || "No se pudo completar la operación.");
  };

  const ALL_TASK_VIEWS = [
    "day",
    "upcoming",
    "hidden",
    "archive",
    "folder",
    "folders",
    "counts",
    "analytics",
    "stale",
  ] as const;

  const create = useMutation({
    mutationFn: (input: CreateTaskInput) =>
      api.create({ scheduledDate: viewedDate, ...input }),
    onSuccess: () => invalidate(["day", "upcoming", "folder", "folders", "counts", "stale"]),
    onError: handleError,
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) =>
      api.update(id, input),
    onSuccess: () => invalidate(["day", "upcoming", "folder", "counts", "stale"]),
    onError: handleError,
  });

  const toggleComplete = useMutation({
    mutationFn: async ({
      id,
      completed,
      date,
    }: {
      id: string;
      completed: boolean;
      date?: string;
    }) => {
      const targetDate = date ?? viewedDate;
      try {
        if (completed) {
          return await api.uncomplete(id, targetDate);
        }
        // Al completar, mantenemos la fila ~420 ms mientras corre la micro-animación
        // (check + tachado + desvanecimiento) para que el usuario confirme qué tarea se marcó.
        const [result] = await Promise.all([
          api.complete(id, targetDate),
          new Promise((resolve) => setTimeout(resolve, 420)),
        ]);
        return result;
      } finally {
        invalidate(["day", "upcoming", "folder", "folders", "counts", "analytics", "stale"]);
      }
    },
    onError: handleError,
  });

  const setFolder = useMutation({
    mutationFn: ({ id, folderId }: { id: string; folderId: string | null }) =>
      api.setFolder(id, folderId),
    onSuccess: () => invalidate(["day", "upcoming", "folder", "folders", "counts", "stale"]),
    onError: handleError,
  });

  const archive = useMutation({
    mutationFn: api.archiveTask,
    onSuccess: (_data, id) => {
      invalidate(ALL_TASK_VIEWS);
      onNotify?.({
        message: "Mandada al archivo.",
        onUndo: () => unarchive.mutate({ id, date: viewedDate }),
      });
    },
    onError: handleError,
  });

  const unarchive = useMutation({
    mutationFn: ({ id, date }: { id: string; date: string }) => api.unarchive(id, date),
    onSuccess: (_data, { id }) => {
      invalidate(ALL_TASK_VIEWS);
      onNotify?.({
        message: "Devuelta a hoy.",
        onUndo: () => archive.mutate(id),
      });
    },
    onError: handleError,
  });

  const hide = useMutation({
    mutationFn: ({ id, date }: { id: string; date?: string }) =>
      api.hide(id, date ?? viewedDate),
    onSuccess: (_data, { id }) => {
      invalidate(["day", "hidden", "counts"]);
      onNotify?.({
        message: "Oculta por hoy.",
        onUndo: () => unhide.mutate(id),
      });
    },
    onError: handleError,
  });

  const unhide = useMutation({
    mutationFn: api.unhide,
    onSuccess: () => invalidate(["day", "hidden", "counts"]),
    onError: handleError,
  });

  const remove = useMutation({
    mutationFn: api.remove,
    onSuccess: () => invalidate(ALL_TASK_VIEWS),
    onError: handleError,
  });

  const reorder = useMutation({
    mutationFn: api.reorder,
    onSuccess: () => invalidate(["day", "upcoming", "folder"]),
    onError: handleError,
  });

  const plan = useMutation({
    mutationFn: ({
      id,
      startTime,
      durationMinutes,
      date,
    }: {
      id: string;
      startTime: string;
      durationMinutes: number;
      date?: string;
    }) => api.plan(id, { startTime, durationMinutes, date }),
    onSuccess: () => invalidate(["day"]),
    onError: handleError,
  });

  const unplan = useMutation({
    mutationFn: (id: string) => api.unplan(id),
    onSuccess: () => invalidate(["day"]),
    onError: handleError,
  });

  return {
    create,
    update,
    toggleComplete,
    setFolder,
    archive,
    unarchive,
    hide,
    unhide,
    remove,
    reorder,
    plan,
    unplan,
  };
}

export function useFolderActions(onError?: (message: string) => void) {
  const queryClient = useQueryClient();
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["folders"] });
    queryClient.invalidateQueries({ queryKey: ["folder"] });
    queryClient.invalidateQueries({ queryKey: ["day"] });
    queryClient.invalidateQueries({ queryKey: ["upcoming"] });
    queryClient.invalidateQueries({ queryKey: ["counts"] });
    queryClient.invalidateQueries({ queryKey: ["stale"] });
  };

  const handleError = (error: Error) => {
    onError?.(error.message || "No se pudo actualizar la carpeta.");
  };

  const create = useMutation({
    mutationFn: ({ name, color }: { name: string; color: string }) =>
      api.createFolder(name, color),
    onSuccess: refresh,
    onError: handleError,
  });

  const update = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: { name?: string; color?: string; isExcluded?: boolean };
    }) => api.updateFolder(id, input),
    onSuccess: refresh,
    onError: handleError,
  });

  const remove = useMutation({
    mutationFn: api.deleteFolder,
    onSuccess: refresh,
    onError: handleError,
  });

  return { create, update, remove };
}

export type TaskActions = ReturnType<typeof useTaskActions>;
export type FolderActions = ReturnType<typeof useFolderActions>;
