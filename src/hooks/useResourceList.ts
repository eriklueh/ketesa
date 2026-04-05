import { useQuery } from "@tanstack/react-query";
import dataProvider from "../providers/data";
import type { RaRecord } from "../providers/types/ra-compat";

interface UseResourceListParams {
  resource: string;
  pagination: { page: number; perPage: number };
  sort: { field: string; order: "ASC" | "DESC" };
  filter: Record<string, unknown>;
  enabled?: boolean;
}

interface UseResourceListResult {
  data: RaRecord[];
  total: number | undefined;
  pageInfo?: { hasPreviousPage: boolean; hasNextPage: boolean };
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export const useResourceList = ({
  resource,
  pagination,
  sort,
  filter,
  enabled = true,
}: UseResourceListParams): UseResourceListResult => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [resource, { pagination, sort, filter }],
    queryFn: async () => {
      const result = await dataProvider.getList(resource, {
        pagination,
        sort,
        filter,
      });
      return result;
    },
    enabled,
  });

  return {
    data: data?.data ?? [],
    total: data?.total,
    pageInfo: data?.pageInfo,
    isLoading,
    error: error as Error | null,
    refetch,
  };
};
