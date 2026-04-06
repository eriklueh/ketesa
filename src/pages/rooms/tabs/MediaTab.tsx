import { useState } from "react";
import { Trash2, Loader2, AlertTriangle } from "lucide-react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useDeleteResource } from "../../../hooks/useResourceMutation";
import { useTranslate } from "../../../i18n/provider";
import { useNotify } from "../../../hooks/useNotify";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";
import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { Button } from "../../../components/ui/button";

interface MediaRecord {
  id: string;
  media_id: string;
}

interface MediaTabProps {
  roomId: string;
}

function DeleteMediaButton({ record }: { record: MediaRecord }) {
  const translate = useTranslate();
  const notify = useNotify();
  const deleteMutation = useDeleteResource("room_media");
  const [isPending, setIsPending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleConfirm = async () => {
    setIsPending(true);
    try {
      await deleteMutation.mutateAsync({ id: record.id });
      notify("ra.notification.deleted", { type: "success" });
    } catch {
      notify("ra.notification.http_error", { type: "error" });
    } finally {
      setIsPending(false);
      setShowConfirm(false);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={e => {
          e.stopPropagation();
          setShowConfirm(true);
        }}
        disabled={isPending}
        className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
      >
        {isPending ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
      </Button>
      <ConfirmDialog
        open={showConfirm}
        title={translate("ra.message.are_you_sure")}
        content={translate("ra.message.delete_content")}
        onConfirm={handleConfirm}
        onClose={() => setShowConfirm(false)}
        confirmVariant="destructive"
        isPending={isPending}
      />
    </>
  );
}

export function MediaTab({ roomId }: MediaTabProps) {
  const translate = useTranslate();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const { data, total, isLoading } = useResourceManyRef({
    resource: "room_media",
    target: "room_id",
    id: roomId,
    pagination: { page, perPage },
  });

  const columns: Column<MediaRecord>[] = [
    {
      key: "media_id",
      header: translate("resources.room_media.fields.media_id", { _: "Media ID" }),
      render: (value: string) => <span className="break-all font-mono text-xs">{value}</span>,
    },
    {
      key: "_actions",
      header: "",
      render: (_value: unknown, record: MediaRecord) => <DeleteMediaButton record={record} />,
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2 rounded-md border border-yellow-500/30 bg-yellow-500/5 px-4 py-3 text-sm text-yellow-600 dark:text-yellow-400">
        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
        <span>{translate("resources.room_media.helper.info")}</span>
      </div>
      <DataTable<MediaRecord> data={data as MediaRecord[]} columns={columns} isLoading={isLoading} rowKey="id" />
      {(data.length > 0 || (total !== undefined && total > 0)) && (
        <Pagination
          page={page}
          perPage={perPage}
          total={total}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          rowsPerPageOptions={[10, 25, 50]}
        />
      )}
    </div>
  );
}

export default MediaTab;
