import {
  advProjectsAPI,
  ENUM_AGENCY_PROJECT_STATUS,
  ENUM_AGENCY_PROJECT_TYPES,
  ENUM_PROJECT_TYPES,
  ENUM_MANAGER_PROJECT_STATUS,
  ENUM_MANAGER_PROJECT_TYPES,
  ICreatePostForm,
  isOrderFormatUnavailable,
  useApproveProjectMutation,
  useCreateOrderDatesMutation,
  useCreateOrderPricesMutation,
  useProjectNameMutation,
  useRequestApproveMutation,
  useSaveAdvProjectMutation,
} from "@entities/project";
import { ENUM_ROLES } from "@entities/user";
import { ENUM_PATHS } from "@shared/routing";
import { useToast } from "@shared/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useUploadFilesAndMedia } from "./useUploadFilesAndMedia";
import { useUploadPosts } from "./useUploadPosts";
import {
  ENUM_WALLETS_TYPE,
  getPromocodeError,
  IPromocodeState,
  PROMOCODE_ERROR_DEFAULT,
  resetPromocode,
  selectPromocode,
  useCreatePaymentProjectMutation,
} from "@entities/wallet";
import { CREATE_PROJECT_AMOUNT, CREATE_PROJECT_DATES } from "@shared/api";
import { useAppDispatch } from "@shared/hooks";
import { useStore } from "react-redux";

export interface IPaymentOptions {
  skipSaveNavigate?: boolean;
  /** Оплату отклонили из-за заказа с удалённым форматом: вернуть пользователя к датам */
  onFormatUnavailable?: () => void;
}

// Ошибки, о которых тост уже показан внутри шага: общий тост не нужен
const SAVE_PROJECT_ERROR = "Error: Save project";
const FORMAT_UNAVAILABLE_ERROR = "Error: Order format unavailable";
const SILENT_ERRORS = [SAVE_PROJECT_ERROR, FORMAT_UNAVAILABLE_ERROR];

