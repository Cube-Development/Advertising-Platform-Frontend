import { LucideIcon } from "lucide-react";

export enum ENUM_NAVIGATION_CARD_ITEM_TYPE {
  USER_DATA = "user_data",
  CHANGE_PASSWORD = "change_password",
  CHANGE_NOTIFICATIONS = "change_notifications",
  ORGANIZATION_DATA = "organization_data",
  TEAM = "team",
}

export interface INavigationCardItem {
  label: string;
  icon: LucideIcon;
  type: ENUM_NAVIGATION_CARD_ITEM_TYPE;
  /** Пункт только для мейна (есть дочерние аккаунты) */
  onlyMain?: boolean;
}
