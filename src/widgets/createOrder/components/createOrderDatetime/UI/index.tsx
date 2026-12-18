import {
  CreatePostFormData,
  ICreatePostForm,
  IPostChannel,
} from "@entities/project";
import {
  ChangeOrderFormat,
  ContinueOrder,
  CustomCalendar,
  OrderCard,
  ResetConfirmButton,
  TimeSlider,
} from "@features/createOrder";
import { useToast } from "@shared/ui";
import { formatRuStringToDate } from "@shared/utils";
import { cleanExpiredDates } from "@features/createOrder/orderCard/lib/formStateUtils";
import { FC, useEffect } from "react";
import { UseFormGetValues, UseFormSetValue } from "react-hook-form";
import { useTranslation } from "react-i18next";
import styles from "./styles.module.scss";
import {
  ICreateOrderBlur,
  useResetDatetimeQuery,
  useResetOrderDatetime,
  useSyncOrderDates,
} from "@widgets/createOrder/model";
import { ENUM_ROLES } from "@entities/user";

interface CreateOrderDatetimeProps {
  cards: IPostChannel[];
  isBlur?: boolean;
  onChangeBlur: (key: keyof ICreateOrderBlur) => void;
  setValue: UseFormSetValue<ICreatePostForm>;
  getValues: UseFormGetValues<ICreatePostForm>;
  formState: ICreatePostForm;
  role: ENUM_ROLES;
  projectId: string;
}

export const CreateOrderDatetime: FC<CreateOrderDatetimeProps> = ({
  cards,
  isBlur,
  onChangeBlur,
  setValue,
  getValues,
  formState,
  role,
  projectId,
}) => {
  const { t } = useTranslation();
  // Формат меняет только рекламодатель: тарифные проекты бэкенд не даёт (403)
  const canChangeFormat = role === ENUM_ROLES.ADVERTISER;
  const { toast } = useToast();
  const { resetDates, resetTimes, resetDateAndTime } = useResetOrderDatetime(
    getValues,
    setValue,
  );

  useResetDatetimeQuery({
    cardsCount: cards.length,
    ordersCount: formState.datetime?.orders?.length || 0,
    resetDateAndTime,
  });

  // ---------- Очистка устаревших дат при маунте ----------
  useEffect(() => {
    const datetime = getValues().datetime;
    if (!datetime?.orders?.length) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { cleanedOrders, hasChanges } = cleanExpiredDates(
      datetime.orders,
      today,
      formatRuStringToDate,
    );

    if (hasChanges) {
      setValue(CreatePostFormData.datetime, {
        ...datetime,
        orders: cleanedOrders,
      });
    }
  }, []);

  // ---------- Заказ исчез после перезапроса: убрать его даты ----------
  useSyncOrderDates({ cards, getValues, setValue });

  const handleCheckDatetimes = () => {
    const form: ICreatePostForm = getValues();
    if (cards?.length === form.datetime?.orders?.length) {
      const condition = form.datetime?.orders?.reduce((acc, item) => {
        return (
          acc &&
          !!item?.time_from &&
          !!item?.time_to &&
          (!!item?.date || (!!item?.date_from && !!item?.date_to))
        );
      }, true);
      if (condition) {
        if (role === ENUM_ROLES.AGENCY) {
          onChangeBlur("prices");
        } else {
          onChangeBlur("payment");
        }
      } else {
        toast({
          variant: "error",
          title: t("toasts.create_order.date.add_dates_error"),
        });
      }
    } else {
      toast({
        variant: "error",
        title: t("toasts.create_order.date.add_dates_error"),
      });
    }
  };

  return (
    <div
      id="datetime"
      className={`container ${isBlur ? "blur" : ""}`}
      {...({ inert: isBlur ? "" : undefined } as any)}
    >
      <div className={styles.wrapper}>
        <div className={styles.top}>
          <div className={styles.title}>
            <span className="gradient_color">3</span>
            <p className="gradient_color">{t("create_order.datetime.title")}</p>
          </div>
          <div className={styles.actions}>
            <ResetConfirmButton
              label={t("create_order.datetime.reset_date")}
              confirmMessage={t("create_order.datetime.reset_date_confirm")}
              onConfirm={resetDates}
            />
            <ResetConfirmButton
              label={t("create_order.datetime.reset_time")}
              confirmMessage={t("create_order.datetime.reset_time_confirm")}
              onConfirm={resetTimes}
            />
          </div>
        </div>
        <div className={styles.content}>
          <div className={styles.cards}>
            {cards?.map((card) => (
              <OrderCard
                card={card}
                cards={cards}
                key={card.id}
                formatAction={
                  canChangeFormat ? (
                    <ChangeOrderFormat card={card} projectId={projectId} />
                  ) : undefined
                }
                CustomCalendar={CustomCalendar}
                TimeList={TimeSlider}
                setValue={setValue}
                getValues={getValues}
                formState={formState}
              />
            ))}
          </div>
          <div className={styles.continue}>
            <ContinueOrder onClick={handleCheckDatetimes} />
          </div>
        </div>
      </div>
    </div>
  );
};
