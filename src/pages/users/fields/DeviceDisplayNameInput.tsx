import { useState, useRef, useEffect } from "react";
import { Pencil, Check, X } from "lucide-react";

import { jsonClient } from "../../../providers/http";

interface DeviceDisplayNameInputProps {
  deviceId: string;
  userId: string;
  currentName?: string;
  onUpdate?: () => void;
}

/**
 * Inline-editable text field for a device display name.
 * Click the pencil to edit, Enter to save, Escape to cancel.
 */
export function DeviceDisplayNameInput({ deviceId, userId, currentName, onUpdate }: DeviceDisplayNameInputProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(currentName ?? "");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue(currentName ?? "");
  }, [currentName]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const baseUrl = localStorage.getItem("base_url") ?? "";
      await jsonClient(
        `${baseUrl}/_synapse/admin/v2/users/${encodeURIComponent(userId)}/devices/${encodeURIComponent(deviceId)}`,
        {
          method: "PUT",
          body: JSON.stringify({ display_name: value }),
        }
      );
      setEditing(false);
      onUpdate?.();
    } catch {
      // revert on error
      setValue(currentName ?? "");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setValue(currentName ?? "");
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      handleCancel();
    }
  };

  if (!editing) {
    return (
      <span className="inline-flex items-center gap-1">
        <span className="text-sm">{currentName || "\u2014"}</span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label="Edit device name"
        >
          <Pencil size={12} />
        </button>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={saving}
        className="w-40 rounded border border-border bg-background px-1.5 py-0.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
      />
      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="rounded p-0.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
        aria-label="Save"
      >
        <Check size={14} />
      </button>
      <button
        type="button"
        onClick={handleCancel}
        disabled={saving}
        className="rounded p-0.5 text-muted-foreground hover:bg-accent"
        aria-label="Cancel"
      >
        <X size={14} />
      </button>
    </span>
  );
}

export default DeviceDisplayNameInput;
