import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";

export function useStrengths(enabled: boolean) {
  return useQuery({
    queryKey: ["strengths"],
    queryFn: () => api.strengths(),
    enabled,
  });
}

export function useStrengthActions(onError?: (message: string) => void) {
  const queryClient = useQueryClient();
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["strengths"] });
    queryClient.invalidateQueries({ queryKey: ["counts"] });
  };

  const handleError = (error: Error) => {
    onError?.(error.message || "No se pudo guardar la nota.");
  };

  const create = useMutation({
    mutationFn: (input: { text: string; label?: string | null; date?: string }) =>
      api.createStrength(input),
    onSuccess: refresh,
    onError: handleError,
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { text?: string; label?: string } }) =>
      api.updateStrength(id, input),
    onSuccess: refresh,
    onError: handleError,
  });

  const remove = useMutation({
    mutationFn: api.deleteStrength,
    onSuccess: refresh,
    onError: handleError,
  });

  return { create, update, remove };
}

export type StrengthActions = ReturnType<typeof useStrengthActions>;
