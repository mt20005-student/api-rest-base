"use client";

import { useCallback, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/api/client";
import type { ResourceClient } from "@/lib/api/resources";

export function useApiQuery<T>(key: string | null, fetcher: () => Promise<T>) {
  return useSWR<T>(key, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });
}

interface MutationOptions {
  success?: string;
  invalidate?: string[];
}

export function useApiMutation() {
  const { mutate } = useSWRConfig();
  const [isPending, setIsPending] = useState(false);

  const run = useCallback(
    async <T,>(action: () => Promise<T>, options?: MutationOptions): Promise<T> => {
      setIsPending(true);
      try {
        const result = await action();
        const keys = options?.invalidate ?? [];
        if (keys.length > 0) {
          await mutate(
            (key) =>
              typeof key === "string" &&
              keys.some((prefix) => key === prefix || key.startsWith(`${prefix}:`)),
            undefined,
            { revalidate: true },
          );
        }
        if (options?.success) toast.success(options.success);
        return result;
      } catch (error) {
        toast.error(getErrorMessage(error));
        throw error;
      } finally {
        setIsPending(false);
      }
    },
    [mutate],
  );

  return { run, isPending };
}

export function useCrudResource<T>(
  key: string,
  resource: ResourceClient<T>,
  invalidate: string[] = [],
) {
  const query = useApiQuery<T[]>(key, resource.list);
  const { run, isPending } = useApiMutation();
  const keys = [key, ...invalidate];

  return {
    items: query.data ?? [],
    data: query.data,
    isLoading: query.isLoading,
    isValidating: query.isValidating,
    error: query.error,
    refresh: query.mutate,
    isPending,
    create: (input: Record<string, unknown>) =>
      run(() => resource.create(input), {
        success: "Registro creado correctamente",
        invalidate: keys,
      }),
    update: (id: number, input: Record<string, unknown>) =>
      run(() => resource.update(id, input), {
        success: "Cambios guardados correctamente",
        invalidate: keys,
      }),
    remove: (id: number) =>
      run(() => resource.remove(id), {
        success: "Registro eliminado",
        invalidate: keys,
      }),
    deactivate: resource.deactivate
      ? (id: number) =>
          run(() => resource.deactivate!(id), {
            success: "Registro desactivado",
            invalidate: keys,
          })
      : undefined,
  };
}
