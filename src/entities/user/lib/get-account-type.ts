import { ENUM_ACCOUNT_TYPE, ENUM_TEAM_PERMISSION, IUser } from "../types";

type TTeamUser = Pick<
  IUser,
  "team_owner_id" | "team_members_count" | "team_permissions"
>;

/** Тип аккаунта по GET /users/me: дочерний, мейн или обычный */
export const getAccountType = (user?: TTeamUser | null): ENUM_ACCOUNT_TYPE => {
  if (user?.team_owner_id) return ENUM_ACCOUNT_TYPE.CHILD;
  if ((user?.team_members_count ?? 0) > 0) return ENUM_ACCOUNT_TYPE.MAIN;
  return ENUM_ACCOUNT_TYPE.REGULAR;
};

/**
 * Может ли пользователь подписывать СФ по своим заказам.
 * Мейн и обычный пользователь подписывают всегда, дочерний — только с правом
 */
export const canSignInvoice = (user?: TTeamUser | null): boolean =>
  getAccountType(user) !== ENUM_ACCOUNT_TYPE.CHILD ||
  !!user?.team_permissions?.includes(ENUM_TEAM_PERMISSION.ORDERS_SIGN_INVOICE);
