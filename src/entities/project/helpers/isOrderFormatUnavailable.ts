import { ORDER_FORMAT_UNAVAILABLE_MESSAGE } from "../config/orderFormat";

/**
 * Оплата или проверка промокода отклонены из-за заказа с удалённым форматом.
 * Это не отказ по промокоду и не сбой оплаты: пользователь должен сменить формат
 */
export const isOrderFormatUnavailable = (error: unknown): boolean => {
  const { status, data } =
    (error as { status?: unknown; data?: { message?: unknown } } | null) ?? {};
  return (
    status === 400 &&
    typeof data?.message === "string" &&
    data.message.startsWith(ORDER_FORMAT_UNAVAILABLE_MESSAGE)
  );
};
