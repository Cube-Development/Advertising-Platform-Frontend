import { platformTypesNum } from "@entities/platform";
import { CATALOG, authApi, baseApi } from "@shared/api";
import { INTERSECTION_ELEMENTS } from "@shared/config";
import { ENUM_LANGUAGES_NUM } from "@shared/languages";
import { sortingFilter } from "../config";
import {
  ICatalogCards,
  IRecommendCards,
  ITargetAudienceCard,
  IThreadData,
} from "../types";

export interface getCatalogReq {
  user_id?: string;
  guest_id?: string;
  project_id?: string;
  language: ENUM_LANGUAGES_NUM;
  page: number;
  elements_on_page: number;
  filter: ICatalogFilter;
  sort?: sortingFilter;
  search_string?: string | string[];
}

export interface ICatalogFilter {
  platform?: platformTypesNum;
  business?: number[];
  age?: number[];
  male?: number;
  female?: number;
  language?: number[];
  region?: number[];
  /**
   * id форматов размещения (`/content/channel/formats` той же платформы):
   * канал должен иметь все. Только для `/sample/`, `null` бэкенд отвергает 422
   */
  format?: number[];
}

export interface getAIParametersReq {
  prompt: string;
  thread_id?: string;
}

export interface getTAParametersReq {
  category: number[];
  region: number[];
  language: number[];
}

export interface getRecommendChannels {
  language: ENUM_LANGUAGES_NUM;
  channels: string[];
}

export const catalogAPI = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCatalog: build.query<ICatalogCards, getCatalogReq>({
      query: (BodyParams) => ({
        url: "/sample/public",
        method: "POST",
        body: BodyParams,
      }),
      transformResponse: (response: ICatalogCards) => {
        return {
          ...response,
          isLast: response?.channels?.length < INTERSECTION_ELEMENTS.CATALOG,
          haveMore:
            response?.elements >
            response?.channels?.length +
              (response?.page - 1) * INTERSECTION_ELEMENTS.CATALOG,
        };
      },
      serializeQueryArgs: ({ queryArgs, endpointName }) => {
        return `${endpointName}(${queryArgs.filter?.platform})`;
      },
      merge: (currentCache, newItems, arg) => {
        if (arg.arg.page === 1) {
          return {
            ...newItems,
          };
        }
        if (
          currentCache.channels.length >=
          (arg.arg.page || 1) * INTERSECTION_ELEMENTS.CATALOG
        ) {
          return currentCache;
        }
        if (currentCache.page === newItems.page) {
          return currentCache;
        }
        return {
          ...newItems,
          channels: [...currentCache.channels, ...newItems.channels],
        };
      },
      forceRefetch({ currentArg, previousArg }) {
        return currentArg !== previousArg;
      },
      providesTags: [CATALOG],
    }),
    getRecommedChannels: build.query<IRecommendCards, getRecommendChannels>({
      query: (BodyParams) => ({
        url: "/sample/recommended",
        method: "POST",
        body: BodyParams,
      }),
    }),
    getAIParameters: build.query<IThreadData, getAIParametersReq>({
      query: (params) => ({
        url: "/sample/ai/parameters",
        method: "GET",
        params: params,
      }),
    }),
    getTAParameters: build.query<ITargetAudienceCard[], getTAParametersReq>({
      query: (BodyParams) => ({
        url: "/sample/target-audience",
        method: "POST",
        body: BodyParams,
      }),
      forceRefetch({ currentArg, previousArg }) {
        return JSON.stringify(currentArg) !== JSON.stringify(previousArg);
      },
    }),
  }),
});

export const catalogAuthAPI = authApi.injectEndpoints({
  endpoints: (build) => ({
    getAuthCatalog: build.query<ICatalogCards, getCatalogReq>({
      query: (BodyParams) => ({
        url: "/sample/",
        method: "POST",
        body: BodyParams,
      }),
      transformResponse: (response: ICatalogCards) => {
        return {
          ...response,
          isLast: response?.channels?.length < INTERSECTION_ELEMENTS.CATALOG,
          haveMore:
            response?.elements >
            response?.channels?.length +
              (response?.page - 1) * INTERSECTION_ELEMENTS.CATALOG,
        };
      },
      serializeQueryArgs: ({ queryArgs, endpointName }) => {
        return `${endpointName}(${queryArgs.filter?.platform})`;
      },
      merge: (currentCache, newItems, arg) => {
        if (arg.arg.page === 1) {
          return {
            ...newItems,
          };
        }
        if (
          currentCache.channels.length >=
          (arg.arg.page || 1) * INTERSECTION_ELEMENTS.CATALOG
        ) {
          return currentCache;
        }
        if (currentCache.page === newItems.page) {
          return currentCache;
        }
        return {
          ...newItems,
          channels: [...currentCache.channels, ...newItems.channels],
        };
      },
      forceRefetch({ currentArg, previousArg }) {
        return currentArg !== previousArg;
      },
      providesTags: [CATALOG],
    }),
  }),
});

export const {
  useGetCatalogQuery,
  useGetAIParametersQuery,
  useGetTAParametersQuery,
  useGetRecommedChannelsQuery,
} = catalogAPI;

export const { useGetAuthCatalogQuery } = catalogAuthAPI;
