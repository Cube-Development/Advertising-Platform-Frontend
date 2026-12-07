import { FC } from "react";
import { useTranslation } from "react-i18next";
import styles from "./styles.module.scss";

interface BarHistoryProps {
  /** Колонка «Аккаунт»: только у мейна */
  showAccount?: boolean;
}

export const BarHistory: FC<BarHistoryProps> = ({ showAccount = false }) => {
  const { t } = useTranslation();
  return (
    <div
      className={`${styles.wrapper} ${showAccount ? styles.with_account : ""}`}
    >
      <div className={`truncate ${styles.info}`}>
        {t("wallet_history.tab.date")}
      </div>
      {showAccount && (
        <div className={`truncate ${styles.info}`}>
          {t("team.history.account")}
        </div>
      )}
      <div className={`truncate ${styles.info}`}>
        {t("wallet_history.tab.purpose")}
      </div>
      <div className={`truncate ${styles.info}`}>
        {t("wallet_history.tab.method")}
      </div>
      <div className={`truncate ${styles.info}`}>
        {t("wallet_history.tab.ammount")}
      </div>
      <div>{t("wallet_history.tab.status")}</div>
    </div>
  );
};
