import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";
import { Card, CardContent } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Button } from "~/components/ui/button";

interface RateLimitsTabProps {
  record: Record<string, unknown>;
}

export function RateLimitsTab({ record }: RateLimitsTabProps) {
  const translate = useTranslate();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const queryClient = useQueryClient();
  const userId = record.id as string;

  const { data, isLoading } = useQuery({
    queryKey: ["rateLimits", userId],
    queryFn: () => dataProvider.getRateLimits(userId),
    enabled: !!userId,
  });

  const [messagesPerSecond, setMessagesPerSecond] = useState<string>("");
  const [burstCount, setBurstCount] = useState<string>("");

  useEffect(() => {
    if (data) {
      setMessagesPerSecond(data.messages_per_second != null ? String(data.messages_per_second) : "");
      setBurstCount(data.burst_count != null ? String(data.burst_count) : "");
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (values: { messages_per_second?: number; burst_count?: number }) =>
      dataProvider.setRateLimits(userId, values),
    onSuccess: () => {
      notify("ra.notification.updated", { type: "success" });
      void queryClient.invalidateQueries({ queryKey: ["rateLimits", userId] });
    },
    onError: () => {
      notify("ra.notification.http_error", { type: "error" });
    },
  });

  const resetMutation = useMutation({
    mutationFn: () => dataProvider.setRateLimits(userId, {}),
    onSuccess: () => {
      notify("ra.notification.updated", { type: "success" });
      setMessagesPerSecond("");
      setBurstCount("");
      void queryClient.invalidateQueries({ queryKey: ["rateLimits", userId] });
    },
    onError: () => {
      notify("ra.notification.http_error", { type: "error" });
    },
  });

  const handleSave = () => {
    const values: { messages_per_second?: number; burst_count?: number } = {};
    if (messagesPerSecond !== "") values.messages_per_second = Number(messagesPerSecond);
    if (burstCount !== "") values.burst_count = Number(burstCount);
    saveMutation.mutate(values);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  const isSaving = saveMutation.isPending || resetMutation.isPending;

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex flex-col gap-4 max-w-md">
          <div className="space-y-2">
            <Label htmlFor="messages_per_second">{translate("resources.users.fields.messages_per_second")}</Label>
            <Input
              id="messages_per_second"
              type="number"
              min={0}
              value={messagesPerSecond}
              onChange={e => setMessagesPerSecond(e.target.value)}
              placeholder="0"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="burst_count">{translate("resources.users.fields.burst_count")}</Label>
            <Input
              id="burst_count"
              type="number"
              min={0}
              value={burstCount}
              onChange={e => setBurstCount(e.target.value)}
              placeholder="0"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button onClick={handleSave} disabled={isSaving} size="sm">
              {saveMutation.isPending && <Loader2 size={14} className="animate-spin" />}
              {translate("ra.action.save")}
            </Button>
            <Button variant="outline" onClick={() => resetMutation.mutate()} disabled={isSaving} size="sm">
              {resetMutation.isPending && <Loader2 size={14} className="animate-spin" />}
              {translate("ra.action.reset")}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default RateLimitsTab;
