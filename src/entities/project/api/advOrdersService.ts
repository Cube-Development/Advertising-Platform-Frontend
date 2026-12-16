import { dateSortingTypes, PostTypesNum } from "@entities/platform";
import {
  ENUM_ADV_MANAGER_PROJECT_STATUS,
  IAdvManagerProjectsDev,
  IAdvProjects,
  IAdvSubprojects,
  IAdvProjectCard,
  ICompletedOrders,
  ICompletedOrdersResponse,
  ICreateDate,
  IFile,
  IOrderReportInfo,
  IProjectReports,
  IPostChannel,
  ENUM_MANAGER_PROJECT_STATUS,
  ENUM_ADV_MY_PROJECT_STATUS,
  ENUM_AGENCY_PROJECT_STATUS,
  ISavedProjects,
} from "@entities/project";
import {
  ADV_ORDERS,
  ADV_PROJECT_REPORTS,
  ADV_PROJECTS,
  ADV_TARIFF_ORDERS,
  ADV_TARIFF_PROJECTS,
  authApi,
  CART_SHORT,
  CREATE_PROJECT_AMOUNT,
  CREATE_PROJECT_DATES,
  CREATE_PROJECT_NAME,
  MANAGER_ORDERS,
  POST_ORDER,
  VIEWS_ADVERTISER,
  VIEWS_MANAGER,
} from "@shared/api";
import { INTERSECTION_ELEMENTS } from "@shared/config";
import { mapCompletedOrders } from "../lib";
import { ENUM_LANGUAGES_NUM } from "@shared/languages";
import { CART, CART_MANAGER, CART_PUB, CART_PUB_SHORT } from "@shared/api";

export interface ICreatePostReq {
  project_id: string;
  post_type: PostTypesNum;
  comment?: string;
  files?: IFile[];
}

export interface ICreateUniquePostReq {
  project_id: string;
  comment?: string;
  files?: IFile[];
  orders: string[];
}

export interface getProjectsCardReq {
  language?: ENUM_LANGUAGES_NUM;
  page: number;
  status:
    | ENUM_ADV_MANAGER_PROJECT_STATUS
    | ENUM_ADV_MY_PROJECT_STATUS
    | ENUM_MANAGER_PROJECT_STATUS
    | ENUM_AGENCY_PROJECT_STATUS
    | string;
  elements_on_page?: number;
  date_sort?: dateSortingTypes;
  search_string?: string;
  project_id?: string;
}

export interface getSavedProjectsCardReq {
  page: number;
  elements_on_page?: number;
}

export interface getProjectSubcardReq {
  project_id: string;
  language: ENUM_LANGUAGES_NUM;
  page: number;
  elements_on_page?: number;
}

export interface getProjectOrdersRes {
  page: number;
  elements: number;
  orders: IPostChannel[];
}

