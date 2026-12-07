import { dateSortingTypes } from "@entities/platform";
import {
  setHistoryUserIds,
  useAccountType,
  useFindLanguage,
} from "@entities/user";
import { useGetViewTransactionsQuery } from "@entities/views";
import {
  HistoryCard,
  IHistoryRequest,
  SkeletonHistoryCard,
  useGetHistoryQuery,
} from "@entities/wallet";
import { TeamAccountFilter } from "@features/user";
import { BarHistory, UnrealizedWallet } from "@features/wallet";
import { SadSmileIcon } from "@shared/assets";
import {
  BREAKPOINT,
  INTERSECTION_ELEMENTS,
  PAGE_ANIMATION,
} from "@shared/config";
import {
  useAppDispatch,
  useAppSelector,
  useClearCookiesOnPage,
  useWindowWidth,
} from "@shared/hooks";
import { USER_LANGUAGES_LIST } from "@shared/languages";
import { CustomTitle, ShowMoreBtn, SpinnerLoaderSmall } from "@shared/ui";
import { getAnimationDelay } from "@shared/utils";
import { motion } from "framer-motion";
import { FC, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./styles.module.scss";

/** Без фильтра — вся команда; константа, чтобы не пересоздавать параметры запроса */
const NO_ACCOUNTS: string[] = [];

export const History: FC = () => {
  useClearCookiesOnPage();
  const { t } = useTranslation();
  const language = useFindLanguage();
  const screen = useWindowWidth();
  const [currentPage, setCurrentPage] = useState(1);
  const dispatch = useAppDispatch();
  // Мейн видит свои операции и операции дочерних: колонка «Аккаунт» и фильтр
  const { user, isMain } = useAccountType();
  const { historyUserIds } = useAppSelector((state) => state.teamFilter);
  const userIds = isMain ? historyUserIds : NO_ACCOUNTS;

  const getParams = useMemo<IHistoryRequest>(
    () => ({
      language: language?.id || USER_LANGUAGES_LIST[0].id,
      page: currentPage,
      elements_on_page: INTERSECTION_ELEMENTS.HISTORY,
      date_sort: dateSortingTypes.decrease,
      ...(userIds.length ? { user_ids: userIds } : {}),
    }),
    [language?.id, currentPage, userIds],
  );

  const handleChangeAccounts = (ids: string[]) => {
    dispatch(setHistoryUserIds(ids));
    setCurrentPage(1);
  };

  const getAccountLabel = (userId?: string | null, email?: string | null) =>
    userId && userId === user?.id ? t("team.history.you") : email || "—";

  const { data, isFetching, refetch, originalArgs } =
    useGetHistoryQuery(getParams);
  const { refetch: views } = useGetViewTransactionsQuery();

  const handleOnChangePage = () => {
    const newPage = Math.floor(
      (data?.transactions?.length || 0) / INTERSECTION_ELEMENTS.HISTORY,
    );
    setCurrentPage(newPage + 1);
    if (data?.transactions?.length === 0) {
      refetch();
    }
  };

  useEffect(() => {
    if (data && data?.transactions?.length === 0 && !data?.isLast) {
      refetch();
    }
  }, [data?.transactions?.length]);

  useEffect(() => {
    views();
  }, [currentPage]);

  let custom = 0;
  const isLoadingMore = isFetching && !originalArgs?.__isWebsocket;

  return (
    <div className={`container ${screen > BREAKPOINT.LG ? "sidebar" : ""}`}>
      <div className={styles.wrapper}>
        <motion.div
          initial="hidden"
          animate="visible"
          custom={custom++}
          variants={PAGE_ANIMATION.animationRight}
        >
          <CustomTitle
            title={t("wallet_history.wallet_history")}
            variant={"primary"}
          />
        </motion.div>
        <UnrealizedWallet />
        {isMain && (
          <TeamAccountFilter
            value={historyUserIds}
            onChange={handleChangeAccounts}
          />
        )}
        {screen > BREAKPOINT.MD && (
          <motion.div
            initial="hidden"
            animate="visible"
            custom={custom++}
            variants={PAGE_ANIMATION.animationRight}
          >
            <BarHistory showAccount={isMain} />
          </motion.div>
        )}
        <motion.div
          className={styles.cards}
          initial="hidden"
          animate="visible"
          custom={custom++}
          variants={PAGE_ANIMATION.animationVision}
        >
          {data?.transactions.length ? (
            <div className={styles.cards__list}>
              {data.transactions.map((card, index) => (
                <motion.div
                  key={card.id}
                  initial="hidden"
                  animate="visible"
                  custom={getAnimationDelay({
                    index,
                    currentPage,
                    total: data.transactions.length,
                    elements: INTERSECTION_ELEMENTS.HISTORY,
                  })}
                  variants={PAGE_ANIMATION.animationUp}
                >
                  <HistoryCard
                    card={card}
                    accountLabel={
                      isMain
                        ? getAccountLabel(card.user_id, card.email)
                        : undefined
                    }
                  />
                </motion.div>
              ))}
              {isLoadingMore &&
                Array.from({ length: INTERSECTION_ELEMENTS.HISTORY }).map(
                  (_, index) => <SkeletonHistoryCard key={index} />,
                )}
              {!data.isLast && (
                <div
                  className={`${styles.show_more}`}
                  onClick={handleOnChangePage}
                >
                  {isLoadingMore ? <SpinnerLoaderSmall /> : <ShowMoreBtn />}
                </div>
              )}
            </div>
          ) : isLoadingMore ? (
            <div className={styles.cards__list}>
              {Array.from({ length: INTERSECTION_ELEMENTS.HISTORY }).map(
                (_, index) => (
                  <SkeletonHistoryCard key={index} />
                ),
              )}
            </div>
          ) : (
            <div className={styles.empty__block}>
              <div className={styles.icon}>
                <SadSmileIcon />
              </div>
              <h3 className={styles.title}>{t("cart.empty")}</h3>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};
