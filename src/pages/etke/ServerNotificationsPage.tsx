import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";

import { useAppContext } from "../../Context";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { getTimeSince } from "../../utils/date";

export function ServerNotificationsPage() {
  const { etkeccAdmin } = useAppContext();
  const dataProvider = useDataProvider();
  const queryClient = useQueryClient();
  const translate = useTranslate();
  const locale = useLocale();
  useDocTitle(translate("etkecc.notifications.title"));

  const { data: notificationsData } = useQuery({
    queryKey: ["serverNotifications", etkeccAdmin, locale],
    queryFn: () => dataProvider.getServerNotifications(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
    refetchInterval: 5 * 60 * 1000,
  });

  const clearAllMutation = useMutation({
    mutationFn: () => dataProvider.deleteServerNotifications(etkeccAdmin!, locale),
    onSuccess: () => {
      queryClient.setQueryData(["serverNotifications", etkeccAdmin, locale], { notifications: [], success: true });
    },
  });

  const notifications = [...(notificationsData?.notifications ?? [])];
  notifications.reverse();

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">{translate("etkecc.notifications.title")}</h2>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => clearAllMutation.mutate()}
          disabled={clearAllMutation.isPending}
        >
          <Trash2 className="h-4 w-4" />
          {translate("etkecc.notifications.clear_all")}
        </button>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-muted-foreground">{translate("etkecc.notifications.no_notifications")}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {notifications.map((notification, index) => {
            const { timeI18Nkey, timeI18Nparams } = getTimeSince(notification.sent_at);
            const tooltipTitle = new Date(notification.sent_at.replace(" ", "T") + "Z").toLocaleString(locale);
            return (
              <div
                key={notification.event_id ? notification.event_id : index}
                className="rounded-lg border border-border bg-card p-4"
              >
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-semibold text-muted-foreground" title={tooltipTitle}>
                    {translate(timeI18Nkey, timeI18Nparams) + " " + translate("etkecc.notifications.ago")}
                  </p>
                  <div className="text-sm text-foreground" dangerouslySetInnerHTML={{ __html: notification.output }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ServerNotificationsPage;
