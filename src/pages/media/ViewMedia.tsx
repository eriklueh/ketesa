import { useState, useEffect } from "react";
import { Loader2, ImageOff } from "lucide-react";

import { fetchAuthenticatedMedia } from "../../utils/fetchMedia";
import { cn } from "../../lib/utils";

interface ViewMediaProps {
  mxcUrl: string;
  className?: string;
}

export function ViewMedia({ mxcUrl, className }: ViewMediaProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let revoked = false;

    const loadMedia = async () => {
      setLoading(true);
      setError(false);
      try {
        const response = await fetchAuthenticatedMedia(mxcUrl, "thumbnail");
        if (!response.ok) {
          setError(true);
          setLoading(false);
          return;
        }
        const blob = await response.blob();
        if (revoked) return;
        const url = URL.createObjectURL(blob);
        setBlobUrl(url);
      } catch {
        if (!revoked) setError(true);
      } finally {
        if (!revoked) setLoading(false);
      }
    };

    void loadMedia();

    return () => {
      revoked = true;
      setBlobUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [mxcUrl]);

  if (loading) {
    return (
      <div
        className={cn("flex items-center justify-center rounded-md border border-border bg-muted", className)}
        style={{ minWidth: 64, minHeight: 64 }}
      >
        <Loader2 size={20} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !blobUrl) {
    return (
      <div
        className={cn("flex items-center justify-center rounded-md border border-border bg-muted", className)}
        style={{ minWidth: 64, minHeight: 64 }}
      >
        <ImageOff size={20} className="text-muted-foreground" />
      </div>
    );
  }

  return <img src={blobUrl} alt="" className={cn("rounded-md object-cover", className)} />;
}

export default ViewMedia;
