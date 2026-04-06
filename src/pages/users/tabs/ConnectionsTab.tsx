import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import dataProvider from "../../../providers/data";
import { useTranslate } from "../../../i18n/provider";
import { useLocale } from "../../../i18n/provider";
import { DATE_FORMAT } from "../../../utils/date";
import { Card, CardContent } from "~/components/ui/card";
import { Pagination } from "~/components/shared/Pagination";
import type { Connection } from "../../../providers/types/users";

interface ConnectionsTabProps {
  record: Record<string, unknown>;
}

interface WhoisData {
  id: string;
  user_id: string;
  devices: Record<
    string,
    {
      sessions: {
        connections: Connection[];
      }[];
    }
  >;
}

const PER_PAGE = 10;

/** A single device+session card with client-side pagination */
function SessionCard({
  deviceId,
  connections,
}: {
  deviceId: string;
  connections: Connection[];
}) {
  const translate = useTranslate();
  const locale = useLocale();
  const [page, setPage] = useState(1);

  const total = connections.length;
  const from = (page - 1) * PER_PAGE;
  const visible = connections.slice(from, from + PER_PAGE);

  return (
    <Card className="gap-0 py-0 overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/60 bg-muted/50 px-4 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{deviceId}</span>
        {total > PER_PAGE && (
          <span className="text-[10px] text-muted-foreground tabular-nums">{total} connections</span>
        )}
      </div>
      <CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm min-w-[500px]">
          <thead>
            <tr className="border-b border-border/60 bg-muted/30">
              <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {translate("resources.connections.fields.ip")}
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {translate("resources.connections.fields.last_seen")}
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground hidden sm:table-cell">
                {translate("resources.connections.fields.user_agent")}
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((conn, connIdx) => (
              <tr
                key={connIdx}
                className="border-b border-border/40 last:border-0 hover:bg-muted/40 transition-colors"
              >
                <td className="px-4 py-3 text-foreground tabular-nums">{conn.ip || "\u2014"}</td>
                <td className="px-4 py-3 text-muted-foreground text-xs tabular-nums">
                  {conn.last_seen ? new Date(conn.last_seen).toLocaleString(locale, DATE_FORMAT) : "\u2014"}
                </td>
                <td
                  className="px-4 py-3 text-foreground max-w-[400px] truncate hidden sm:table-cell"
                  title={conn.user_agent}
                >
                  {conn.user_agent || "\u2014"}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  {translate("ra.navigation.no_results")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </CardContent>
      {total > PER_PAGE && (
        <div className="border-t border-border/60 px-2">
          <Pagination
            page={page}
            perPage={PER_PAGE}
            total={total}
            onPageChange={setPage}
          />
        </div>
      )}
    </Card>
  );
}

export function ConnectionsTab({ record }: ConnectionsTabProps) {
  const translate = useTranslate();

  const { data, isLoading, error } = useQuery({
    queryKey: ["connections", "one", record.id],
    queryFn: async () => {
      const result = await dataProvider.getOne("connections", { id: record.id as string });
      return result.data as unknown as WhoisData;
    },
    enabled: !!record.id,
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
        {(error as Error).message || "Failed to load connections."}
      </div>
    );
  }

  const devices = data?.devices;
  if (!devices || Object.keys(devices).length === 0) {
    return (
      <div className="rounded-lg border border-border py-12 text-center text-sm text-muted-foreground">
        {translate("ra.navigation.no_results")}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {Object.entries(devices).map(([deviceId, device]) =>
        device.sessions.map((session, sessionIdx) => (
          <SessionCard
            key={`${deviceId}-${sessionIdx}`}
            deviceId={deviceId}
            connections={session.connections}
          />
        ))
      )}
    </div>
  );
}

export default ConnectionsTab;
