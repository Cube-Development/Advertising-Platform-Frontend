import type { ICreatePostForm, IPostChannel } from "@entities/project";
import { pruneRemovedOrders } from "@features/createOrder/orderCard/lib/formStateUtils";
import { useEffect } from "react";
import type { UseFormGetValues, UseFormSetValue } from "react-hook-form";

interface Props {
  cards: IPostChannel[];
  getValues: UseFormGetValues<ICreatePostForm>;
  setValue: UseFormSetValue<ICreatePostForm>;
}

/**
 * Заказ исчез после перезапроса (удалён на бэке): убираем его даты из формы.
 * Даты остальных заказов не трогаем
 */
export const useSyncOrderDates = ({ cards, getValues, setValue }: Props) => {
  const orderIdsKey = cards.map((card) => card.id).join(",");

  useEffect(() => {
    const { datetime, hasChanges } = pruneRemovedOrders(
      getValues().datetime,
      cards.map((card) => card.id),
    );
    if (hasChanges) setValue("datetime", datetime);
  }, [orderIdsKey]);
};
