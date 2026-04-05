import { useQuery } from "@tanstack/react-query";
import dataProvider from "../providers/data";
import type { RaRecord } from "../providers/types/ra-compat";

interface UseResourceManyRefParams {
  resource: string;
  target: string;
  id: string | number;
  pagination?: { page: number; perPage: number };
  sort?: { field: string; order: "ASC" | "DESC" };
  enabled?: boolean;
}

interface UseResourceManyRefResult {
  data: RaRecord[];
  total: number | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export const useResourceManyRef = ({
  resource,
  target,
  id,
  pagination = { page: 1, perPage: 25 },
  sort = { field: "id", order: "ASC" },
  enabled = true,
}: UseResourceManyRefParams): UseResourceManyRefResult => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [resource, "manyRef", id, pagination, sort],
    queryFn: async () => {
      const result = await dataProvider.getManyReference(resource, {
        id,
        target,
        pagination,
        sort,
        filter: {},
      });
      return result;
    },
    enabled: enabled && id != null,
  });

  return {
    data: data?.data ?? [],
    total: data?.total,
    isLoading,
    error: error as Error | null,
    refetch,
  };
};
