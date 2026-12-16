import {
  ENUM_ORDER_FORMAT_ERROR,
  ORDER_FORMAT_ERROR_DEFAULT,
  ORDER_FORMAT_ERROR_LIST,
} from "../config/orderFormat";

interface IOrderFormatError {
  /** Известная причина отказа; null — 403, 422, сеть и прочее */
  type: ENUM_ORDER_FORMAT_ERROR | null;
  /** Ключ перевода для toast */
  key: string;
}

/** Ошибка `PUT /order/format` → причина и ключ перевода; незнакомое — общая ошибка */
export const getOrderFormatError = (error: unknown): IOrderFormatError => {
  const { status, data } =
    (error as { status?: unknown; data?: { message?: unknown } } | null) ?? {};
  const message = typeof data?.message === "string" ? data.message : undefined;

  const type =
    status === 400
      ? Object.values(ENUM_ORDER_FORMAT_ERROR).find(
          (value) => message === value,
        )
      : undefined;

  if (!type) return { type: null, key: ORDER_FORMAT_ERROR_DEFAULT };

  return { type, key: ORDER_FORMAT_ERROR_LIST[type] };
};
