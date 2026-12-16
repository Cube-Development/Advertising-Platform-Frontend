import { useGetChannelByIdQuery } from "@entities/channel";
import { IPostChannel } from "@entities/project";
import { useFindLanguage } from "@entities/user";
import { CancelIcon2 } from "@shared/assets";
import { USER_LANGUAGES_LIST } from "@shared/languages";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
  ScrollArea,
  SpinnerLoader,
} from "@shared/ui";
import clsx from "clsx";
import { FC, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useChangeOrderFormat } from "../model";
import styles from "./styles.module.scss";

interface ChangeOrderFormatProps {
  card: IPostChannel;
  projectId: string;
}

/**
 * Смена формата заказа неоплаченного проекта. Форматы — текущие форматы канала
 * со страницы канала: с project_id цена совпадает с суммой при оплате.
 * Текущий формат — card.format из /order/datetime (не selected_format корзины)
 */
export const ChangeOrderFormat: FC<ChangeOrderFormatProps> = ({
  card,
  projectId,
}) => {
  const { t } = useTranslation();
  const language = useFindLanguage();
  const [open, setOpen] = useState(false);

  // Свежий список при каждом открытии: блогер мог удалить формат
  const {
    data: channel,
    isFetching,
    refetch,
  } = useGetChannelByIdQuery(
    {
      channel_id: card.channel_id,
      language: language?.id || USER_LANGUAGES_LIST[0].id,
      project_id: projectId,
    },
    { skip: !open || !card.channel_id, refetchOnMountOrArgChange: true },
  );

  const { changeFormat, isLoading } = useChangeOrderFormat({
    orderId: card.id,
    onClose: () => setOpen(false),
    onFormatGone: refetch,
  });

  // Без цены формат не заказать — как в cheapestFormat
  const formats = useMemo(
    () => channel?.format?.filter((format) => format.price != null) ?? [],
    [channel?.format],
  );
  const isCurrentAvailable = formats.some(
    (format) => format.format === card.format,
  );

  const handleSelect = (format: number) => {
    if (isLoading) return;
    // Тот же формат бэкенд не меняет — запрос не нужен
    if (format === card.format) {
      setOpen(false);
      return;
    }
    changeFormat(format);
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          className={clsx(
            styles.trigger,
            card.format_unavailable && styles.trigger_unavailable,
          )}
        >
          {card.format_unavailable
            ? t("create_order.change_format.button_unavailable")
            : t("create_order.change_format.button")}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-[25px] bg-white w-[90%] max-w-[440px] p-6 gap-5">
        <div className={styles.top}>
          <AlertDialogTitle className={styles.title}>
            <span className="gradient_color">
              {t("create_order.change_format.title")}
            </span>
          </AlertDialogTitle>
          <AlertDialogCancel className={styles.close}>
            <CancelIcon2 />
          </AlertDialogCancel>
        </div>
        <AlertDialogDescription className={styles.channel}>
          {card.name}
        </AlertDialogDescription>

        {isFetching ? (
          <div className={styles.loader}>
            <SpinnerLoader />
          </div>
        ) : formats.length ? (
          <>
            {!isCurrentAvailable && (
              <p className={styles.unavailable}>
                {t("create_order.format_unavailable")}
              </p>
            )}
            <ScrollArea className={styles.scroll}>
              <div className={styles.list}>
                {formats.map((format) => {
                  const isCurrent = format.format === card.format;
                  return (
                    <button
                      key={format.format}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleSelect(format.format)}
                      className={clsx(
                        styles.option,
                        isCurrent && styles.option_current,
                      )}
                    >
                      <span className={styles.option__name}>
                        {format.format_name?.big}
                        {isCurrent && (
                          <span className={styles.option__badge}>
                            {t("create_order.change_format.current")}
                          </span>
                        )}
                      </span>
                      <span className={styles.option__price}>
                        {format.price?.toLocaleString()} {t("symbol")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </>
        ) : (
          <p className={styles.empty}>
            {t("create_order.change_format.empty")}
          </p>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
};
