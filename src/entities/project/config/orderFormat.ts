/** Тексты ошибок бэкенда `PUT /order/format` (400, поле message) — кодов ошибок нет */
export enum ENUM_ORDER_FORMAT_ERROR {
  // формата уже нет у канала: блогер успел его удалить
  FORMAT_NOT_FOUND = "Format not found",
  // проект оплачен или в работе: в value — project_id
  PROJECT_PAID = "Project already paid",
  ORDER_NOT_FOUND = "Order not found",
}

export const ORDER_FORMAT_ERROR_LIST: Record<ENUM_ORDER_FORMAT_ERROR, string> =
  {
    [ENUM_ORDER_FORMAT_ERROR.FORMAT_NOT_FOUND]:
      "toasts.create_order.change_format.format_not_found",
    [ENUM_ORDER_FORMAT_ERROR.PROJECT_PAID]:
      "toasts.create_order.change_format.project_paid",
    [ENUM_ORDER_FORMAT_ERROR.ORDER_NOT_FOUND]:
      "toasts.create_order.change_format.order_not_found",
  };

export const ORDER_FORMAT_ERROR_DEFAULT =
  "toasts.create_order.change_format.error";

/**
 * Оплата (`POST /wallet/payment/project`) и проверка промокода
 * (`GET /wallet/payment/project/promocode`) отвечают 400 с этим текстом,
 * если в проекте остался заказ с удалённым форматом. В value — id заказов через запятую
 */
export const ORDER_FORMAT_UNAVAILABLE_MESSAGE = "Order format is not available";
