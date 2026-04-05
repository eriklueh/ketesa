import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, ChevronLeft, ChevronRight, Search } from "lucide-react";

import { useDataProvider } from "../../../hooks/useDataProvider";
import { useTranslate, useLocale } from "../../../i18n/provider";
import { useNotify } from "../../../hooks/useNotify";
import { DATE_FORMAT, dateFormatter } from "../../../utils/date";
import type { RaRecord } from "../../../providers/types/ra-compat";

interface MessagesTabProps {
  record: RaRecord;
}

interface MessageEvent {
  event_id: string;
  type: string;
  sender: string;
  origin_server_ts: number;
  content: Record<string, unknown>;
}

export function MessagesTab({ record }: MessagesTabProps) {
  const roomId = record.room_id as string;
  const translate = useTranslate();
  const locale = useLocale();
  const notify = useNotify();
  const dataProvider = useDataProvider();

  const [jumpDate, setJumpDate] = useState(dateFormatter(new Date()));
  const [fromToken, setFromToken] = useState<string | null>(null);
  const [tokenStack, setTokenStack] = useState<string[]>([]);
  const [initialJumped, setInitialJumped] = useState(false);

  const handleJump = useCallback(async () => {
    if (!jumpDate) return;
    const ts = new Date(jumpDate).getTime();
    try {
      const result = await dataProvider.getEventByTimestamp(roomId, ts, "f");
      if (!result.success || !result.event_id) {
        notify("resources.rooms.action.event_context.not_found", { type: "warning" });
        return;
      }
      // Use the event context to get a pagination token, then fetch messages
      const contextResult = await dataProvider.getEventContext(roomId, result.event_id, 0);
      if (!contextResult.success || !contextResult.data) {
        notify("resources.rooms.action.messages.failure", { type: "error" });
        return;
      }
      setTokenStack([]);
      setFromToken(contextResult.data.start);
      setInitialJumped(true);
    } catch {
      notify("resources.rooms.action.messages.failure", { type: "error" });
    }
  }, [jumpDate, roomId, dataProvider, notify]);

  const {
    data: messagesData,
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: ["room_messages", roomId, fromToken],
    queryFn: async () => {
      if (!fromToken) return null;
      const result = await dataProvider.getRoomMessages(roomId, {
        from: fromToken,
        limit: 20,
        dir: "b",
      });
      if (!result.success || !result.data) {
        throw new Error("Failed to load messages");
      }
      return result.data;
    },
    enabled: !!fromToken,
  });

  const handlePrev = () => {
    if (tokenStack.length === 0) return;
    const newStack = [...tokenStack];
    const prevToken = newStack.pop()!;
    setTokenStack(newStack);
    setFromToken(prevToken);
  };

  const handleNext = () => {
    if (!messagesData?.end || !fromToken) return;
    setTokenStack(prev => [...prev, fromToken]);
    setFromToken(messagesData.end);
  };

  const messages = (messagesData?.chunk ?? []) as MessageEvent[];
  const hasNext = !!messagesData?.end && messages.length > 0;
  const hasPrev = tokenStack.length > 0;

  const getMessageBody = (event: MessageEvent) => {
    if (event.type === "m.room.message") {
      const body = event.content?.body;
      if (typeof body === "string") return body;
      return `[${(event.content?.msgtype as string) || event.type}]`;
    }
    return `[${event.type}]`;
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Jump to date */}
      <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-end">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">
            {translate("resources.rooms.action.event_context.jump_to_date")}
          </label>
          <input
            type="datetime-local"
            value={jumpDate}
            onChange={e => setJumpDate(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <button
          type="button"
          onClick={handleJump}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Search size={14} />
          {translate("resources.rooms.action.event_context.jump_to_date")}
        </button>
      </div>

      {/* Loading state */}
      {(isLoading || isFetching) && fromToken && (
        <div className="flex items-center justify-center py-8">
          <Loader2 size={24} className="animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Empty state before jump */}
      {!initialJumped && !fromToken && (
        <div className="rounded-md border border-border p-6 text-center text-sm text-muted-foreground">
          {translate("resources.rooms.action.event_context.jump_to_date")}
        </div>
      )}

      {/* Messages timeline */}
      {!isLoading && messages.length === 0 && initialJumped && (
        <div className="rounded-md border border-border p-6 text-center text-sm text-muted-foreground">
          {translate("resources.rooms.action.messages.no_messages")}
        </div>
      )}

      {messages.length > 0 && (
        <div className="flex flex-col gap-0.5">
          {messages.map(event => (
            <div
              key={event.event_id}
              className="rounded-md border border-border px-4 py-3 text-sm hover:bg-accent/50 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mb-1">
                <span className="font-medium text-foreground break-all">{event.sender}</span>
                <span className="text-xs text-muted-foreground">
                  {new Date(event.origin_server_ts).toLocaleString(locale, DATE_FORMAT)}
                </span>
                {event.type !== "m.room.message" && (
                  <span className="inline-flex items-center rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {event.type}
                  </span>
                )}
              </div>
              <p className="text-foreground whitespace-pre-wrap break-words">{getMessageBody(event)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {initialJumped && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrev}
            disabled={!hasPrev || isFetching}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={14} />
            {translate("resources.rooms.action.messages.load_newer")}
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={!hasNext || isFetching}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {translate("resources.rooms.action.messages.load_older")}
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

export default MessagesTab;
