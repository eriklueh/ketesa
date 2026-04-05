import { useState, useRef } from "react";
import { Camera, Trash2 } from "lucide-react";

interface EditableAvatarFieldProps {
  currentAvatarUrl?: string;
  onChange: (file: File | null) => void;
  onErase?: () => void;
  size?: number;
}

/**
 * Editable avatar field: shows the current avatar (or a placeholder),
 * with an overlay to change via file input or remove.
 */
export function EditableAvatarField({ currentAvatarUrl, onChange, onErase, size = 96 }: EditableAvatarFieldProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayUrl = previewUrl ?? currentAvatarUrl;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      onChange(file);
    }
    // Reset input so the same file can be selected again
    e.target.value = "";
  };

  const handleRemove = () => {
    setPreviewUrl(null);
    onChange(null);
    onErase?.();
  };

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Avatar with overlay */}
      <div
        className="group relative cursor-pointer overflow-hidden rounded-full"
        style={{ width: size, height: size }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={e => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        aria-label="Change avatar"
      >
        {displayUrl ? (
          <img src={displayUrl} alt="" className="h-full w-full rounded-full object-cover" />
        ) : (
          <span
            className="flex h-full w-full items-center justify-center rounded-full bg-muted text-muted-foreground"
            style={{ fontSize: size * 0.35 }}
          >
            <Camera size={size * 0.35} />
          </span>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
          <Camera className="text-white" size={size * 0.25} />
        </div>
      </div>

      {/* Hidden file input */}
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />

      {/* Remove button */}
      {(displayUrl || currentAvatarUrl) && onErase && (
        <button
          type="button"
          onClick={handleRemove}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-destructive hover:bg-accent"
        >
          <Trash2 size={12} />
          Remove avatar
        </button>
      )}
    </div>
  );
}

export default EditableAvatarField;
