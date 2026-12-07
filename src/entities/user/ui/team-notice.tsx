import { cn } from "@shared/ui";
import { Info, LucideIcon } from "lucide-react";
import { FC, ReactNode } from "react";

interface ITeamNoticeProps {
  title?: ReactNode;
  text: ReactNode;
  icon?: LucideIcon;
  className?: string;
}

/** Объяснение, почему действие недоступно дочернему аккаунту */
export const TeamNotice: FC<ITeamNoticeProps> = ({
  title,
  text,
  icon: Icon = Info,
  className,
}) => (
  <div
    className={cn(
      "flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4",
      className,
    )}
  >
    <Icon size={20} className="mt-0.5 shrink-0 text-blue-600" />
    <div className="grid gap-1 min-w-0">
      {title && (
        <h4 className="text-sm font-semibold text-blue-950">{title}</h4>
      )}
      <p className="text-xs leading-relaxed text-blue-900 break-words">
        {text}
      </p>
    </div>
  </div>
);
