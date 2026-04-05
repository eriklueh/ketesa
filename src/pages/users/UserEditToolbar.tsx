import { useIsMAS } from "../../providers/data/mas";
import { isSystemUser } from "../../utils/mxid";
import { ResetPasswordButton } from "./buttons/ResetPasswordButton";
import { LoginAsUserButton } from "./buttons/LoginAsUserButton";
import { DeleteUserButton } from "./buttons/DeleteUserButton";

interface UserEditToolbarProps {
  record: Record<string, unknown>;
}

export function UserEditToolbar({ record }: UserEditToolbarProps) {
  const masMode = useIsMAS();

  const ownUserId = localStorage.getItem("user_id");
  const isOwnUser = record.id === ownUserId;
  const isSystem = isSystemUser(record.id as string);
  const isProtected = isOwnUser || isSystem;
  const isDeactivated = !!record.deactivated;

  const hasActions = (!isDeactivated && !masMode) || (!isProtected && Boolean(record.id));

  if (!hasActions) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!isDeactivated && !masMode && <LoginAsUserButton userId={record.id as string} />}
      {!isDeactivated && !masMode && <ResetPasswordButton userId={record.id as string} />}
      {!isProtected && Boolean(record.id) && (
        <DeleteUserButton
          selectedIds={[record.id as string]}
          confirmTitle="resources.users.helper.erase"
          confirmContent="resources.users.helper.erase_text"
          masIdMap={record.mas_id ? { [String(record.id)]: String(record.mas_id) } : undefined}
        />
      )}
    </div>
  );
}

export default UserEditToolbar;
