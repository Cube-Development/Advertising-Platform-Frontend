import { useAccountType } from "@entities/user";
import { ENUM_PATHS } from "@shared/routing";
import { useTranslation } from "react-i18next";

/**
 * Пункты меню, недоступные дочернему: показываются неактивными с подсказкой.
 * Вывод средств делает только мейн
 */
export const useLockedMenuPath = () => {
  const { t } = useTranslation();
  const { isChild, ownerEmail } = useAccountType();

  /** Подсказка, почему пункт неактивен; null — пункт доступен */
  const getLockHint = (path?: string): string | null =>
    isChild && path === ENUM_PATHS.WALLET_WITHDRAW
      ? t("team.hints.withdraw", { email: ownerEmail })
      : null;

  return { getLockHint };
};