export const useOnSubmitPayment = () => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [projectName] = useProjectNameMutation();
  const [createOrderDates] = useCreateOrderDatesMutation();
  const [createOrderPrices] = useCreateOrderPricesMutation();
  const [createPayment] = useCreatePaymentProjectMutation();
  const [saveProject] = useSaveAdvProjectMutation();
  const [approveProject] = useApproveProjectMutation();
  const [requestApprove] = useRequestApproveMutation();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  // Код читается в момент оплаты: пока грузились файлы, экран оплаты мог его сбросить
  const store = useStore<{ promocode: IPromocodeState }>();

  const { uploadPosts } = useUploadPosts();
  const { uploadFilesAndMedia } = useUploadFilesAndMedia();

  const payment = async (
    formData: ICreatePostForm,
    projectId: string,
    role: ENUM_ROLES,
    saveOnly?: boolean,
    options?: IPaymentOptions,
  ): Promise<boolean> => {
    try {
      setIsLoading(true);

      // загрузка файлов
      await uploadFilesAndMedia(formData);

      // название проекта
      await handleProjectName(formData, projectId);

      // Создание постов
      await uploadPosts(formData, projectId);

      // Создание дат заказа и оплата
      await handleProjectDates(formData);

      // Создание цен заказов
      if (role === ENUM_ROLES.AGENCY) {
        await handleProjectPrices(formData);
      }

      if (saveOnly) {
        // Сохранение проекта
        await handleSaveProject(projectId, options?.skipSaveNavigate);
      } else {
        // Оплата или подтверждение
        await handleProjectPayment(
          projectId,
          role,
          formData?.wallet_type,
          options?.onFormatUnavailable,
        );
      }
      return true;
    } catch (error) {
      const isSilentError =
        error instanceof Error && SILENT_ERRORS.includes(error.message);
      if (!isSilentError) {
        toast({
          variant: "error",
          title: t("toasts.create_order.post.error"),
          description: String(error),
        });
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleProjectName = async (
    formData: ICreatePostForm,
    projectId: string,
  ) => {
    try {
      await projectName({
        project_id: projectId,
        name: formData?.name || "Some project name",
      }).unwrap();
    } catch (error) {
      toast({
        variant: "error",
        title: t("toasts.create_order.date.error"),
      });
      throw new Error("Error: Create order project name");
    }
  };

  const handleProjectDates = async (formData: ICreatePostForm) => {
    try {
      await createOrderDates(formData.datetime).unwrap();
    } catch (error) {
      toast({
        variant: "error",
        title: t("toasts.create_order.date.error"),
      });
      throw new Error("Error: Create order dates");
    }
  };

  const handleProjectPrices = async (formData: ICreatePostForm) => {
    try {
      const prices = formData?.prices?.map((price) => ({
        order_id: price.order_id,
        price: price.selected_format.price,
      }));
      await createOrderPrices({ orders: prices || [] }).unwrap();
    } catch (error) {
      toast({
        variant: "error",
        title: t("toasts.create_order.prices.error"),
      });
      throw new Error("Error: Create order prices");
    }
  };

  const handleProjectPayment = async (
    projectId: string,
    role: ENUM_ROLES,
    wallet_type?: ENUM_WALLETS_TYPE,
    onFormatUnavailable?: () => void,
  ) => {
    // Код другой корзины (общей или другого проекта) в оплату не уходит
    const { code: promocode } = selectPromocode(projectId)(store.getState());
    // Сбрасывается только код этого проекта: код другой корзины остаётся на месте
    const resetProjectPromocode = () => {
      if (promocode) dispatch(resetPromocode({ code: promocode, projectId }));
    };
    try {
      if (role === ENUM_ROLES.ADVERTISER) {
        await createPayment({
          project_id: projectId,
          wallet_type: wallet_type!,
          promocode: promocode ?? undefined,
        }).unwrap();
        resetProjectPromocode();
      } else if (role === ENUM_ROLES.MANAGER) {
        await approveProject({ project_id: projectId }).unwrap();
      } else if (role === ENUM_ROLES.AGENCY) {
        await requestApprove({ project_id: projectId }).unwrap();
      }
      toast({
        variant: "success",
        title: t("toasts.create_order.payment.success"),
      });
      if (role === ENUM_ROLES.MANAGER) {
        navigate(
          `${ENUM_PATHS.ORDERS}?project_type=${ENUM_MANAGER_PROJECT_TYPES.TURNKEY_PROJECT}&project_status=${ENUM_MANAGER_PROJECT_STATUS.REQUEST_APPROVE}`,
        );
      } else if (role === ENUM_ROLES.AGENCY) {
        navigate(
          `${ENUM_PATHS.ORDERS}?project_type=${ENUM_AGENCY_PROJECT_TYPES.MY_PROJECT}&project_status=${ENUM_AGENCY_PROJECT_STATUS.REQUEST_APPROVE}`,
        );
      } else {
        navigate(ENUM_PATHS.ORDERS);
      }
    } catch (err: unknown) {
      // Блогер удалил формат после загрузки экрана: деньги не списаны, промокод
      // остаётся. Обновляем заказы (появится format_unavailable) и сумму
      if (isOrderFormatUnavailable(err)) {
        dispatch(
          advProjectsAPI.util.invalidateTags([
            CREATE_PROJECT_DATES,
            CREATE_PROJECT_AMOUNT,
          ]),
        );
        toast({
          variant: "error",
          title: t("toasts.create_order.format_unavailable"),
        });
        onFormatUnavailable?.();
        throw new Error(FORMAT_UNAVAILABLE_ERROR);
      }

      const error = err as { data?: { message?: string } };
      const promocodeError = getPromocodeError(error?.data?.message);
      // Промокод стал недоступен между предпросмотром и оплатой — деньги не списаны, убираем код
      if (promocode && promocodeError.key !== PROMOCODE_ERROR_DEFAULT) {
        resetProjectPromocode();
        toast({
          variant: "error",
          title: t(promocodeError.key, { amount: promocodeError.amount }),
        });
      } else {
        toast({
          variant: "error",
          title: t("toasts.create_order.payment.error"),
        });
      }
      throw new Error("Error: Create order payment | approve project");
    }
  };

  const handleSaveProject = async (
    projectId: string,
    skipSaveNavigate?: boolean,
  ) => {
    try {
      await saveProject({ project_id: projectId }).unwrap();
      if (skipSaveNavigate) return;
      toast({
        variant: "success",
        title: t("toasts.create_order.save.success"),
      });
      navigate(
        `${ENUM_PATHS.ORDERS}?project_type=${ENUM_PROJECT_TYPES.SAVED_PROJECT}`,
      );
    } catch (error) {
      toast({
        variant: "error",
        title: t("toasts.create_order.save.error"),
      });
      throw new Error(SAVE_PROJECT_ERROR);
    }
  };

  return {
    isLoading,
    payment,
  };
};
