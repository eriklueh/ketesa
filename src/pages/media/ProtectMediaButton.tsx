import { useState } from "react";
import { Shield, ShieldOff, Loader2 } from "lucide-react";

import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate } from "../../i18n/provider";

interface ProtectMediaButtonProps {
  mediaId: string;
  isProtected: boolean;
  onSuccess?: () => void;
}

export function ProtectMediaButton({ mediaId, isProtected, onSuccess }: ProtectMediaButtonProps) {
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  const handleClick = async () => {
    setLoading(true);
    try {
      if (isProtected) {
        await dataProvider.delete("protect_media", {
          id: mediaId,
          previousData: { id: mediaId },
        });
      } else {
        await dataProvider.create("protect_media", {
          data: { id: mediaId, media_id: mediaId },
        });
      }
      notify("resources.protect_media.action.send_success", { type: "success" });
      onSuccess?.();
    } catch {
      notify("resources.protect_media.action.send_failure", { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const label = isProtected
    ? translate("resources.protect_media.action.delete")
    : translate("resources.protect_media.action.create");

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
    >
      {loading ? (
        <Loader2 size={14} className="animate-spin" />
      ) : isProtected ? (
        <ShieldOff size={14} />
      ) : (
        <Shield size={14} />
      )}
      {label}
    </button>
  );
}

export default ProtectMediaButton;
