import { ICreatePostForm } from "@entities/project";
import { ENUM_ROLES } from "@entities/user";
import { useAppSelector } from "@shared/hooks";
import { SpinnerLoader, useToast } from "@shared/ui";
import { FC, useEffect, useRef } from "react";
import { SubmitHandler } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  CreateOrderDatetime,
  CreateOrderLoading,
  CreateOrderPayment,
  CreateOrderPost,
  CreateOrderPrices,
  CreateOrderTop,
} from "../components";
import {
  useChangeBlur,
  useCheckBalance,
  useCreateOrderForm,
  useCreateOrderLoad,
  useOnSubmitPayment,
  usePaymentPromocode,
  useRequireProjectId,
  useTopUpFromCreateOrder,
} from "../model";

interface CreateOrderBlockProps {}

export const CreateOrderBlock: FC<CreateOrderBlockProps> = () => {
  const { role } = useAppSelector((state) => state.user);
  const { projectId } = useRequireProjectId();
  const { toast } = useToast();
  const { t } = useTranslation();

  if (!projectId) return null;

  const { blur, handleOnChangeBlur, sectionId, scrollToSection } =
    useChangeBlur();
  const { isLoading, payment } = useOnSubmitPayment();

  const {
    projectName,
    isProjectNameLoading,
    projectChannels,
    isOrdersLoading,
    projectPosts,
    isPostsLoading,
    totalPrice,
    projectPrices,
  } = useCreateOrderLoad({ projectId, role });

  const orders = projectChannels?.orders || [];
  const hasUnavailableFormat = orders.some((order) => order.format_unavailable);

  // Оплата заблокирована удалённым форматом: тост и к датам, где у заказа кнопка смены
  const notifyUnavailableFormat = () => {
    toast({
      variant: "error",
      title: t("toasts.create_order.format_unavailable"),
    });
    scrollToSection("datetime");
  };

  const { register, getValues, handleSubmit, setValue, formState } =
    useCreateOrderForm({
      name: projectName?.name || "",
      isNameLoading: isProjectNameLoading,
      projectId,
    });

  // С промокодом списывается amount_after: с ним сравниваем баланс и считаем пополнение
  const { payableAmount, amountBefore } = usePaymentPromocode({
    projectId,
    role,
    totalAmount: totalPrice?.amount || 0,
    isBlocked: hasUnavailableFormat,
  });

  const { checkBalance } = useCheckBalance(
    formState?.wallet_type,
    payableAmount,
    projectId,
  );

  const { handleTopUp } = useTopUpFromCreateOrder({
    payment,
    projectId,
    totalAmount: payableAmount,
    role,
  });

  const didScrollToSection = useRef(false);
  useEffect(() => {
    if (!sectionId || isOrdersLoading || didScrollToSection.current) return;
    didScrollToSection.current = true;
    scrollToSection(sectionId);
  }, [sectionId, isOrdersLoading, scrollToSection]);

  const onSubmit: SubmitHandler<ICreatePostForm> = async (formData) => {
    if (orders.some((order) => order.format_unavailable)) {
      notifyUnavailableFormat();
      return;
    }

    const postsOk =
      formData?.isMultiPost && formData?.multiposts?.length
        ? true
        : !!formData?.posts?.length;

    if (
      projectId &&
      postsOk &&
      formData?.datetime?.orders?.length &&
      !isOrdersLoading &&
      !isPostsLoading &&
      !formState?.isDownloadPosts
    ) {
      if (checkBalance()) {
        await payment(formData, projectId, role, false, {
          // Формат удалили после загрузки экрана — к датам, где заказ подсветится
          onFormatUnavailable: () => scrollToSection("datetime"),
        });
      }
    }
  };

  const onSave: SubmitHandler<ICreatePostForm> = async (formData) => {
    const postsOk =
      formData?.isMultiPost && formData?.multiposts?.length
        ? true
        : !!formData?.posts?.length;

    if (
      projectId &&
      postsOk &&
      formData?.datetime?.orders?.length &&
      !isOrdersLoading &&
      !isPostsLoading &&
      !formState?.isDownloadPosts
    ) {
      await payment(formData, projectId, role, true);
    }
  };

  const onTopUp: SubmitHandler<ICreatePostForm> = async (formData) => {
    const postsOk =
      formData?.isMultiPost && formData?.multiposts?.length
        ? true
        : !!formData?.posts?.length;

    if (
      projectId &&
      postsOk &&
      formData?.datetime?.orders?.length &&
      !isOrdersLoading &&
      !isPostsLoading &&
      !formState?.isDownloadPosts
    ) {
      await handleTopUp(formData);
    }
  };

  return (
    <>
      {isLoading && <CreateOrderLoading />}
      <CreateOrderTop
        onChangeBlur={handleOnChangeBlur}
        register={register}
        getValues={getValues}
        formState={formState}
      />

      <form onSubmit={handleSubmit(onSubmit)}>
        {isOrdersLoading ? (
          <div className="h-[80svh] w-full backdrop-blur-3xl flex justify-center items-center">
            <SpinnerLoader />
          </div>
        ) : (
          <>
            <CreateOrderPost
              cards={orders}
              posts={projectPosts?.posts || []}
              isBlur={blur.post}
              onChangeBlur={handleOnChangeBlur}
              setValue={setValue}
              getValues={getValues}
              formState={formState}
              saveProject={(formData) =>
                payment(formData, projectId, role, true, {
                  skipSaveNavigate: true,
                })
              }
              isSaving={isLoading}
            />

            <CreateOrderDatetime
              cards={orders}
              isBlur={blur.datetime}
              onChangeBlur={handleOnChangeBlur}
              setValue={setValue}
              getValues={getValues}
              formState={formState}
              role={role}
              projectId={projectId}
            />

            {role === ENUM_ROLES.AGENCY && (
              <CreateOrderPrices
                isBlur={blur.prices}
                onChangeBlur={handleOnChangeBlur}
                setValue={setValue}
                getValues={getValues}
                projectPrices={projectPrices?.items || []}
              />
            )}

            <CreateOrderPayment
              isBlur={blur.payment}
              totalAmount={payableAmount}
              amountBefore={amountBefore}
              role={role}
              setValue={setValue}
              formState={formState}
              onAction={handleSubmit(onSubmit)}
              onSave={handleSubmit(onSave)}
              onTopUp={handleSubmit(onTopUp)}
              isAllowed={
                !formState?.isDownloadPosts &&
                !isOrdersLoading &&
                !isPostsLoading
              }
              step={role === ENUM_ROLES.AGENCY ? 5 : 4}
              blocked={hasUnavailableFormat}
              onBlocked={notifyUnavailableFormat}
            />
          </>
        )}
      </form>
    </>
  );
};
