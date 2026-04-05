import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";
import { Card, CardContent } from "~/components/ui/card";

interface FeaturesTabProps {
  record: Record<string, unknown>;
}

export function FeaturesTab({ record }: FeaturesTabProps) {
  const translate = useTranslate();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const queryClient = useQueryClient();
  const userId = record.id as string;

  const { data: features, isLoading } = useQuery({
    queryKey: ["features", userId],
    queryFn: () => dataProvider.getFeatures(userId),
    enabled: !!userId,
  });

  const [localFeatures, setLocalFeatures] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (features) {
      setLocalFeatures(features as unknown as Record<string, boolean>);
    }
  }, [features]);

  const updateMutation = useMutation({
    mutationFn: (updated: Record<string, boolean>) => dataProvider.updateFeatures(userId, updated as never),
    onSuccess: () => {
      notify("ra.notification.updated", { type: "success" });
      void queryClient.invalidateQueries({ queryKey: ["features", userId] });
    },
    onError: () => {
      notify("ra.notification.http_error", { type: "error" });
    },
  });

  const handleToggle = (featureName: string, enabled: boolean) => {
    const updated = { ...localFeatures, [featureName]: enabled };
    setLocalFeatures(updated);
    updateMutation.mutate(updated);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  const featureEntries = Object.entries(localFeatures);

  if (featureEntries.length === 0) {
    return (
      <div className="rounded-lg border border-border py-12 text-center text-sm text-muted-foreground">
        {translate("ra.navigation.no_results")}
      </div>
    );
  }

  return (
    <Card className="gap-0 py-0 overflow-hidden">
      <CardContent className="p-0 divide-y divide-border/40">
        {featureEntries.map(([name, enabled]) => (
          <div
            key={name}
            className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/40 transition-colors"
          >
            <span className="text-sm font-medium text-foreground min-w-0 truncate">{name}</span>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => handleToggle(name, !enabled)}
              disabled={updateMutation.isPending}
              className={
                "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 " +
                (enabled ? "bg-primary" : "bg-muted")
              }
            >
              <span
                className={
                  "pointer-events-none block h-4 w-4 rounded-full bg-white shadow-lg ring-0 transition-transform " +
                  (enabled ? "translate-x-4" : "translate-x-0")
                }
              />
            </button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default FeaturesTab;
