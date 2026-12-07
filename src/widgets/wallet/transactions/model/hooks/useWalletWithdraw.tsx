import { getTeamError, userAPI } from "@entities/user";
import {
  ICreateWithdrawRequest,
  useCreateWithdrawMutation,
} from "@entities/wallet";
import { USER_ME } from "@shared/api";
import { useAppDispatch } from "@shared/hooks";
import { useToast } from "@shared/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const useWalletWithdraw = () => {
  const { toast } = useToast();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [createWithdraw, { isLoading, isSuccess }] =
    useCreateWithdrawMutation();

  const [uploadUrl, setUploadUrl] = useState("");

  const withdraw = async (data: ICreateWithdrawRequest) => {
    try {
      const response = await createWithdraw({
        amount: data?.amount,
        wallet_type: data?.wallet_type,
      }).unwrap();

      // toast({
      //   variant: "success",
      //   title: `${t("toasts.wallet.withdraw.success")}`,
      // });

      setUploadUrl(response?.refund_letter_url);
    } catch (error) {
      console.error("[WITHDRAW] error:", error);
      // 403 по команде: фронт не знал, что аккаунт дочерний — обновляем профиль
      const teamError = getTeamError(error);
      if (teamError) dispatch(userAPI.util.invalidateTags([USER_ME]));

      toast({
        variant: "error",
        title: t(teamError?.key ?? "toasts.wallet.withdraw.error"),
      });
    }
  };

  return {
    withdraw,
    isLoading,
    isSuccess,
    uploadUrl,
  };
};
