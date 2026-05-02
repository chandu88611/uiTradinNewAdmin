import { baseApi } from "./baseApi";

export interface ApiResponse<T> {
  message: string;
  data: T;
}

// ======================
// ADMIN USERS
// ======================

export interface AdminUser {
  id: number;
  email: string;
  name?: string | null;
  isAdmin?: boolean;
  roles?: string[];

  referralCode?: string | null;
  referredByUserId?: number | null;
  level1ReferralCount?: number;
  level2ReferralCount?: number;

  createdAt?: string;
  updatedAt?: string;

  [key: string]: any;
}

export interface AdminUsersQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export interface AdminUsersResponse {
  users?: AdminUser[];
  rows?: AdminUser[];
  count?: number;
  total?: number;
  page?: number;
  limit?: number;
  [key: string]: any;
}

export interface ReferralTreeNode {
  id: number;
  name?: string | null;
  email?: string | null;
  referralCode?: string | null;
  level?: number;
  children?: ReferralTreeNode[];
  referrals?: ReferralTreeNode[];
  [key: string]: any;
}

export interface UpdateAdminStatusPayload {
  isAdmin: boolean;
}

// ======================
// ADMIN SUBSCRIPTIONS
// ======================

export type SubscriptionStatusV2 =
  | "trialing"
  | "active"
  | "past_due"
  | "liquidate_only"
  | "paused"
  | "canceled"
  | "expired"
  | string;

export interface MiniUser {
  id: number;
  name?: string | null;
  email?: string | null;
}

export interface MiniPlan {
  id: number;
  name?: string | null;
  planCode?: string | null;
  planTypeCode?: string | null;
  marketCode?: string | null;
  interval?: string | null;
}

export interface UserSubscriptionRow {
  id: number;
  userId: number;
  planId: number;

  status?: string;
  statusV2?: SubscriptionStatusV2 | null;

  executionEnabled?: boolean;
  isWebhookEnabled?: boolean;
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

  [key: string]: any;
}

export interface AdminSubscriptionsQuery {
  offset?: number;
  limit?: number;
  search?: string;
  status?: string;
  statusV2?: SubscriptionStatusV2;
  executionEnabled?: boolean;
  isWebhookEnabled?: boolean;
  planId?: number;
  userId?: number;
}

export interface UpdateSubscriptionWebhookPayload {
  subscriptionId: number;
  isWebhookEnabled: boolean;
}

// ======================
// ADMIN WITHDRAWALS
// ======================

export type WithdrawalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "processing"
  | "processed"
  | "failed"
  | string;

export interface AdminWithdrawal {
  id: number;
  userId?: number;
  amount?: number;
  amountInr?: number;
  status?: WithdrawalStatus;
  notes?: string | null;

  user?: MiniUser;

  createdAt?: string;
  updatedAt?: string;

  [key: string]: any;
}

export interface AdminWithdrawalsQuery {
  offset?: number;
  limit?: number;
  page?: number;
  search?: string;
  status?: WithdrawalStatus;
}

export interface WithdrawalActionPayload {
  notes?: string;
}

export interface WithdrawalSettingsPayload {
  minWithdrawalAmountInr: number;
}

export interface WithdrawalSettings {
  minWithdrawalAmountInr: number;
  [key: string]: any;
}

// ======================
// STRATEGY CONTROL
// ======================

export interface StrategyActionResponse {
  id?: number;
  isEnabled?: boolean;
  enabled?: boolean;
  [key: string]: any;
}

export interface UpdateStrategyInstanceVolumePayload {
  volume: number;
}

// ======================
// ADMIN STRATEGY TRADE SCHEDULE
// ======================

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface StrategyTradeScheduleWindow {
  id?: string;
  label?: string;
  daysOfWeek: DayOfWeek[];
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  isEnabled: boolean;
}

export interface AdminStrategyTradeSchedule {
  isEnabled: boolean;
  timezone: string;
  windows: StrategyTradeScheduleWindow[];
  updatedAt?: string;
}

export type UpdateAdminStrategyTradeSchedulePayload =
  AdminStrategyTradeSchedule;

// ======================
// SUPPORT TICKETS
// ======================

export type SupportTicketPriority = "low" | "medium" | "high" | "urgent" | string;
export type SupportTicketCategory =
  | "billing"
  | "technical"
  | "account"
  | "trading"
  | "general"
  | string;

