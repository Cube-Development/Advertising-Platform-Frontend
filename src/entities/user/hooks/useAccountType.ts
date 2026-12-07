import { useAppSelector } from "@shared/hooks";
import { useGetUserQueryQuery } from "../api/authService";
import { canSignInvoice, getAccountType } from "../lib/get-account-type";
import { ENUM_ACCOUNT_TYPE } from "../types/team";

/** Тип текущего аккаунта (мейн, дочерний, обычный) и его мейн */
export const useAccountType = () => {
  const { isAuth } = useAppSelector((state) => state.user);
  const { data: user } = useGetUserQueryQuery(undefined, { skip: !isAuth });

  const type = getAccountType(user);

  return {
    user,
    type,
    isChild: type === ENUM_ACCOUNT_TYPE.CHILD,
    isMain: type === ENUM_ACCOUNT_TYPE.MAIN,
    /** Email мейна у дочернего; пустая строка, если бэкенд его не прислал */
    ownerEmail: user?.team_owner?.email ?? "",
    canSignInvoice: canSignInvoice(user),
  };
};
