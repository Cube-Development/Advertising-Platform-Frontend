import { cn } from "@shared/ui";
import { Info, LucideIcon } from "lucide-react";
import { FC, ReactNode } from "react";

interface ITeamNoticeProps {
  title?: ReactNode;
  text: ReactNode;
  icon?: LucideIcon;
  className?: string;
}

/**
 * Объяснение, почему действие недоступно дочернему аккаунту.
 * Сетка и шрифт с «!»: блок встаёт в карточки, где стили родителя
 * бьют по тегам (.card__wait__buttons div — две колонки, .card__complete p — 14px)
 */
export const TeamNotice: FC<ITeamNoticeProps> = ({
  title,
  text,
  icon: Icon = Info,
  className,
}) => (
  <div
    className={cn(
      "!grid !grid-cols-[20px,minmax(0,1fr)] !grid-rows-none !items-start !gap-3 !p-4 rounded-xl border border-blue-200 bg-blue-50 text-left",
      className,
    )}
  >
    <Icon size={20} className="mt-0.5 text-blue-600" />
    <div className="!grid !grid-cols-1 !grid-rows-none !gap-1 !p-0">
      {title && (
        <h4 className="!text-sm !font-semibold !leading-5 text-blue-950">
          {title}
        </h4>
      )}
      <p className="!text-xs !font-normal !leading-relaxed text-blue-900 break-words">
        {text}
      </p>
    </div>
  </div>
);
