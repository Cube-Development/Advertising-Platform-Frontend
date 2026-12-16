import {
  advProjectsAPI,
  ENUM_ORDER_FORMAT_ERROR,
  getOrderFormatError,
  useChangeOrderFormatMutation,
} from "@entities/project";
import { CREATE_PROJECT_AMOUNT, CREATE_PROJECT_DATES } from "@shared/api";
import { useAppDispatch } from "@shared/hooks";
import { useToast } from "@shared/ui";
import { useTranslation } from "react-i18next";

interface Props {
  orderId: string;
  /** Закрыть модалку: формат сменён или менять больше нечего */
  onClose: () => void;
  /** Формата уже нет у канала — перезапросить список и дать выбрать снова */
  onFormatGone: () => void;
}

export const useChangeOrderFormat = ({
  orderId,
  onClose,
  onFormatGone,
}: Props) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const dispatch = useAppDispatch();
  const [changeOrderFormat, { isLoading }] = useChangeOrderFormatMutation();

  const changeFormat = async (format: number): Promise<boolean> => {
    try {
      // Заказы и сумма перезапросятся по тегам мутации
      await changeOrderFormat({ order_id: orderId, format }).unwrap();
      toast({
        variant: "success",
        title: t("toasts.create_order.change_format.success"),
      });
      onClose();
      return true;
    } catch (err: unknown) {
      const { type, key } = getOrderFormatError(err);
      toast({ variant: "error", title: t(key) });

      if (type === ENUM_ORDER_FORMAT_ERROR.FORMAT_NOT_FOUND) {
        onFormatGone();
      } else if (type) {
        // Проект оплачен или заказа нет: экран устарел — обновляем заказы и сумму
        dispatch(
          advProjectsAPI.util.invalidateTags([
            CREATE_PROJECT_DATES,
            CREATE_PROJECT_AMOUNT,
          ]),
        );
        onClose();
      }
      return false;
    }
  };

  return { changeFormat, isLoading };
};