export const advProjectsAPI = authApi.injectEndpoints({
  endpoints: (build) => ({
    createCart: build.mutation<{ project_id: string }, void>({
      query: () => ({
        url: `/order/`,
        method: "POST",
      }),
    }),
    getUploadLink: build.mutation<
      { file_name: string; url: string },
      { extension: string; content_type: number }
    >({
      query: (params) => ({
        url: `/file/upload_link`,
        method: "GET",
        params: params,
      }),
    }),
    getFileLink: build.mutation<{ url: string }, { filename: string }>({
      query: (params) => ({
        url: `/file/read_link`,
        method: "GET",
        params: params,
      }),
    }),

    projectName: build.mutation<
      { success: boolean },
      { project_id: string; name: string }
    >({
      query: (params) => ({
        url: `/order/project-name`,
        method: "POST",
        params: params,
      }),
    }),
    getProjectName: build.query<{ name: string }, { project_id: string }>({
      query: (params) => ({
        url: `/order/project-name`,
        method: "GET",
        params: params,
      }),
      providesTags: [CREATE_PROJECT_NAME],
      keepUnusedDataFor: 0,
    }),
    createPost: build.mutation<{ success: boolean }, ICreatePostReq>({
      query: (body) => ({
        url: `/order/post`,
        method: "POST",
        body: body,
      }),
      invalidatesTags: [POST_ORDER],
    }),
    createUniquePost: build.mutation<
      { success: boolean },
      ICreateUniquePostReq
    >({
      query: (body) => ({
        url: `/tariff/order/post-per-order`,
        method: "POST",
        body: body,
      }),
    }),
    projectOrders: build.query<getProjectOrdersRes, getProjectSubcardReq>({
      query: (params) => ({
        url: `/order/datetime`,
        method: "GET",
        params: params,
      }),
      transformResponse: (response: getProjectOrdersRes) => {
        const sortOrders = response?.orders?.sort((a, b) => {
          if (a.platform !== b.platform) {
            return a.platform - b.platform;
          }
          return a.post_type - b.post_type;
        });
        return {
          ...response,
          orders: sortOrders,
        };
      },
      providesTags: [CREATE_PROJECT_DATES],
      keepUnusedDataFor: 0,
    }),
    createOrderDates: build.mutation<{ success: boolean }, ICreateDate>({
      query: (body) => ({
        url: `/order/dates`,
        method: "POST",
        body: body,
      }),
    }),
    // Формат одного заказа неоплаченного проекта; даты, пост и время не меняются
    changeOrderFormat: build.mutation<
      { success: boolean },
      { order_id: string; format: number }
    >({
      query: (body) => ({
        url: `/order/format`,
        method: "PUT",
        body: body,
      }),
      // Заказы (format_unavailable) и сумма проекта пересчитываются на бэке.
      // RTK Query инвалидирует теги и при ошибке с телом (400) — там ничего не
      // поменялось, экран обновляет сама фича, если нужно
      invalidatesTags: (_result, error) =>
        error
          ? []
          : [CREATE_PROJECT_DATES, CREATE_PROJECT_AMOUNT, ADV_PROJECTS],
    }),
    getProjectAmount: build.query<{ amount: number }, { project_id: string }>({
      query: (params) => ({
        url: `/order/project/amount`,
        method: "GET",
        params,
      }),
      providesTags: [CREATE_PROJECT_AMOUNT],
      keepUnusedDataFor: 0,
    }),
    acceptOrder: build.mutation<{ success: boolean }, { order_id: string }>({
      query: (params) => ({
        url: `/order/advertiser/accept`,
        method: "PUT",
        params: params,
      }),
      invalidatesTags: [
        VIEWS_ADVERTISER,
        VIEWS_MANAGER,
        ADV_ORDERS,
        MANAGER_ORDERS,
      ],
    }),
    rejectOrder: build.mutation<
      { success: boolean },
      { order_id: string; comment: string; theme: string }
    >({
      query: (params) => ({
        url: `/order/advertiser/reject`,
        method: "PUT",
        params: params,
      }),
      invalidatesTags: [
        VIEWS_ADVERTISER,
        VIEWS_MANAGER,
        ADV_ORDERS,
        MANAGER_ORDERS,
      ],
    }),
    orderReportInfo: build.mutation<IOrderReportInfo, { project_id: string }>({
      query: (params) => ({
        url: `/order/advertiser/report`,
        method: "GET",
        params: params,
      }),
    }),
    requestCompletedReport: build.mutation<void, { project_id: string }>({
      query: ({ project_id }) => ({
        url: `/report/orders-completed/request`,
        method: "POST",
        params: { project_id },
      }),
      invalidatesTags: (_result, _error, { project_id }) => [
        { type: ADV_PROJECT_REPORTS, id: project_id },
        ADV_PROJECTS,
      ],
    }),
    getProjectReports: build.query<IProjectReports, { project_id: string }>({
      query: ({ project_id }) => ({
        url: `/report/${project_id}/reports`,
        method: "GET",
      }),
      providesTags: (_result, _error, { project_id }) => [
        { type: ADV_PROJECT_REPORTS, id: project_id },
      ],
    }),
    getCompletedOrders: build.query<ICompletedOrders, { project_id: string }>({
      query: ({ project_id }) => ({
        url: `/report/${project_id}/completed-orders`,
        method: "GET",
      }),
      // Маппер собирает точки графиков (часы, накопленные просмотры, прирост)
      transformResponse: (response: ICompletedOrdersResponse) =>
        mapCompletedOrders(response),
      providesTags: [ADV_ORDERS, ADV_TARIFF_ORDERS],
    }),
    /**
     * Один проект для страницы проекта: тот же список, но отдельный кэш —
     * без merge/serializeQueryArgs, чтобы не перетирать кэш списка проектов
     */
    getAdvProjectById: build.query<
      IAdvProjectCard | null,
      Omit<getProjectsCardReq, "page" | "elements_on_page"> & {
        project_id: string;
      }
    >({
      query: (body) => ({
        url: `/order/project/get/advertiser`,
        method: `POST`,
        body: { ...body, page: 1, elements_on_page: 1 },
      }),
      transformResponse: (response: IAdvProjects, _meta, arg) =>
        response?.projects?.find((p) => p.id === arg.project_id) ?? null,
      providesTags: [ADV_PROJECTS, ADV_ORDERS],
    }),
    getAdvManagerProjectById: build.query<
      IAdvProjectCard | null,
      Omit<getProjectsCardReq, "page" | "elements_on_page"> & {
        project_id: string;
      }
    >({
      query: (params) => ({
        url: `/tariff/advertiser`,
        method: "GET",
        params: { ...params, page: 1, elements_on_page: 1 },
      }),
      transformResponse: (response: IAdvProjects, _meta, arg) =>
        response?.projects?.find((p) => p.id === arg.project_id) ?? null,
      providesTags: [ADV_TARIFF_PROJECTS, ADV_TARIFF_ORDERS],
    }),
    getAdvProjects: build.query<
      IAdvProjects,
      getProjectsCardReq & { __isWebsocket?: boolean }
    >({
      query: (BodyParams) => ({
        url: `/order/project/get/advertiser`,
        method: `POST`,
        body: BodyParams,
      }),
      transformResponse: (response: IAdvProjects, meta, arg) => {
        return {
          ...response,
          status: arg?.status,
          isLast:
            response?.elements ===
              response?.projects?.length +
                (response?.page - 1) * INTERSECTION_ELEMENTS.ADV_PROJECTS ||
            response?.projects?.length === 0,
        };
      },
      serializeQueryArgs: ({ endpointName, queryArgs }) => {
        const { language, date_sort, status } = queryArgs;
        return `${endpointName}/${language}/${date_sort}/${status}`;
      },
      merge: (currentCache, newItems, arg) => {
        const newProjectsMap = new Map(newItems.projects.map((p) => [p.id, p]));

        // Обновляем старые элементы, если есть новые с тем же id
        const updatedOldProjects =
          currentCache?.projects?.map((old) =>
            newProjectsMap.has(old.id) ? newProjectsMap.get(old.id)! : old,
          ) || [];

        // Убираем уже обновленные ID из новых, чтобы они не дублировались
        const newIds = new Set(updatedOldProjects.map((p) => p.id));
        const onlyNewProjects = newItems.projects.filter(
          (p) => !newIds.has(p.id),
        );

        if (arg.arg.__isWebsocket) {
          return {
            ...currentCache,
            projects: [...onlyNewProjects, ...updatedOldProjects],
          };
        } else if (arg.arg.page === 1) {
          return {
            ...newItems,
          };
        }

        return {
          ...newItems,
          projects: [...updatedOldProjects, ...onlyNewProjects],
        };
      },
      forceRefetch({ currentArg, previousArg }) {
        return currentArg !== previousArg;
      },
      providesTags: [ADV_PROJECTS],
    }),
    getAdvSavedProjects: build.query<
      ISavedProjects,
      getSavedProjectsCardReq & { __isWebsocket?: boolean }
    >({
      query: (params) => ({
        url: `/order/projects/saved`,
        method: `GET`,
        params: params,
      }),
      transformResponse: (response: ISavedProjects) => {
        return {
          ...response,
          isLast:
            response?.elements ===
              response?.projects?.length +
                (response?.page - 1) * INTERSECTION_ELEMENTS.ADV_PROJECTS ||
            response?.projects?.length === 0,
        };
      },
      serializeQueryArgs: ({ endpointName }) => {
        return `${endpointName}`;
      },
      merge: (currentCache, newItems, arg) => {
        const newProjectsMap = new Map(newItems.projects.map((p) => [p.id, p]));

        // Обновляем старые элементы, если есть новые с тем же id
        const updatedOldProjects =
          currentCache?.projects?.map((old) =>
            newProjectsMap.has(old.id) ? newProjectsMap.get(old.id)! : old,
          ) || [];

        // Убираем уже обновленные ID из новых, чтобы они не дублировались
        const newIds = new Set(updatedOldProjects.map((p) => p.id));
        const onlyNewProjects = newItems.projects.filter(
          (p) => !newIds.has(p.id),
        );

        if (arg.arg.__isWebsocket) {
          return {
            ...currentCache,
            projects: [...onlyNewProjects, ...updatedOldProjects],
          };
        } else if (arg.arg.page === 1) {
          return {
            ...newItems,
          };
        }

        return {
          ...newItems,
          projects: [...updatedOldProjects, ...onlyNewProjects],
        };
      },
      forceRefetch({ currentArg, previousArg }) {
        return currentArg !== previousArg;
      },
      providesTags: [ADV_PROJECTS],
    }),
    getAdvSubprojects: build.query<IAdvSubprojects, getProjectSubcardReq>({
      query: (BodyParams) => ({
        url: `/order/project/orders`,
        method: `POST`,
        body: BodyParams,
      }),
      providesTags: [ADV_ORDERS],
    }),
    getAdvManagerSubprojects: build.query<
      IAdvSubprojects,
      getProjectSubcardReq
    >({
      query: (params) => ({
        url: `/tariff/order`,
        method: `GET`,
        params: params,
      }),
      providesTags: [ADV_TARIFF_ORDERS],
    }),

    approveAdvManagerProject: build.mutation<
      { success: boolean },
      { project_id: string }
    >({
      query: (params) => ({
        url: `/tariff/project/approve`,
        method: "PUT",
        params: params,
      }),
      invalidatesTags: [ADV_TARIFF_PROJECTS],
    }),

    saveAdvProject: build.mutation<
      { success: boolean },
      { project_id: string }
    >({
      query: (params) => ({
        url: `/order/project/save`,
        method: "PUT",
        params: params,
      }),
      invalidatesTags: [
        ADV_PROJECTS,
        CART,
        CART_PUB,
        CART_PUB_SHORT,
        CART_SHORT,
        CART_MANAGER,
      ],
    }),

    copyAdvProject: build.mutation<
      { success: boolean },
      { project_id: string }
    >({
      query: ({ project_id }) => ({
        url: `/order/project/${project_id}/copy`,
        method: "POST",
      }),
      invalidatesTags: [ADV_PROJECTS],
    }),

    deleteSavedProject: build.mutation<
      { success: boolean },
      { project_id: string }
    >({
      query: (params) => ({
        url: `/order/project/saved/delete`,
        method: "DELETE",
        params: params,
      }),
      invalidatesTags: [ADV_PROJECTS],
      async onQueryStarted({ project_id }, { dispatch, queryFulfilled }) {
        // Оптимистично обновляем кеш - удаляем проект из всех кешированных запросов
        const patchResult = dispatch(
          advProjectsAPI.util.updateQueryData(
            "getAdvSavedProjects",
            { page: 1 } as getSavedProjectsCardReq,
            (draft) => {
              if (draft?.projects) {
                const originalLength = draft.projects.length;
                draft.projects = draft.projects.filter(
                  (p) => p.id !== project_id,
                );
                if (draft.projects.length < originalLength) {
                  draft.elements = Math.max(0, draft.elements - 1);
                }
              }
            },
          ),
        );

        try {
          await queryFulfilled;
          // Инвалидируем теги для обновления всех активных запросов
          dispatch(advProjectsAPI.util.invalidateTags([ADV_PROJECTS]));
        } catch {
          patchResult.undo();
        }
      },
    }),

    getAdvManagerProjects: build.query<
      IAdvManagerProjectsDev | IAdvProjects | any,
      getProjectsCardReq & { __isWebsocket?: boolean }
    >({
      query: ({ __isWebsocket, ...params }) => ({
        url: `/tariff/advertiser`,
        method: "GET",
        params: params,
      }),
      transformResponse: (
        response: IAdvManagerProjectsDev | IAdvProjects,
        meta,
        arg,
      ) => {
        return {
          ...response,
          status: arg?.status,
          isLast:
            response?.elements ===
              response?.projects?.length +
                (response?.page - 1) * INTERSECTION_ELEMENTS.ADV_PROJECTS ||
            response?.projects?.length === 0,
        };
      },
      serializeQueryArgs: ({ endpointName, queryArgs }) => {
        const { language, date_sort, status } = queryArgs;
        return `${endpointName}/${language}/${date_sort}/${status}`;
      },
      merge: (
        currentCache: IAdvManagerProjectsDev | IAdvProjects,
        newItems: IAdvManagerProjectsDev | IAdvProjects,
        arg,
      ) => {
        const newProjectsMap = new Map(
          newItems?.projects?.map((p) => [p?.id, p]),
        );

        // Обновляем старые элементы, если есть новые с тем же id
        const updatedOldProjects =
          currentCache?.projects?.map((old) =>
            newProjectsMap?.has(old?.id) ? newProjectsMap?.get(old?.id)! : old,
          ) || [];

        // Убираем уже обновленные ID из новых, чтобы они не дублировались
        const newIds = new Set(updatedOldProjects?.map((p) => p.id));
        const onlyNewProjects = newItems?.projects?.filter(
          (p) => !newIds.has(p?.id),
        );

        if (arg.arg.__isWebsocket) {
          return {
            ...currentCache,
            projects: [...onlyNewProjects, ...updatedOldProjects],
          };
        } else if (arg.arg.page === 1) {
          return {
            ...newItems,
          };
        }

        return {
          ...newItems,
          projects: [...updatedOldProjects, ...onlyNewProjects],
        };
      },
      forceRefetch({ currentArg, previousArg }) {
        return currentArg !== previousArg;
      },
      providesTags: [ADV_TARIFF_PROJECTS],
    }),
  }),
});

export const {
  useCreateCartMutation,
  useGetUploadLinkMutation,
  useGetFileLinkMutation,
  useProjectOrdersQuery,
  useProjectNameMutation,
  useCreatePostMutation,
  useCreateUniquePostMutation,
  useCreateOrderDatesMutation,
  useChangeOrderFormatMutation,
  useGetProjectAmountQuery,
  useAcceptOrderMutation,
  useApproveAdvManagerProjectMutation,
  useSaveAdvProjectMutation,
  useCopyAdvProjectMutation,
  useRejectOrderMutation,
  useGetAdvProjectsQuery,
  useGetAdvSavedProjectsQuery,
  useDeleteSavedProjectMutation,
  useGetAdvSubprojectsQuery,
  useLazyGetAdvSubprojectsQuery,
  useGetAdvManagerProjectsQuery,
  useGetAdvManagerSubprojectsQuery,
  useOrderReportInfoMutation,
  useRequestCompletedReportMutation,
  useGetProjectReportsQuery,
  useGetProjectNameQuery,
  useGetCompletedOrdersQuery,
  useGetAdvProjectByIdQuery,
  useGetAdvManagerProjectByIdQuery,
} = advProjectsAPI;
