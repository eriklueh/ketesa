import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Eye, Trash2, Loader2, AlertCircle } from "lucide-react";

import { useScheduledCommands } from "../../../hooks/useScheduledCommands";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useAppContext } from "../../../Context";
import { useTranslate, useLocale } from "../../../i18n/provider";
import { useNotify } from "../../../hooks/useNotify";
import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { DATE_FORMAT } from "../../../utils/date";
import type { ScheduledCommand } from "../../../providers/types";

export function ScheduledCommandsList() {
  const translate = useTranslate();
  const locale = useLocale();
  const navigate = useNavigate();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const { etkeccAdmin } = useAppContext();
  const queryClient = useQueryClient();

  const { data: commands, isLoading, error } = useScheduledCommands();

  const [deleteTarget, setDeleteTarget] = useState<ScheduledCommand | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => dataProvider.deleteScheduledCommand(etkeccAdmin!, locale, id),
    onSuccess: () => {
      notify("etkecc.actions.scheduled.action.delete_success", { type: "success" });
      void queryClient.invalidateQueries({ queryKey: ["scheduledCommands"] });
      setDeleteTarget(null);
    },
    onError: (err: Error) => {
      notify(translate("etkecc.actions.errors.delete_failed", { error: err.message }), { type: "error", raw: true });
      setDeleteTarget(null);
    },
  });

  const handleDelete = useCallback(() => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id);
  }, [deleteTarget, deleteMutation]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" />
        {(error as Error).message || translate("etkecc.actions.errors.unknown")}
      </div>
    );
  }

  const items = commands ?? [];

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={() => void navigate({ to: "/server-actions/scheduled/create" })}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Plus size={16} />
            {translate("etkecc.actions.buttons.create")}
          </button>
        </div>

        {items.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">{translate("etkecc.actions.scheduled_description")}</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-hidden rounded-lg border border-border sm:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted">
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.actions.form.id")}
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.actions.table.command")}
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.actions.table.run_at")}
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.actions.table.is_recurring")}
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.actions.table.arguments")}
                    </th>
                    <th className="px-4 py-2 text-right font-medium text-muted-foreground" />
                  </tr>
                </thead>
                <tbody>
                  {items.map(cmd => (
                    <tr key={cmd.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-2 font-mono text-xs text-foreground">{cmd.id}</td>
                      <td className="px-4 py-2 font-medium text-foreground">{cmd.command}</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        {cmd.scheduled_at
                          ? new Date(
                              cmd.scheduled_at.includes("Z") ? cmd.scheduled_at : cmd.scheduled_at + "Z"
                            ).toLocaleString(locale, DATE_FORMAT)
                          : "\u2014"}
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">{cmd.is_recurring ? "Yes" : "No"}</td>
                      <td className="px-4 py-2 font-mono text-xs text-muted-foreground">{cmd.args || "\u2014"}</td>
                      <td className="px-4 py-2">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              void navigate({
                                to: "/server-actions/scheduled/$id/show",
                                params: { id: cmd.id },
                              })
                            }
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="Show"
                          >
                            <Eye size={16} />
                          </button>
                          {!cmd.is_recurring && (
                            <button
                              type="button"
                              onClick={() =>
                                void navigate({
                                  to: "/server-actions/scheduled/$id",
                                  params: { id: cmd.id },
                                })
                              }
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                              title="Edit"
                            >
                              <Pencil size={16} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cmd)}
                            className="rounded-md p-1.5 text-destructive hover:bg-destructive/10"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="flex flex-col gap-2 sm:hidden">
              {items.map(cmd => (
                <div key={cmd.id} className="rounded-lg border border-border bg-card p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-medium text-foreground">{cmd.command}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          void navigate({
                            to: "/server-actions/scheduled/$id/show",
                            params: { id: cmd.id },
                          })
                        }
                        className="rounded-md p-1 text-muted-foreground hover:bg-accent"
                      >
                        <Eye size={14} />
                      </button>
                      {!cmd.is_recurring && (
                        <button
                          type="button"
                          onClick={() =>
                            void navigate({
                              to: "/server-actions/scheduled/$id",
                              params: { id: cmd.id },
                            })
                          }
                          className="rounded-md p-1 text-muted-foreground hover:bg-accent"
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cmd)}
                        className="rounded-md p-1 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {cmd.scheduled_at
                      ? new Date(
                          cmd.scheduled_at.includes("Z") ? cmd.scheduled_at : cmd.scheduled_at + "Z"
                        ).toLocaleString(locale, DATE_FORMAT)
                      : "\u2014"}
                  </p>
                  {cmd.args && <p className="mt-1 font-mono text-xs text-muted-foreground">{cmd.args}</p>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title={translate("etkecc.actions.delete_scheduled_title")}
        content={translate("etkecc.actions.delete_confirm", { command: deleteTarget?.command ?? "" })}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
        confirmLabel={translate("etkecc.actions.buttons.delete")}
        cancelLabel={translate("ra.action.cancel")}
        confirmVariant="destructive"
        isPending={deleteMutation.isPending}
      />
    </>
  );
}

export default ScheduledCommandsList;