export interface SupportTicket {
  id: number;
  subject: string;
  message?: string;
  category?: SupportTicketCategory;
  priority?: SupportTicketPriority;
  status?: string;
  userId?: number;
  user?: MiniUser;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

export interface SupportTicketsQuery {
  page?: number;
  limit?: number;
  offset?: number;
  search?: string;
  status?: string;
  priority?: SupportTicketPriority;
  category?: SupportTicketCategory;
}

export interface CreateSupportTicketPayload {
  subject: string;
  message: string;
  category?: SupportTicketCategory;
  priority?: SupportTicketPriority;
}

export interface AddSupportTicketMessagePayload {
  message: string;
}

// ======================
// ADMIN PANEL API
// ======================

export const adminPanelApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ---------------- ADMIN USERS ----------------

    adminGetUsers: builder.query<
      ApiResponse<AdminUsersResponse | AdminUser[] | [AdminUser[], number]>,
      AdminUsersQuery | void
    >({
      query: (params) => ({
        url: "/user",
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["AdminUser"],
    }),

    adminGetUserReferralTree: builder.query<
      ApiResponse<ReferralTreeNode>,
      number
    >({
      query: (userId) => ({
        url: `/user/${userId}/referral`,
        method: "GET",
      }),
      providesTags: (_result, _error, userId) => [
        { type: "AdminUser", id: userId },
      ],
    }),

    adminUpdateUserAdminStatus: builder.mutation<
      ApiResponse<AdminUser>,
      { userId: number; body: UpdateAdminStatusPayload }
    >({
      query: ({ userId, body }) => ({
        url: `/user/${userId}/admin`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, arg) => [
        "AdminUser",
        { type: "AdminUser", id: arg.userId },
      ],
    }),

    // ---------------- ADMIN SUBSCRIPTIONS ----------------

    adminGetSubscriptions: builder.query<
      ApiResponse<UserSubscriptionRow[] | [UserSubscriptionRow[], number]>,
      AdminSubscriptionsQuery | void
    >({
      query: (params) => ({
        url: "/admin/subscription/all",
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["UserSubscription"],
    }),

    adminGetUserSubscriptions: builder.query<
      ApiResponse<UserSubscriptionRow[]>,
      number
    >({
      query: (userId) => ({
        url: `/admin/subscription/user/${userId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, userId) => [
        "UserSubscription",
        { type: "AdminUser", id: userId },
      ],
    }),

    adminUpdateSubscriptionWebhook: builder.mutation<
      ApiResponse<UserSubscriptionRow>,
      UpdateSubscriptionWebhookPayload
    >({
      query: (body) => ({
        url: "/admin/subscription/update-webhook",
        method: "POST",
        body,
      }),
      invalidatesTags: ["UserSubscription"],
    }),

    // ---------------- ADMIN WITHDRAWALS ----------------

    adminGetWithdrawals: builder.query<
      ApiResponse<AdminWithdrawal[] | [AdminWithdrawal[], number]>,
      AdminWithdrawalsQuery | void
    >({
      query: (params) => ({
        url: "/billing/admin/withdrawals",
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["AdminWithdrawal"],
    }),

    adminApproveWithdrawal: builder.mutation<
      ApiResponse<AdminWithdrawal>,
      { withdrawalId: number; body?: WithdrawalActionPayload }
    >({
      query: ({ withdrawalId, body }) => ({
        url: `/billing/admin/withdrawals/${withdrawalId}/approve`,
        method: "PATCH",
        body: body ?? {},
      }),
      invalidatesTags: ["AdminWithdrawal", "WithdrawalSettings"],
    }),

    adminRejectWithdrawal: builder.mutation<
      ApiResponse<AdminWithdrawal>,
      { withdrawalId: number; body?: WithdrawalActionPayload }
    >({
      query: ({ withdrawalId, body }) => ({
        url: `/billing/admin/withdrawals/${withdrawalId}/reject`,
        method: "PATCH",
        body: body ?? {},
      }),
      invalidatesTags: ["AdminWithdrawal", "WithdrawalSettings"],
    }),

    adminUpdateWithdrawalSettings: builder.mutation<
      ApiResponse<WithdrawalSettings>,
      WithdrawalSettingsPayload
    >({
      query: (body) => ({
        url: "/billing/admin/withdrawal-settings",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["WithdrawalSettings"],
    }),

    // ---------------- STRATEGY CONTROL ----------------

    adminEnableStrategy: builder.mutation<
      ApiResponse<StrategyActionResponse>,
      number
    >({
      query: (strategyId) => ({
        url: `/strategy/${strategyId}/enable`,
        method: "PATCH",
      }),
      invalidatesTags: ["Strategy"],
    }),

    adminDisableStrategy: builder.mutation<
      ApiResponse<StrategyActionResponse>,
      number
    >({
      query: (strategyId) => ({
        url: `/strategy/${strategyId}/disable`,
        method: "PATCH",
      }),
      invalidatesTags: ["Strategy"],
    }),

    adminEnableStrategyInstance: builder.mutation<
      ApiResponse<StrategyActionResponse>,
      number
    >({
      query: (instanceId) => ({
        url: `/strategy/instance/${instanceId}/enable`,
        method: "PATCH",
      }),
      invalidatesTags: ["Strategy"],
    }),

    adminDisableStrategyInstance: builder.mutation<
      ApiResponse<StrategyActionResponse>,
      number
    >({
      query: (instanceId) => ({
        url: `/strategy/instance/${instanceId}/disable`,
        method: "PATCH",
      }),
      invalidatesTags: ["Strategy"],
    }),

    adminUpdateStrategyInstanceVolume: builder.mutation<
      ApiResponse<StrategyActionResponse>,
      { instanceId: number; body: UpdateStrategyInstanceVolumePayload }
    >({
      query: ({ instanceId, body }) => ({
        url: `/strategy/instance/${instanceId}/volume`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Strategy"],
    }),

    // ---------------- ADMIN STRATEGY TRADE SCHEDULE ----------------

    adminGetStrategyTradeSchedule: builder.query<
      ApiResponse<AdminStrategyTradeSchedule>,
      void
    >({
      query: () => ({
        url: "/user/admin/strategy-trade-schedule",
        method: "GET",
      }),
      providesTags: ["AdminStrategyTradeSchedule"],
    }),

    adminUpdateStrategyTradeSchedule: builder.mutation<
      ApiResponse<AdminStrategyTradeSchedule>,
      UpdateAdminStrategyTradeSchedulePayload
    >({
      query: (body) => ({
        url: "/user/admin/strategy-trade-schedule",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminStrategyTradeSchedule"],
    }),

    // ---------------- SUPPORT TICKETS ----------------

    getSupportTickets: builder.query<
      ApiResponse<SupportTicket[] | [SupportTicket[], number]>,
      SupportTicketsQuery | void
    >({
      query: (params) => ({
        url: "/support/tickets",
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["SupportTicket"],
    }),

    getSupportTicketById: builder.query<ApiResponse<SupportTicket>, number>({
      query: (ticketId) => ({
        url: `/support/tickets/${ticketId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [
        { type: "SupportTicket", id },
      ],
    }),

    createSupportTicket: builder.mutation<
      ApiResponse<SupportTicket>,
      CreateSupportTicketPayload
    >({
      query: (body) => ({
        url: "/support/tickets",
        method: "POST",
        body,
      }),
      invalidatesTags: ["SupportTicket"],
    }),

    addSupportTicketMessage: builder.mutation<
      ApiResponse<SupportTicket>,
      { ticketId: number; body: AddSupportTicketMessagePayload }
    >({
      query: ({ ticketId, body }) => ({
        url: `/support/tickets/${ticketId}/messages`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, arg) => [
        "SupportTicket",
        { type: "SupportTicket", id: arg.ticketId },
      ],
    }),
  }),
});

export const {
  // users
  useAdminGetUsersQuery,
  useAdminGetUserReferralTreeQuery,
  useAdminUpdateUserAdminStatusMutation,

  // subscriptions
  useAdminGetSubscriptionsQuery,
  useAdminGetUserSubscriptionsQuery,
  useAdminUpdateSubscriptionWebhookMutation,

  // withdrawals
  useAdminGetWithdrawalsQuery,
  useAdminApproveWithdrawalMutation,
  useAdminRejectWithdrawalMutation,
  useAdminUpdateWithdrawalSettingsMutation,

  // strategy
  useAdminEnableStrategyMutation,
  useAdminDisableStrategyMutation,
  useAdminEnableStrategyInstanceMutation,
  useAdminDisableStrategyInstanceMutation,
  useAdminUpdateStrategyInstanceVolumeMutation,

  // strategy trade schedule
  useAdminGetStrategyTradeScheduleQuery,
  useAdminUpdateStrategyTradeScheduleMutation,

  // support
  useGetSupportTicketsQuery,
  useGetSupportTicketByIdQuery,
  useCreateSupportTicketMutation,
  useAddSupportTicketMessageMutation,
} = adminPanelApi;