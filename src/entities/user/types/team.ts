import { ENUM_ROLES } from "../config";

/** Права, которые мейн выдаёт дочернему; новый дочерний создаётся без прав */
export enum ENUM_TEAM_PERMISSION {
  ORDERS_SIGN_INVOICE = "orders.sign_invoice",
}

/** Статус пользователя: 1 — активен, -1 — заблокирован */
export enum ENUM_USER_STATUS {
  ACTIVE = 1,
  BANNED = -1,
}

export enum ENUM_ACCOUNT_TYPE {
  /** Привязан к мейну: кошелёк и организации общие */
  CHILD = "child",
  /** К аккаунту привязан хотя бы один дочерний */
  MAIN = "main",
  REGULAR = "regular",
}

export interface ITeamOwner {
  id: string;
  email: string;
}

export interface ITeamMember {
  user_id: string;
  email: string;
  role: ENUM_ROLES;
  status: ENUM_USER_STATUS;
  /** Когда дочерний привязан к мейну */
  created: string;
  permissions?: ENUM_TEAM_PERMISSION[];
}

export interface ITeamMembersResponse {
  members: ITeamMember[];
}

export interface ISetTeamMemberPermissionsRequest {
  member_id: string;
  /** Полный список прав, который должен остаться у дочернего */
  permissions: ENUM_TEAM_PERMISSION[];
}
