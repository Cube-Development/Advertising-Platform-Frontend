import {
  ENUM_ROLES,
  IEmailData,
  IEventsData,
  IPasswordData,
  IProfileData,
  ISetTeamMemberPermissionsRequest,
  ITeamMember,
  ITeamMembersResponse,
  IUser,
  IUserData,
} from "@entities/user";
import { authApi } from "@shared/api/blogix/authApi";
import { baseApi } from "@shared/api/blogix/baseApi";
import { USER_DATA, USER_ME, USER_TEAM } from "@shared/api/tags";
import { ENUM_LANGUAGES_NUM } from "@shared/languages";

type RegisterReq = {
  email: string;
  password: string;
  is_active: boolean;
  is_superuser: boolean;
  is_verified: boolean;
  role: ENUM_ROLES;
  language: ENUM_LANGUAGES_NUM;
  code: number;
};
type GetUserRes = IUser;

type RegisterRes = IUser;

type LoginReq = {
  username: string;
  password: string;
};

export const authorizationAPI = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<string, LoginReq>({
      query: (BodyParams) => {
        const urlEncodedBody = new URLSearchParams({
          username: BodyParams.username,
          password: BodyParams.password,
        });
        return {
          url: `/auth/jwt/login`,
          method: `POST`,
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: urlEncodedBody.toString(),
          credentials: "include",
        };
      },
    }),
    getCodeForRegistration: build.mutation<void, { email: string }>({
      query: (params) => ({
        url: `/auth/send-registration-code`,
        method: `POST`,
        params,
      }),
    }),
    // verifyEmail: build.mutation<void, { email: string; code: number }>({
    //   query: (body) => ({
    //     url: `/auth/verify`,
    //     method: `POST`,
    //     body,
    //   }),
    // }),
    register: build.mutation<RegisterRes, RegisterReq>({
      query: (BodyParams) => ({
        url: `/auth/register`,
        method: `POST`,
        body: BodyParams,
      }),
    }),
    getCodeForForgotPassword: build.mutation<void, { email: string }>({
      query: (body) => ({
        url: `/auth/forgot-password`,
        method: `POST`,
        body,
      }),
    }),
    resetPassword: build.mutation<
      void,
      {
        email: string;
        code: number;
        password: string;
      }
    >({
      query: (body) => ({
        url: `/auth/reset-password`,
        method: `POST`,
        body,
      }),
    }),
    googleAuthorize: build.query<
      { authorization_url: string },
      { role: ENUM_ROLES }
    >({
      query: ({ role }) => ({
        url: `/auth/google/authorize`,
        method: "GET",
        params: { role },
        credentials: "include",
      }),
    }),
    googleCallback: build.query<
      string,
      { code?: string; state?: string; error?: string }
    >({
      query: (params) => ({
        url: `/auth/google/callback`,
        method: "GET",
        params,
        credentials: "include",
      }),
    }),
  }),
});
export const {
  useLoginMutation,
  useGetCodeForRegistrationMutation,
  // useVerifyEmailMutation,
  useRegisterMutation,
  useGetCodeForForgotPasswordMutation,
  useResetPasswordMutation,
  useLazyGoogleAuthorizeQuery,
  useLazyGoogleCallbackQuery,
} = authorizationAPI;

export const userAPI = authApi.injectEndpoints({
  endpoints: (build) => ({
    logout: build.mutation<void, void>({
      query: (BodyParams) => ({
        url: `/auth/jwt/logout`,
        method: `POST`,
        body: BodyParams,
      }),
    }),
    getUser: build.mutation<GetUserRes, void>({
      query: () => ({
        url: `/users/me`,
        method: `GET`,
      }),
    }),
    getUserQuery: build.query<GetUserRes, void>({
      query: () => ({
        url: `/users/me`,
        method: `GET`,
      }),
      providesTags: [USER_ME],
    }),
    // Дочерние текущего пользователя; у дочернего и без команды — пусто
    getTeam: build.query<ITeamMember[], void>({
      query: () => ({
        url: `/users/team`,
        method: `GET`,
      }),
      transformResponse: (response: ITeamMembersResponse) =>
        response?.members ?? [],
      providesTags: [USER_TEAM],
    }),
    setTeamMemberPermissions: build.mutation<
      ITeamMember,
      ISetTeamMemberPermissionsRequest
    >({
      query: ({ member_id, permissions }) => ({
        url: `/users/team/${member_id}/permissions`,
        method: `PUT`,
        body: { permissions },
      }),
      invalidatesTags: [USER_TEAM],
    }),

    getProfile: build.query<IProfileData, void>({
      query: () => ({
        url: `/auth/user`,
        method: `GET`,
      }),
      providesTags: [USER_DATA],
    }),
    editProfile: build.mutation<{ success: boolean }, IUserData | IEventsData>({
      query: (BodyParams) => ({
        url: `/auth/user/additional`,
        method: `PUT`,
        body: BodyParams,
      }),
    }),
    editPassword: build.mutation<{ success: boolean }, IPasswordData>({
      query: (BodyParams) => ({
        url: `/auth/replace-password`,
        method: `PUT`,
        body: BodyParams,
      }),
    }),
    editEmailRequest: build.mutation<{ success: boolean }, IEmailData>({
      query: (BodyParams) => ({
        url: `/auth/change/email/request`,
        method: `POST`,
        body: BodyParams,
      }),
    }),
    editEmailAccept: build.mutation<{ success: boolean }, { code: number }>({
      query: (BodyParams) => ({
        url: `/auth/change/email/accept`,
        method: `POST`,
        body: BodyParams,
      }),
      invalidatesTags: [USER_DATA],
    }),
    updateRole: build.mutation<void, { role: ENUM_ROLES }>({
      query: (params) => ({
        url: `/users/role`,
        method: `PATCH`,
        params,
      }),
    }),
    changeLanguage: build.mutation<void, { language: ENUM_LANGUAGES_NUM }>({
      query: (params) => ({
        url: `/auth/language`,
        method: `POST`,
        params,
      }),
    }),
  }),
});

export const {
  useLogoutMutation,
  useGetUserMutation,
  useGetUserQueryQuery,
  useGetTeamQuery,
  useSetTeamMemberPermissionsMutation,
  useUpdateRoleMutation,
  useChangeLanguageMutation,
  useGetProfileQuery,
  useEditProfileMutation,
  useEditPasswordMutation,
  useEditEmailRequestMutation,
  useEditEmailAcceptMutation,
} = userAPI;
