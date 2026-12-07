import { cn } from "@shared/ui";
import { Users } from "lucide-react";
import { FC } from "react";
import { useTranslation } from "react-i18next";
import { useAccountType } from "../hooks/useAccountType";

interface IChildAccountBadgeProps {
  className?: string;
}

/**
 * Плашка дочернего: первая строка — иконка и «Дочерний аккаунт»,
 * вторая во всю ширину — email мейна (обрезается, полный — в подсказке)
 */
export const ChildAccountBadge: FC<IChildAccountBadgeProps> = ({
  className,
}) => {
  const { t } = useTranslation();
  const { isChild, ownerEmail } = useAccountType();

  if (!isChild) return null;

  return (
    <div
      className={cn(
        "grid gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-left text-xs text-blue-900",
        className,
      )}
    >
      <div className="grid grid-cols-[max-content,1fr] items-center gap-2">
        <Users size={14} />
        <span className="font-semibold">{t("team.child_badge.title")}</span>
      </div>
      {ownerEmail && (
        <span className="truncate text-blue-800" title={ownerEmail}>
          {ownerEmail}
        </span>
      )}
    </div>
  );
};
