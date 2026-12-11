import { offerOpen, TeamNotice, useAccountType } from "@entities/user";
import {
  ENUM_WALLETS_TYPE,
  GuideWithdraw,
  IWalletOperations,
  WITHDRAW_AMOUNT,
  WithdrawSuccessCard,
} from "@entities/wallet";
import { DownloadInvoice, WalletsBar } from "@features/wallet";
import { ArrowIcon5 } from "@shared/assets";
import { BREAKPOINT } from "@shared/config";
import {
  useAppDispatch,
  useAppSelector,
  useClearCookiesOnPage,
  useWindowWidth,
} from "@shared/hooks";
import { CustomTitle } from "@shared/ui";
import { formatWithOutSpaces } from "@shared/utils";
import { NotLogin } from "@widgets/organization";
import { TriangleAlert } from "lucide-react";
import { FC } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { OrganizationData } from "../../components";
import { useWalletWithdraw } from "../../model";
import styles from "./styles.module.scss";

// 2 сентября 2026, 00:00 по Ташкенту — первый банковский день после выходных
const HOLIDAY_NOTICE_UNTIL = new Date("2026-09-02T00:00:00+05:00").getTime();

export const Withdrawal: FC = () => {
  useClearCookiesOnPage();
  const { t } = useTranslation();
  const { isAuthEcp, isOfferSign, isCommittent } = useAppSelector(
    (state) => state.user,
  );
  const screen = useWindowWidth();
  const dispatch = useAppDispatch();
  const { isChild, ownerEmail } = useAccountType();
  const { withdraw, isLoading, isSuccess, uploadUrl } = useWalletWithdraw();
  const {
    setValue,
    watch,
    reset,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<IWalletOperations>({
    defaultValues: {
      wallet_type: ENUM_WALLETS_TYPE.PROFIT,
    },
  });
  const formState = watch();
  const showHolidayNotice = Date.now() < HOLIDAY_NOTICE_UNTIL;

  const onSubmit: SubmitHandler<IWalletOperations> = async (data) => {
    if (isOfferSign) {
      await withdraw({
        amount: formatWithOutSpaces(data?.amount?.toString()),
        wallet_type: data?.wallet_type!,
      });
    } else {
      dispatch(offerOpen(true));
    }
  };

  const setWalletType = (type: ENUM_WALLETS_TYPE | null) => {
    setValue("wallet_type", type || ENUM_WALLETS_TYPE.PROFIT);
  };
  return (
    <div className="container">
      <div className={styles.wrapper}>
        {isSuccess ? (
          <WithdrawSuccessCard
            downloadBtn={<DownloadInvoice url={uploadUrl} />}
          />
        ) : (
          <>
            <CustomTitle
              title={t("wallet.withdraw.title")}
              icon={<ArrowIcon5 />}
            />
            {isChild ? (
              // Вывод доступен только мейну: страница по прямой ссылке — заглушка
              <TeamNotice
                className="max-w-[640px]"
                title={t("team.withdraw.title")}
                text={t("team.hints.withdraw", { email: ownerEmail })}
              />
            ) : !isAuthEcp && !isCommittent ? (
              <NotLogin />
            ) : (
              <>
                <div className={styles.form__wrapper}>
                  {screen < BREAKPOINT.MD && <GuideWithdraw />}
                  <WalletsBar
                    walletType={formState?.wallet_type!}
                    setWalletType={setWalletType}
                    direction="column"
                    wallets={[
                      ENUM_WALLETS_TYPE.DEPOSIT,
                      ENUM_WALLETS_TYPE.PROFIT,
                    ]}
                  />
                  <div className={styles.content}>
                    <div>
                      {showHolidayNotice && (
                        <div className="flex items-start gap-3 p-4 mb-5 border-2 border-amber-400 shadow-sm bg-amber-50 rounded-xl">
                          <TriangleAlert
                            size={22}
                            className="text-amber-600 shrink-0 mt-0.5"
                          />
                          <div className="grid gap-1">
                            <h4 className="text-sm font-bold text-amber-900">
                              {t("wallet.withdraw.holiday_notice.title")}
                            </h4>
                            <p className="text-xs leading-relaxed text-amber-800">
                              {t("wallet.withdraw.holiday_notice.description")}
                            </p>
                          </div>
                        </div>
                      )}
                      <OrganizationData
                        amountTitle={"wallet.withdraw.amount"}
                        amountRules={WITHDRAW_AMOUNT}
                        formState={formState}
                        register={register}
                        errors={errors}
                        onSubmit={handleSubmit(onSubmit)}
                        isLoading={isSubmitting}
                      />
                    </div>
                    <div>
                      <div className={styles.content__right}>
                        {screen >= BREAKPOINT.MD && <GuideWithdraw />}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
