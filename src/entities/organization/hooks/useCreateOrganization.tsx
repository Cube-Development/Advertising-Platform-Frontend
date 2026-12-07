import { getTeamError, useAccountType, userAPI } from "@entities/user";
import { USER_ME } from "@shared/api";
import { useAppDispatch } from "@shared/hooks";
import { useToast } from "@shared/ui";
import {
  useCreateOrganizationMutation,
  useGetProfileEDOMutationMutation,
} from "../api";
import { IGetMyOrganizationResponse } from "../types";
import { useTranslation } from "react-i18next";

export const useCreateOrganization = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const dispatch = useAppDispatch();
  const { isChild } = useAccountType();

  const [getProfile, { isLoading: isLoadingProfile }] =
    useGetProfileEDOMutationMutation();

  const [createOrganization, { isLoading: isLoadingCreate }] =
    useCreateOrganizationMutation();

  const create = async (organization: IGetMyOrganizationResponse) => {
    // Дочерний работает с организацией мейна и создавать свою не может (403)
    if (organization || isChild) return;

    try {
      const profile = await getProfile().unwrap();

      if (!profile) return;

      await createOrganization({
        TIN: profile?.tin || "",
        PINFL: profile?.personalNum,
      }).unwrap();

      toast({
        title: t("toasts.organization.create.success"),
        variant: "success",
      });
    } catch (error) {
      console.error("Error creating organization:", error);
      // 403 по команде: фронт не знал, что аккаунт дочерний — обновляем профиль
      const teamError = getTeamError(error);
      if (teamError) dispatch(userAPI.util.invalidateTags([USER_ME]));

      toast({
        title: t(teamError?.key ?? "toasts.organization.create.error"),
        variant: "error",
      });

      throw error;
    }
  };

  return {
    create,
    isLoading: isLoadingProfile || isLoadingCreate,
  };
};
