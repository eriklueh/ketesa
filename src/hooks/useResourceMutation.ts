import { useMutation, useQueryClient } from "@tanstack/react-query";
import dataProvider from "../providers/data";
import type { Identifier, RaRecord } from "../providers/types/ra-compat";

// ---------------------------------------------------------------------------
// useCreateResource
// ---------------------------------------------------------------------------

interface CreateVariables {
  data: Record<string, unknown>;
  meta?: Record<string, unknown>;
}

export const useCreateResource = (resource: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: CreateVariables) => {
      const result = await dataProvider.create(resource, variables);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [resource] });
    },
  });
};

// ---------------------------------------------------------------------------
// useUpdateResource
// ---------------------------------------------------------------------------

interface UpdateVariables {
  id: Identifier;
  data: Partial<RaRecord>;
  previousData?: RaRecord;
  meta?: Record<string, unknown>;
}

export const useUpdateResource = (resource: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: UpdateVariables) => {
      const result = await dataProvider.update(resource, variables);
      return result;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      queryClient.invalidateQueries({
        queryKey: [resource, "one", variables.id],
      });
    },
  });
};

// ---------------------------------------------------------------------------
// useDeleteResource
// ---------------------------------------------------------------------------

interface DeleteVariables {
  id: Identifier;
  previousData?: RaRecord;
  meta?: Record<string, unknown>;
}

export const useDeleteResource = (resource: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: DeleteVariables) => {
      const result = await dataProvider.delete(resource, variables);
      return result;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      queryClient.removeQueries({
        queryKey: [resource, "one", variables.id],
      });
    },
  });
};

// ---------------------------------------------------------------------------
// useDeleteManyResources
// ---------------------------------------------------------------------------

interface DeleteManyVariables {
  ids: Identifier[];
  meta?: Record<string, unknown>;
}

export const useDeleteManyResources = (resource: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: DeleteManyVariables) => {
      const result = await dataProvider.deleteMany(resource, variables);
      return result;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      for (const id of variables.ids) {
        queryClient.removeQueries({
          queryKey: [resource, "one", id],
        });
      }
    },
  });
};
