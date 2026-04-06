import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Send, Megaphone } from "lucide-react";

import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";
import { cn } from "../../../lib/utils";

interface ServerNoticesProps {
  userId?: string;
  userIds?: string[];
  iconOnly?: boolean;
  menuItem?: boolean;
}

/**
 * Button + dialog for sending server notices to one or more users.
 * Provide either `userId` (single) or `userIds` (bulk).
 */
export function ServerNotices({ userId, userIds, iconOnly, menuItem }: ServerNoticesProps) {
  const dataProvider = useDataProvider();
  const notify = useNotify();
  const translate = useTranslate();
  const [isOpen, setIsOpen] = useState(false);
  const [body, setBody] = useState("");

  const ids = userIds ?? (userId ? [userId] : []);

  const mutation = useMutation({
    mutationFn: async (text: string) => {
      const results = await Promise.allSettled(
        ids.map(id => dataProvider.create("servernotices", { data: { id, body: text } }))
      );
      const failures = results.filter(r => r.status === "rejected");
      if (failures.length > 0) {
        throw new Error(`Failed for ${failures.length} of ${ids.length} user(s)`);
      }
    },
    onSuccess: () => {
      notify("resources.servernotices.action.send_success", { type: "success" });
      setBody("");
      setIsOpen(false);
    },
    onError: err => {
      notify(err instanceof Error ? err.message : "Failed to send server notice", {
        type: "error",
        raw: true,
      });
    },
  });

  const handleSend = () => {
    if (!body.trim() || ids.length === 0) return;
    mutation.mutate(body.trim());
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title={translate("resources.servernotices.action.send", { _: "Send notice" })}
        className={iconOnly
          ? "inline-flex items-center justify-center rounded-md size-7 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          : menuItem
          ? "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-foreground transition-colors hover:bg-accent cursor-default"
          : "inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-accent"
        }
      >
        <Megaphone size={14} />
        {!iconOnly && translate("resources.servernotices.action.send", { _: "Send notice" })}
      </button>

      {/* Dialog overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div
            className={cn(
              "mx-4 w-full max-w-lg rounded-lg border shadow-xl",
              "bg-card text-card-foreground",
              "border-border"
            )}
          >
            <div className="border-b border-border px-4 py-3">
              <h3 className="text-sm font-semibold">
                {translate("resources.servernotices.action.send", { _: "Send Server Notice" })}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {ids.length === 1 ? `To: ${ids[0]}` : `To ${ids.length} users`}
              </p>
            </div>

            <div className="px-4 py-3">
              <textarea
                value={body}
                onChange={e => setBody(e.target.value)}
                placeholder={translate("resources.servernotices.action.send_placeholder", {
                  _: "Type your notice here...",
                })}
                rows={5}
                disabled={mutation.isPending}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-border px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setBody("");
                }}
                disabled={mutation.isPending}
                className="rounded-md px-3 py-1.5 text-sm font-medium text-foreground hover:bg-accent"
              >
                {translate("ra.action.cancel", { _: "Cancel" })}
              </button>
              <button
                type="button"
                onClick={handleSend}
                disabled={mutation.isPending || !body.trim()}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mutation.isPending ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <Send size={14} />
                )}
                {translate("resources.servernotices.action.send", { _: "Send" })}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ServerNotices;
