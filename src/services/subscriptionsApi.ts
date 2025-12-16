import { baseApi } from "./baseApi";

export type SubscriptionStatusV2 =
  | "trialing"
  | "active"
  | "past_due"
  | "liquidate_only"
  | "paused"
  | "canceled"
  | "expired";

export interface MiniUser {
  id: number;
  name?: string | null;
  email?: string | null;
}

export interface MiniPlan {
  id: number;
  name?: string | null;
  planCode?: string | null;
  interval?: string | null;
}

export interface UserSubscriptionRow {
  id: number;

  userId: number;
  planId: number;

  status?: string; // legacy
  statusV2?: SubscriptionStatusV2 | null;

  executionEnabled: boolean;

  webhookToken?: string | null;

  startDate?: string;
  endDate?: string | null;

  cancelAt?: string | null;
  canceledAt?: string | null;

  liquidateOnlyUntil?: string | null;

  createdAt?: string;
  updatedAt?: string;

  user?: MiniUser;
  plan?: MiniPlan;
}

export interface AdminSubscriptionsQuery {
  offset?: number;
  limit?: number;

  // optional filters (backend can support now or later)
  search?: string; // user name/email
  statusV2?: SubscriptionStatusV2;
  executionEnabled?: boolean;
  planId?: number;
  userId?: number;
}

export interface AdminCreateSubscriptionPayload {
  userId: number;
  planId: number;
  trialDays?: number;
  autoRenew?: boolean;

  // optional overrides if your backend supports:
  startDate?: string;
  endDate?: string;
}

export interface AdminUpdateStatusPayload {
  statusV2: SubscriptionStatusV2;
  liquidateOnlyUntil?: string;
}

export interface AdminToggleExecutionPayload {
  enabled: boolean;
}

export interface CancelPayload {
  cancelAtPeriodEnd: boolean;
}

export const subscriptionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // =========================
    // ADMIN
    // =========================

    adminGetSubscriptions: builder.query<
      { message: string; data: [UserSubscriptionRow[], number] },
      AdminSubscriptionsQuery
    >({
      query: (params) => ({
        url: "/admin/subscription/all",
        method: "GET",
        params,
      }),
      providesTags: ["UserSubscription"],
    }),

    adminGetUserSubscriptions: builder.query<
      { message: string; data: UserSubscriptionRow[] },
      number
    >({
      query: (userId) => ({
        url: `/admin/subscription/user/${userId}`,
        method: "GET",
      }),
      providesTags: ["UserSubscription"],
    }),

    adminCreateSubscription: builder.mutation<
      { message: string; data: UserSubscriptionRow },
      AdminCreateSubscriptionPayload
    >({
      query: (body) => ({
        url: "/admin/subscription",
        method: "POST",
        body,
      }),
      invalidatesTags: ["UserSubscription"],
    }),

    adminUpdateSubscriptionStatus: builder.mutation<
      { message: string; data: UserSubscriptionRow },
      { id: number; body: AdminUpdateStatusPayload }
    >({
      query: ({ id, body }) => ({
        url: `/admin/subscription/${id}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["UserSubscription"],
    }),

    adminToggleSubscriptionExecution: builder.mutation<
      { message: string; data: UserSubscriptionRow },
      { id: number; body: AdminToggleExecutionPayload }
    >({
      query: ({ id, body }) => ({
        url: `/admin/subscription/${id}/execution`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["UserSubscription"],
    }),

    adminRegenerateWebhookToken: builder.mutation<
      { message: string; data: UserSubscriptionRow },
      { id: number }
    >({
      query: ({ id }) => ({
        url: `/admin/subscription/${id}/regenerate-token`,
        method: "POST",
      }),
      invalidatesTags: ["UserSubscription"],
    }),

    // =========================
    // USER (for later)
    // =========================

    getMyCurrentSubscription: builder.query<
      { message: string; data: UserSubscriptionRow | null },
      void
    >({
      query: () => ({
        url: "/subscription/current",
        method: "GET",
      }),
      providesTags: ["UserSubscription"],
    }),

    subscribeToPlan: builder.mutation<
      { message: string; data: UserSubscriptionRow },
      { planId: number; trialDays?: number }
    >({
      query: (body) => ({
        url: "/subscription/subscribe",
        method: "POST",
        body,
      }),
      invalidatesTags: ["UserSubscription"],
    }),

    cancelMySubscription: builder.mutation<
      { message: string; data?: any },
      CancelPayload
    >({
      query: (body) => ({
        url: "/subscription/cancel",
        method: "POST",
        body,
      }),
      invalidatesTags: ["UserSubscription"],
    }),
  }),
});

export const {
  useAdminGetSubscriptionsQuery,
  useAdminGetUserSubscriptionsQuery,
  useAdminCreateSubscriptionMutation,
  useAdminUpdateSubscriptionStatusMutation,
  useAdminToggleSubscriptionExecutionMutation,
  useAdminRegenerateWebhookTokenMutation,

  useGetMyCurrentSubscriptionQuery,
  useSubscribeToPlanMutation,
  useCancelMySubscriptionMutation,
} = subscriptionApi;
