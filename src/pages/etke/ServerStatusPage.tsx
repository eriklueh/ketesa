import { useQuery } from "@tanstack/react-query";
import { CheckCircle, XCircle, Wrench } from "lucide-react";

import { useAppContext } from "../../Context";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import type { ServerStatusComponent } from "../../providers/types";
import CurrentlyRunningCommand from "./CurrentlyRunningCommand";

const StatusChip = ({
  isOkay,
  size = "md",
  errorLabel = "Error",
  command,
}: {
  isOkay: boolean;
  size?: "sm" | "md";
  errorLabel?: string;
  command?: string;
}) => {
  let label = "OK";
  let colorClass = "border-green-500 text-green-600 bg-green-50 dark:bg-green-950/30";
  let icon = <CheckCircle className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />;

  if (!isOkay) {
    label = errorLabel;
    colorClass = "border-red-500 text-red-600 bg-red-50 dark:bg-red-950/30";
    icon = <XCircle className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />;
  }

  if (command) {
    label = command;
    colorClass = "border-yellow-500 text-yellow-600 bg-yellow-50 dark:bg-yellow-950/30";
    icon = <Wrench className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />;
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium ${
        size === "sm" ? "text-xs" : "text-sm"
      } ${colorClass}`}
    >
      {icon}
      {label}
    </span>
  );
};

export function ServerStatusPage() {
  const { etkeccAdmin } = useAppContext();
  const dataProvider = useDataProvider();
  const translate = useTranslate();
  const locale = useLocale();
  useDocTitle(translate("etkecc.status.name"));

  const { data: serverStatus } = useQuery({
    queryKey: ["serverStatus", etkeccAdmin, locale],
    queryFn: () => dataProvider.getServerStatus(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
    refetchInterval: 5 * 60 * 1000,
  });

  const { data: serverProcess } = useQuery({
    queryKey: ["serverProcess", etkeccAdmin, locale],
    queryFn: () => dataProvider.getServerRunningProcess(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
    refetchInterval: 5000,
  });

  const errorLabel = translate("etkecc.status.error");
  const command = serverProcess?.command ?? "";
  const successCheck = serverStatus?.success ?? false;
  const isMaintenance = serverStatus?.maintenance ?? false;
  const isOkay = serverStatus?.ok ?? false;
  const host = serverStatus?.host ?? "";
  const results = serverStatus?.results ?? [];

  const groupedResults: Record<string, ServerStatusComponent[]> = {};
  for (const result of results) {
    if (!groupedResults[result.category]) {
      groupedResults[result.category] = [];
    }
    groupedResults[result.category].push(result);
  }

  if (isMaintenance) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-border bg-card p-6 mt-4">
          <p className="text-primary">
            {translate("etkecc.maintenance.title")}
            <br />
            {translate("etkecc.maintenance.note")}
          </p>
        </div>
      </div>
    );
  }

  if (!successCheck) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-border bg-card p-6 mt-4">
          <p className="text-muted-foreground">{translate("etkecc.status.loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-bold text-foreground">{translate("etkecc.status.status")}:</h2>
          <StatusChip isOkay={isOkay} command={command} errorLabel={errorLabel} />
        </div>
        <span className="text-lg font-medium text-primary break-all">{host}</span>
      </div>

      <CurrentlyRunningCommand />

      <div className="text-sm text-muted-foreground">
        <p>
          {translate("etkecc.status.intro1")}{" "}
          <a
            href="https://etke.cc/services/monitoring/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            etke.cc/services/monitoring
          </a>
          .
        </p>
        <p>
          {translate("etkecc.status.intro2")}{" "}
          <a
            href="https://etke.cc/services/monitoring/#what-to-do-if-the-monitoring-report-shows-issues"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            etke.cc/services/monitoring/#what-to-do-if-the-monitoring-report-shows-issues
          </a>
          .
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Object.keys(groupedResults).map(category => {
          let categoryName = translate(`etkecc.status.category.${category}`);
          if (categoryName.startsWith("etkecc.status.category.")) {
            categoryName = category;
          }
          return (
            <div key={`category_${category}`} className="flex flex-col gap-2">
              <h3 className="text-lg font-semibold text-foreground">{categoryName}</h3>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="flex flex-col divide-y divide-border">
                  {groupedResults[category].map((result, idx) => (
                    <div key={`${category}_${idx}`} className="flex flex-col gap-1.5 py-2 first:pt-0 last:pb-0">
                      <div className="flex items-center gap-2">
                        <StatusChip isOkay={result.ok} size="sm" errorLabel={errorLabel} />
                        {result.label.url ? (
                          <a
                            href={result.label.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline"
                          >
                            <span dangerouslySetInnerHTML={{ __html: result.label.text }} />
                          </a>
                        ) : (
                          <span dangerouslySetInnerHTML={{ __html: result.label.text }} />
                        )}
                      </div>
                      {result.reason && (
                        <p
                          className="text-sm text-muted-foreground"
                          dangerouslySetInnerHTML={{ __html: result.reason }}
                        />
                      )}
                      {!result.ok && result.help && (
                        <a
                          href={result.help}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary underline"
                        >
                          {translate("etkecc.status.help")}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ServerStatusPage;
