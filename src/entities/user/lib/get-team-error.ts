import {
  ENUM_TEAM_ERROR_CODE,
  TEAM_ERROR_LABELS,
  TEAM_ERROR_MESSAGES,
} from "../config/team-error";

export interface ITeamError {
  code: ENUM_TEAM_ERROR_CODE;
  /** Ключ перевода для пользователя */
  key: string;
}

const TEAM_ERROR_CODES: string[] = Object.values(ENUM_TEAM_ERROR_CODE);

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;

/** Тексты ошибки: 403 — `error.message` (массив), 400 — `message` (строка) */
const getMessages = (data: Record<string, unknown>): string[] => {
  const nested = asRecord(data.error)?.message;
  const raw = nested ?? data.message;
  const list = Array.isArray(raw) ? raw : [raw];
  return list.filter((item): item is string => typeof item === "string");
};

/**
 * Ошибка мультиаккаунта из ответа RTK Query: сначала по `code`,
 * без кода — по тексту. Не ошибка команды — null, показывать прежний текст
 */
export const getTeamError = (error: unknown): ITeamError | null => {
  const data = asRecord(asRecord(error)?.data);
  if (!data) return null;

  const rawCode = typeof data.code === "string" ? data.code : null;
  const code =
    rawCode && TEAM_ERROR_CODES.includes(rawCode)
      ? (rawCode as ENUM_TEAM_ERROR_CODE)
      : getMessages(data)
          .map((message) => TEAM_ERROR_MESSAGES[message])
          .find(Boolean);

  return code ? { code, key: TEAM_ERROR_LABELS[code] } : null;
};

/** Забаненный получает 403 на любой запрос, в том числе на GET /users/me */
export const isAccountBlockedError = (error: unknown): boolean =>
  asRecord(error)?.status === 403;
