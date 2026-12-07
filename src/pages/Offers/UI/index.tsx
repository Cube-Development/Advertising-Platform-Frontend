import { channelData } from "@entities/channel";
import {
  getOrdersByStatusReq,
  ENUM_OFFER_STATUS,
  useGetBloggerOrdersQuery,
} from "@entities/offer";
import { dateSortingTypes } from "@entities/platform";
import {
  setExecutorIds,
  useAccountType,
  useFindLanguage,
} from "@entities/user";
import { useGetViewBloggerOrderQuery } from "@entities/views";
import { SearchFilter } from "@features/catalog";
import { TeamAccountFilter } from "@features/user";
import { INTERSECTION_ELEMENTS } from "@shared/config";
import {
  useAppDispatch,
  useAppSelector,
  useClearCookiesOnPage,
} from "@shared/hooks";
import { USER_LANGUAGES_LIST } from "@shared/languages";
import { ENUM_PAGE_FILTER, ENUM_PATHS } from "@shared/routing";
import { SuspenseLoader } from "@shared/ui";
import { buildPathWithQuery, queryParamKeys, QueryParams } from "@shared/utils";
import { BarFilter } from "@widgets/barFilter";
import React, { FC, Suspense, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { validate as isValidUUID } from "uuid";
import styles from "./styles.module.scss";
import { UnrealizedWallet } from "@features/wallet";

// Ленивый импорт компонента MyOffers
const MyOffers = React.lazy(() =>
  import("@widgets/offer")
    .then((module) => ({ default: module.MyOffers }))
    .catch(() => {
      // При ошибке перезагружаем страницу
      window.location.reload();
      return { default: () => null };
    }),
);

export const OffersPage: FC = () => {
  useClearCookiesOnPage();
  const page = ENUM_PAGE_FILTER.OFFER;
  const language = useFindLanguage();
  const navigate = useNavigate();
  const { offer_status, order_id } = QueryParams();
  const dispatch = useAppDispatch();
  // Мейн видит свои заказы и заказы дочерних: фильтр по исполнителям
  const { isMain } = useAccountType();
  const { executorIds } = useAppSelector((state) => state.teamFilter);

  const startStatus =
    offer_status &&
    !!Object.values(ENUM_OFFER_STATUS).includes(
      offer_status as ENUM_OFFER_STATUS,
    )
      ? offer_status
      : ENUM_OFFER_STATUS.ACTIVE;

  const startOrderId = isValidUUID(order_id || "") ? order_id : undefined;

  const { setValue, watch } = useForm<getOrdersByStatusReq>({
    defaultValues: {
      status: startStatus,
      page: 1,
      language: language?.id || USER_LANGUAGES_LIST[0].id,
      elements_on_page: INTERSECTION_ELEMENTS.BLOGGER_OFFERS,
      date_sort: dateSortingTypes.decrease,
      ...(startOrderId ? { search_string: startOrderId } : {}),
    },
  });
  const formState = watch();

  const changeStatus = (status: string) => {
    setValue("page", 1);
    setValue("status", status);
  };
  const changeExecutors = (ids: string[]) => {
    dispatch(setExecutorIds(ids));
    setValue("page", 1);
  };

  const { search_string, ...params } = formState;
  const getParams: getOrdersByStatusReq = {
    ...params,
    ...(isMain && executorIds.length ? { executor_ids: executorIds } : {}),
    ...(search_string && search_string.length >= 3
      ? isValidUUID(search_string)
        ? { order_id: search_string }
        : { search_string }
      : {}),
  };
  const { data, isFetching, refetch, originalArgs } = useGetBloggerOrdersQuery(
    getParams,
    {
      selectFromResult: ({ data, ...rest }) => ({
        ...rest,
        data: (data?.status === formState?.status && data) || undefined,
      }),
    },
  );
  const { refetch: views } = useGetViewBloggerOrderQuery();

  const handleOnChangePage = () => {
    setValue("page", formState.page + 1);

    if (data?.orders?.length === 0) {
      refetch();
    }
  };

  useEffect(() => {
    if (data && data?.orders?.length === 0 && !data?.isLast) {
      refetch();
    }
  }, [data?.orders?.length]);

  useEffect(() => {
    setTimeout(() => {
      setValue("page", 1);
    }, 500);
  }, [formState.status, formState.search_string]);

  useEffect(() => {
    views();
  }, [formState.page, formState.status]);

  useEffect(() => {
    setValue("search_string", "");
    const newPath = buildPathWithQuery(ENUM_PATHS.OFFERS, {
      [queryParamKeys.offerStatus]: formState.status,
      ...(startOrderId ? { [queryParamKeys.orderId]: startOrderId } : {}),
    });
    navigate(newPath, { replace: true });
  }, [formState.status]);

  const isLoadingMore = isFetching && !originalArgs?.__isWebsocket;

  return (
    <Suspense fallback={<SuspenseLoader />}>
      <div className="container">
        <div className={styles.wrapper}>
          <BarFilter
            page={page}
            listLength={!!data?.orders?.length}
            changeStatus={changeStatus}
            statusFilter={formState.status}
          />
          <SearchFilter
            type={channelData.search}
            onChange={setValue}
            value={formState.search_string}
          />
          {isMain && (
            <TeamAccountFilter value={executorIds} onChange={changeExecutors} />
          )}
          <UnrealizedWallet />
          <MyOffers
            statusFilter={formState.status as ENUM_OFFER_STATUS}
            offers={data?.orders || []}
            handleOnChangePage={handleOnChangePage}
            isLoading={isLoadingMore}
            isLast={data?.isLast || false}
            currentPage={formState?.page}
          />
        </div>
      </div>
    </Suspense>
  );
};
