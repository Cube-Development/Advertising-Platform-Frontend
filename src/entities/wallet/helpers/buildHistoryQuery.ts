import { IHistoryRequest } from "../types";

/**
 * Строка запроса истории транзакций. `user_ids` повторяется на каждый id:
 * fetchBaseQuery склеил бы массив через запятую, а бэкенд ждёт повтор.
 * Пустой `user_ids` не передаётся — это вся команда
 */
export const buildHistoryQuery = ({
  user_ids,
  ...params
}: IHistoryRequest): string => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) query.append(key, `${value}`);
  });
  user_ids?.forEach((id) => query.append("user_ids", id));

  return query.toString();
};
