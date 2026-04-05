import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { useDataProvider } from "../../../hooks/useDataProvider";
import { useTranslate } from "../../../i18n/provider";
import { Card, CardHeader, CardTitle, CardContent } from "~/components/ui/card";

interface AccountDataTabProps {
  record: Record<string, unknown>;
}

export function AccountDataTab({ record }: AccountDataTabProps) {
  const translate = useTranslate();
  const dataProvider = useDataProvider();
  const userId = record.id as string;

  const { data, isLoading, error } = useQuery({
    queryKey: ["accountData", userId],
    queryFn: () => dataProvider.getAccountData(userId),
    enabled: !!userId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        {(error as Error).message || translate("ra.notification.http_error")}
      </div>
    );
  }

  const accountData = data?.account_data;
  const globalData = accountData?.global ?? {};
  const roomsData = accountData?.rooms ?? {};

  const hasGlobal = Object.keys(globalData).length > 0;
  const hasRooms = Object.keys(roomsData).length > 0;

  if (!hasGlobal && !hasRooms) {
    return (
      <div className="rounded-lg border border-border py-12 text-center text-sm text-muted-foreground">
        {translate("ra.navigation.no_results")}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Global</CardTitle>
        </CardHeader>
        <CardContent>
          {hasGlobal ? (
            <div className="rounded-lg border border-border bg-muted/30 p-3 sm:p-4 overflow-x-auto max-h-[60vh] overflow-y-auto">
              <pre className="text-xs text-foreground whitespace-pre-wrap break-all">
                {JSON.stringify(globalData, null, 2)}
              </pre>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{translate("ra.navigation.no_results")}</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Rooms</CardTitle>
        </CardHeader>
        <CardContent>
          {hasRooms ? (
            <div className="rounded-lg border border-border bg-muted/30 p-3 sm:p-4 overflow-x-auto max-h-[60vh] overflow-y-auto">
              <pre className="text-xs text-foreground whitespace-pre-wrap break-all">
                {JSON.stringify(roomsData, null, 2)}
              </pre>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{translate("ra.navigation.no_results")}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default AccountDataTab;
