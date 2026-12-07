import { Logout } from "@features/user";
import { ShieldBan } from "lucide-react";
import { FC } from "react";
import { useTranslation } from "react-i18next";

/**
 * Забаненный получает 403 на любой запрос: показываем причину и выход.
 * После выхода публичные страницы открываются как гостю
 */
export const AccountBlocked: FC = () => {
  const { t } = useTranslation();

  return (
    <div className="container">
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-5 text-center">
        <ShieldBan size={64} className="text-red-500" />
        <div className="grid max-w-[480px] gap-2">
          <h1 className="text-xl font-semibold text-[var(--Personal-colors-black)] md:text-2xl">
            {t("team.blocked.title")}
          </h1>
          <p className="text-sm text-gray-600 md:text-base">
            {t("team.blocked.description")}
          </p>
        </div>
        <Logout className="w-max px-6 py-2" />
      </div>
    </div>
  );
};
