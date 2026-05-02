import { baseApi } from "./baseApi";

export interface User {
  id: number | string;
  email: string;
  name?: string;
  isAdmin?: boolean;
  [key: string]: any;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  user: User;
}

export interface ProfileResponse {
  user?: User;
  data?: User;
  message?: string;
}

export interface GenericResponse {
  message: string;
}

export const isAdminUser = (user?: User | null): boolean => {
  return user?.isAdmin === true;
};

const normalizeProfileResponse = (response: ProfileResponse | User): User => {
  const maybeResponse = response as ProfileResponse;

  if (maybeResponse.user) return maybeResponse.user;
  if (maybeResponse.data) return maybeResponse.data;

  return response as User;
};

export const userApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginPayload>({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
      }),
      invalidatesTags: ["User"],
    }),

    getProfile: builder.query<User, void>({
      query: () => ({
        url: "/auth/me",
        method: "GET",
      }),
      transformResponse: (response: ProfileResponse | User): User => {
        return normalizeProfileResponse(response);
      },
      providesTags: ["User"],
    }),

    logout: builder.mutation<GenericResponse, void>({
      query: () => ({
        url: "/auth/revoke",
        method: "POST",
      }),
      invalidatesTags: ["User"],
    }),
  }),

  overrideExisting: false,
});

export const {
  useLoginMutation,
  useGetProfileQuery,
  useLazyGetProfileQuery,
  useLogoutMutation,
} = userApi;