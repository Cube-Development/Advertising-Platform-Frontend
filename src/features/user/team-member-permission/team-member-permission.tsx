import {
  ENUM_TEAM_PERMISSION,
  ITeamMember,
  useSetTeamMemberPermissionsMutation,
} from "@entities/user";
import { CustomCheckbox, useToast } from "@shared/ui";
import { Loader2 } from "lucide-react";
import { FC } from "react";
import { useTranslation } from "react-i18next";

interface ITeamMemberPermissionProps {
  member: ITeamMember;
  permission?: ENUM_TEAM_PERMISSION;
}

/** Мейн выдаёт или снимает право дочернего; в запросе — полный список прав */
export const TeamMemberPermission: FC<ITeamMemberPermissionProps> = ({
  member,
  permission = ENUM_TEAM_PERMISSION.ORDERS_SIGN_INVOICE,
}) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [setPermissions, { isLoading }] = useSetTeamMemberPermissionsMutation();

  const current = member.permissions ?? [];
  const isGranted = current.includes(permission);

  const handleToggle = async () => {
    if (isLoading) return;
    const permissions = isGranted
      ? current.filter((item) => item !== permission)
      : [...current, permission];

    try {
      await setPermissions({ member_id: member.user_id, permissions }).unwrap();
      toast({
        variant: "success",
        title: t(
          isGranted
            ? "team.members.permission.revoked"
            : "team.members.permission.granted",
          { email: member.email },
        ),
      });
    } catch {
      toast({ variant: "error", title: t("team.members.permission.error") });
    }
  };

  return (
    <label className="flex items-start gap-2 cursor-pointer select-none">
      {isLoading ? (
        <Loader2 size={18} className="animate-spin shrink-0" />
      ) : (
        <CustomCheckbox
          isSelected={isGranted}
          handleChange={handleToggle}
          aria-label={t("team.members.permission.sign_invoice")}
        />
      )}
      <span className="grid gap-0.5 text-xs">
        <span className="font-medium text-gray-900">
          {t("team.members.permission.sign_invoice")}
        </span>
        <span className="text-gray-500">
          {t("team.members.permission.sign_invoice_hint")}
        </span>
      </span>
    </label>
  );
};
