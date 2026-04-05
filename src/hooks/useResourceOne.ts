import { useQuery } from "@tanstack/react-query";
import dataProvider from "../providers/data";
import type { RaRecord } from "../providers/types/ra-compat";

interface UseResourceOneParams {
  resource: string;
  id: string | number;
  enabled?: boolean;
}

interface UseResourceOneResult {
  data: RaRecord | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export const useResourceOne = ({ resource, id, enabled = true }: UseResourceOneParams): UseResourceOneResult => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [resource, "one", id],
    queryFn: async () => {
      const result = await dataProvider.getOne(resource, { id });
      return result;
    },
    enabled: enabled && id != null,
  });

  return {
    data: data?.data,
    isLoading,
    error: error as Error | null,
    refetch,
  };
};
