import { useState } from "react";
import { ShieldAlert, ShieldCheck, Loader2 } from "lucide-react";

import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate } from "../../i18n/provider";

interface QuarantineMediaButtonProps {
  mediaId: string;
  isQuarantined: boolean;
  onSuccess?: () => void;
}

export function QuarantineMediaButton({ mediaId, isQuarantined, onSuccess }: QuarantineMediaButtonProps) {
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  const handleClick = async () => {
    setLoading(true);
    try {
      if (isQuarantined) {
        await dataProvider.delete("quarantine_media", {
          id: mediaId,
          previousData: { id: mediaId },
        });
      } else {
        await dataProvider.create("quarantine_media", {
          data: { id: mediaId, media_id: mediaId },
        });
      }
      notify("resources.quarantine_media.action.send_success", { type: "success" });
      onSuccess?.();
    } catch {
      notify("resources.quarantine_media.action.send_failure", { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const label = isQuarantined
    ? translate("resources.quarantine_media.action.delete")
    : translate("resources.quarantine_media.action.create");

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
    >
      {loading ? (
        <Loader2 size={14} className="animate-spin" />
      ) : isQuarantined ? (
        <ShieldCheck size={14} />
      ) : (
        <ShieldAlert size={14} />
      )}
      {label}
    </button>
  );
}

export default QuarantineMediaButton;
