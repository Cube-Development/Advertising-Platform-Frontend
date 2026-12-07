import {
  ENUM_USER_STATUS,
  ROLES_TYPES_LIST,
  useGetTeamQuery,
} from "@entities/user";
import { TeamMemberPermission } from "@features/user";
import { cn, SpinnerLoader } from "@shared/ui";
import { formatDate } from "@shared/utils";
import { FC } from "react";
import { useTranslation } from "react-i18next";

/**
 * Дочерние аккаунты мейна. Привязывает и блокирует их админ,
 * мейн выдаёт право подписывать СФ
 */
export const TeamMembers: FC = () => {
  const { t } = useTranslation();
  const { data: members = [], isLoading, isError, refetch } = useGetTeamQuery();

  return (
    <div className="frame grid gap-5">
      <div className="grid gap-1">
        <p className="text-base font-semibold text-black">
          {t("team.members.title")}
        </p>
        <p className="text-xs text-gray-500">{t("team.members.subtitle")}</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-6">
          <SpinnerLoader />
        </div>
      ) : isError ? (
        <button
          type="button"
          onClick={refetch}
          className="text-sm text-[var(--Personal-colors-main)] underline"
        >
          {t("team.members.error")}
        </button>
      ) : !members.length ? (
        <p className="text-sm text-gray-500">{t("team.members.empty")}</p>
      ) : (
        <ul className="grid gap-3">
          {members.map((member) => {
            const isBanned = member.status === ENUM_USER_STATUS.BANNED;
            const roleName =
              ROLES_TYPES_LIST.find((role) => role.type === member.role)
                ?.name ?? "";

            return (
              <li
                key={member.user_id}
                className="grid gap-3 p-4 border border-gray-200 rounded-xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="min-w-0 text-sm font-semibold text-black truncate"
                    title={member.email}
                  >
                    {member.email}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-medium",
                      isBanned
                        ? "bg-red-50 text-red-600"
                        : "bg-green-50 text-green-700",
                    )}
                  >
                    {t(
                      isBanned
                        ? "team.members.status.banned"
                        : "team.members.status.active",
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                  <span>
                    {t("team.members.role")}: {roleName ? t(roleName) : "—"}
                  </span>
                  <span>
                    {t("team.members.created")}:{" "}
                    {member.created ? formatDate(member.created) : "—"}
                  </span>
                </div>
                <TeamMemberPermission member={member} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
