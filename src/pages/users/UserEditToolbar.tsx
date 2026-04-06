import { EllipsisVertical } from "lucide-react";

import { useIsMAS } from "../../providers/data/mas";
import { isSystemUser } from "../../utils/mxid";
import { Button } from "../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuSeparator,
} from "../../components/ui/dropdown-menu";
import { ResetPasswordButton } from "./buttons/ResetPasswordButton";
import { LoginAsUserButton } from "./buttons/LoginAsUserButton";
import { DeleteUserButton } from "./buttons/DeleteUserButton";
import { AllowCrossSigningButton } from "./buttons/AllowCrossSigningButton";
import { RenewAccountValidityButton } from "./buttons/RenewAccountValidityButton";
import { ServerNotices } from "./fields/ServerNotices";

interface UserEditToolbarProps {
  record: Record<string, unknown>;
}

/**
 * Dropdown menu with all secondary user actions (login-as, reset password, etc.)
 * Always renders as a single "⋮" trigger to save horizontal space
 * and make actions discoverable via labels.
 */
export function UserEditToolbar({ record }: UserEditToolbarProps) {
  const masMode = useIsMAS();

  const ownUserId = localStorage.getItem("user_id");
  const isOwnUser = record.id === ownUserId;
  const isSystem = isSystemUser(record.id as string);
  const isProtected = isOwnUser || isSystem;
  const isDeactivated = !!record.deactivated;

  const hasActions = (!isDeactivated && !masMode) || !isDeactivated || (!isProtected && Boolean(record.id));

  if (!hasActions) return null;

  const canDelete = !isProtected && Boolean(record.id);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-7">
          <EllipsisVertical size={14} />
          <span className="sr-only">Actions</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[220px] p-1 flex flex-col gap-0.5">
        {!isDeactivated && !masMode && <LoginAsUserButton userId={record.id as string} menuItem />}
        {!isDeactivated && !masMode && <ResetPasswordButton userId={record.id as string} menuItem />}
        {!isDeactivated && !masMode && <AllowCrossSigningButton userId={record.id as string} menuItem />}
        {!isDeactivated && !masMode && <RenewAccountValidityButton userId={record.id as string} menuItem />}
        {!isDeactivated && <ServerNotices userId={record.id as string} menuItem />}
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DeleteUserButton
              selectedIds={[record.id as string]}
              confirmTitle="resources.users.helper.erase"
              confirmContent="resources.users.helper.erase_text"
              masIdMap={record.mas_id ? { [String(record.id)]: String(record.mas_id) } : undefined}
            />
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default UserEditToolbar;
