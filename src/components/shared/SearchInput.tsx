import { Search, X } from "lucide-react";
import { cn } from "../../lib/utils";
import { Input } from "~/components/ui/input";

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

/**
 * Search input with leading search icon and a clear button.
 * Replaces react-admin's SearchInput.
 */
export function SearchInput({ value, onChange, placeholder = "Search\u2026", className }: SearchInputProps) {
  return (
    <div className={cn("relative", className)}>
      {/* Search icon */}
      <Search
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
      />

      {/* Input */}
      <Input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn("pl-9", value ? "pr-9" : "pr-3")}
      />

      {/* Clear button */}
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 hover:bg-accent"
          aria-label="Clear search"
        >
          <X size={14} className="text-muted-foreground" />
        </button>
      )}
    </div>
  );
}

export default SearchInput;
