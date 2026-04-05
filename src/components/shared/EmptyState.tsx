import { Inbox } from "lucide-react";
import { cn } from "../../lib/utils";
import { Card, CardContent } from "~/components/ui/card";

export interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

/**
 * Centered empty-state card with icon, title, description, and optional action.
 * Replaces the existing MUI-based EmptyState.
 */
export function EmptyState({ title = "No data found", description, icon, action }: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center px-6 py-16">
        {/* Icon */}
        <div
          className={cn(
            "mb-4 flex h-16 w-16 items-center justify-center rounded-full",
            "bg-muted text-muted-foreground"
          )}
        >
          {icon ?? <Inbox size={32} />}
        </div>

        {/* Title */}
        <h3 className="mb-1 text-lg font-semibold text-foreground">{title}</h3>

        {/* Description */}
        {description && <p className="mb-6 max-w-sm text-center text-sm text-muted-foreground">{description}</p>}

        {/* Action */}
        {action && <div className="mt-2">{action}</div>}
      </CardContent>
    </Card>
  );
}

export default EmptyState;
