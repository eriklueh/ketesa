import { useState, useEffect, useCallback, useRef } from "react";
import { fetchAuthenticatedMedia } from "../../../utils/fetchMedia";
import { isMXID, isSystemUser } from "../../../utils/mxid";
import { useTranslate } from "../../../i18n/provider";

interface AvatarFieldProps {
  record?: Record<string, unknown>;
  source: string;
  size?: number;
  className?: string;
}

export function AvatarField({ record, source, size = 40, className }: AvatarFieldProps) {
  const translate = useTranslate();
  const mxcURL = record?.[source] as string | undefined;

  const [src, setSrc] = useState<string>("");
  const srcRef = useRef<string>("");

  const fetchAvatar = useCallback(async (mxcURL: string) => {
    try {
      const response = await fetchAuthenticatedMedia(mxcURL, "thumbnail");
      const blob = await response.blob();
      const blobURL = URL.createObjectURL(blob);
      srcRef.current = blobURL;
      setSrc(blobURL);
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    if (mxcURL) {
      fetchAvatar(mxcURL);
    } else {
      if (srcRef.current) {
        URL.revokeObjectURL(srcRef.current);
        srcRef.current = "";
      }
      setSrc("");
    }

    return () => {
      if (srcRef.current) {
        URL.revokeObjectURL(srcRef.current);
      }
    };
  }, [mxcURL, fetchAvatar]);

  // Compute letter fallback
  let letter = "";
  if (record?.id) letter = String(record.id)[0].toUpperCase();
  if (record?.name) letter = String(record.name)[0].toUpperCase();
  if (record?.displayname) letter = String(record.displayname)[0].toUpperCase();

  // Compute badge
  let badge = "";
  let tooltip = "";
  const id = record?.id as string | undefined;
  if (id && isMXID(id)) {
    switch (record?.user_type) {
      case "bot":
        badge = "B";
        tooltip = translate("resources.users.badge.bot");
        break;
      case "support":
        badge = "S";
        tooltip = translate("resources.users.badge.support");
        break;
      default:
        badge = "";
        tooltip = translate("resources.users.badge.regular");
        break;
    }

    if (!id.endsWith(localStorage.getItem("home_server") || "")) {
      badge = "F";
      tooltip = translate("resources.users.badge.federated");
    }
    if (record?.admin) {
      badge = "A";
      tooltip = translate("resources.users.badge.admin");
    }
    if (isSystemUser(record?.name as string)) {
      badge = "M";
      tooltip = `${translate("resources.users.badge.system_managed")} (${tooltip})`;
    }
    if (localStorage.getItem("user_id") === id) {
      badge = "Y";
      tooltip = `${translate("resources.users.badge.you")} (${tooltip})`;
    }
  }

  return (
    <span className={`relative inline-flex shrink-0 ${className || ""}`} title={tooltip}>
      {src ? (
        <img src={src} alt="" className="rounded-full object-cover" style={{ width: size, height: size }} />
      ) : (
        <span
          className="inline-flex items-center justify-center rounded-full bg-muted text-muted-foreground font-medium"
          style={{ width: size, height: size, fontSize: size * 0.4 }}
        >
          {letter}
        </span>
      )}
      {badge && (
        <span
          className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full bg-primary text-primary-foreground font-bold"
          style={{ width: size * 0.4, height: size * 0.4, fontSize: size * 0.2 }}
        >
          {badge}
        </span>
      )}
    </span>
  );
}

export default AvatarField;
