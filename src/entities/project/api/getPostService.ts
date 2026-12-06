import { platformTypesNum, PostTypesNum } from "@entities/platform";
import { authApi, POST_ORDER } from "@shared/api";
import { formatCommentForDisplay } from "../helpers/commonComment";
import { IFile } from "../types";

export interface IFileRes {
  id: string;
  content: string;
  url: string;
}

export interface GetPostRes {
  id: string;
  platform: platformTypesNum;
  comment?: string;
  // photo: string[];
  // video: string[];
  // files: string[];
  // buttons: IFileRes[];
  // text: string[];
  files: IFile[];
  post_type: PostTypesNum;
}

export const getPostAPI = authApi.injectEndpoints({
  endpoints: (build) => ({
    getPost: build.query<GetPostRes, { order_id: string }>({
      query: (params) => ({
        url: "/post/order",
        method: "GET",
        params: params,
      }),
      providesTags: [POST_ORDER],
      // Пост с бэка только показывается: служебную метку общего комментария
      // РК вырезаем здесь, дальше по приложению идёт готовый текст
      transformResponse: (res: GetPostRes) =>
        res?.comment
          ? { ...res, comment: formatCommentForDisplay(res.comment) }
          : res,
    }),
  }),
});

export const { useGetPostQuery } = getPostAPI;
