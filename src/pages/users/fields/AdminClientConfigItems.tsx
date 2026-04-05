import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { useDataProvider } from "../../../hooks/useDataProvider";
import type { AdminClientConfig } from "../../../providers/types";

/**
 * Inline toggle switches for admin client config options:
 *  - return_soft_failed_events
 *  - return_policy_server_spammy_events
 *
 * Designed to be rendered inside the Header user menu dropdown.
 */
export function AdminClientConfigItems() {
  const dataProvider = useDataProvider();
  const queryClient = useQueryClient();

  const { data: config } = useQuery({
    queryKey: ["adminClientConfig"],
    queryFn: () => dataProvider.getAdminClientConfig(),
  });

  const mutation = useMutation({
    mutationFn: (newConfig: AdminClientConfig) => dataProvider.setAdminClientConfig(newConfig),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminClientConfig"] });
    },
  });

  const currentConfig: AdminClientConfig = config ?? {
    return_soft_failed_events: false,
    return_policy_server_spammy_events: false,
  };

  const toggle = (key: keyof AdminClientConfig) => {
    mutation.mutate({ ...currentConfig, [key]: !currentConfig[key] });
  };

  return (
    <>
      <div className="border-t border-border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        Client Config
      </div>
      <label className="flex w-full cursor-pointer items-center justify-between px-3 py-1.5 text-sm hover:bg-accent">
        <span className="truncate pr-2">Soft-failed events</span>
        <input
          type="checkbox"
          checked={currentConfig.return_soft_failed_events}
          onChange={() => toggle("return_soft_failed_events")}
          disabled={mutation.isPending}
          className="rounded"
        />
      </label>
      <label className="flex w-full cursor-pointer items-center justify-between px-3 py-1.5 text-sm hover:bg-accent">
        <span className="truncate pr-2">Spammy events</span>
        <input
          type="checkbox"
          checked={currentConfig.return_policy_server_spammy_events}
          onChange={() => toggle("return_policy_server_spammy_events")}
          disabled={mutation.isPending}
          className="rounded"
        />
      </label>
    </>
  );
}

export default AdminClientConfigItems;
