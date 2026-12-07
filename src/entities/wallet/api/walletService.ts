import {
  ICheckProjectPromocodeRequest,
  ICreateDeposit,
  ICreateDepositRequest,
  ICreateDepositResponse,
  ICreatePaymentRequest,
  ICreatePaymentResponse,
  ICreateSpending,
  ICreateWithdrawRequest,
  IGetBalance,
  IHistoryRequest,
  IHistoryResponse,
  IPromocodeDiscount,
  IWalletResponse,
  IWithdrawResponse,
} from "@entities/wallet";
import {
  ADV_ORDERS,
  ADV_PROJECTS,
  BALANCE,
  CART,
  CART_MANAGER,
  CART_PUB,
  CART_PUB_SHORT,
  CART_SHORT,
  TRANSACTION_HISTORY,
  USER_ME,
  authApi,
} from "@shared/api";
import { INTERSECTION_ELEMENTS } from "@shared/config";
import { buildHistoryQuery } from "../helpers/buildHistoryQuery";

export const walletAPI = authApi.injectEndpoints({
  endpoints: (build) => ({
    getBalance: build.query<IGetBalance, void>({
      query: () => ({
        url: `/wallet/balance`,
        method: "GET",
      }),
      providesTags: [BALANCE],
    }),
    getHistory: build.query<
      IHistoryResponse,
      IHistoryRequest & { __isWebsocket?: boolean }
    >({
      query: ({ __isWebsocket, ...params }) => ({
        url: `wallet/transaction/user/history?${buildHistoryQuery(params)}`,
        method: "POST",
      }),
      transformResponse: (response: IHistoryResponse) => {
        return {
          ...response,
          isLast:
            response?.elements ===
              response?.transactions?.length +
                (response?.page - 1) * INTERSECTION_ELEMENTS.HISTORY ||
            response?.transactions?.length === 0,
        };
      },
      serializeQueryArgs: ({ endpointName }) => {
        return endpointName;
      },
      merge: (currentCache, newItems, arg) => {
        const newIds = new Set(newItems.transactions.map((p) => p?.id));
        const filteredOld = currentCache?.transactions?.filter(
          (p) => !newIds.has(p?.id),
        );

        if (arg.arg.__isWebsocket) {
          return {
            ...currentCache,
            transactions: [...newItems.transactions, ...filteredOld],
          };
        } else if (arg.arg.page === 1 && !arg.arg.__isWebsocket) {
          return {
            ...newItems,
          };
        }
        return {
          ...newItems,
          transactions: [...filteredOld, ...newItems.transactions],
        };
      },
      forceRefetch({ currentArg, previousArg }) {
        return currentArg !== previousArg;
      },
      providesTags: [TRANSACTION_HISTORY],
    }),
    createPaymentProject: build.mutation<
      ICreatePaymentResponse,
      ICreatePaymentRequest
    >({
      query: (params) => ({
        url: `/wallet/payment/project`,
        method: "POST",
        params: params,
      }),
      invalidatesTags: [
        BALANCE,
        USER_ME,
        ADV_PROJECTS,
        ADV_ORDERS,
        CART,
        CART_PUB,
        CART_PUB_SHORT,
        CART_SHORT,
        CART_MANAGER,
      ],
    }),
    // Ничего не меняет: считает скидку по заказам проекта — ровно то, что спишется при оплате
    checkPaymentPromocode: build.mutation<
      IPromocodeDiscount,
      ICheckProjectPromocodeRequest
    >({
      query: (params) => ({
        url: `/wallet/payment/project/promocode`,
        method: "GET",
        params: params,
      }),
    }),
    createDepositRequest: build.mutation<
      ICreateDepositResponse,
      ICreateDepositRequest
    >({
      query: (params) => ({
        url: `/wallet/payment/deposit/request`,
        method: "POST",
        params: params,
      }),
    }),
    createDeposit: build.mutation<IWalletResponse, ICreateDeposit>({
      query: (params) => ({
        url: `/wallet/payment/deposit`,
        method: "POST",
        params: params,
      }),
      invalidatesTags: [BALANCE, USER_ME],
    }),
    createWithdraw: build.mutation<IWithdrawResponse, ICreateWithdrawRequest>({
      query: (params) => ({
        url: `/wallet/payment/withdrawal`,
        method: "POST",
        params: params,
      }),
      invalidatesTags: [BALANCE, USER_ME],
    }),
    createDepositPayme: build.mutation<string, ICreateSpending>({
      query: (params) => ({
        url: `/wallet/deposit/payme`,
        method: "POST",
        params: params,
      }),
      invalidatesTags: [BALANCE, USER_ME],
    }),
    createDepositClick: build.mutation<string, ICreateSpending>({
      query: (params) => ({
        url: `/wallet/deposit/click`,
        method: "POST",
        params: params,
      }),
      invalidatesTags: [BALANCE, USER_ME],
    }),
  }),
});

export const {
  useGetBalanceQuery,
  useGetHistoryQuery,
  useCreatePaymentProjectMutation,
  useCheckPaymentPromocodeMutation,
  useCreateDepositRequestMutation,
  useCreateDepositMutation,
  useCreateWithdrawMutation,
  useCreateDepositPaymeMutation,
  useCreateDepositClickMutation,
} = walletAPI;
