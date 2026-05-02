import { baseApi } from "./baseApi";

export type PlanTypeCode = "BASIC" | "PREMIUM" | "ULTRA" | string;
export type MarketCode = "FOREX" | "CRYPTO" | "INDIA" | string;
export type BillingInterval = "monthly" | "yearly" | "lifetime" | string;

export interface PlanPricing {
  priceInr?: number;
  currency?: string;
  interval?: BillingInterval;
  isFree?: boolean;
}

export interface PlanLimits {
  maxConnectedAccounts?: number;
  maxDailyTrades?: number;
  maxActiveStrategies?: number;
  maxLotPerTrade?: number | string | null;
  [key: string]: any;
}

export type PlanFeatures = Record<string, any>;

export interface SubscriptionPlan {
  id: number;
  name: string;
  description?: string | null;
  isActive?: boolean;

  planTypeCode?: PlanTypeCode;
  marketCode?: MarketCode;

  pricing?: PlanPricing | null;
  limits?: PlanLimits | null;
  features?: PlanFeatures | null;
  metadata?: Record<string, any> | null;

  strategyId?: number | null;

  webhookToken?: string | null;

  createdAt?: string;
  updatedAt?: string;

  // keep backward compatibility if backend returns old fields also
  planCode?: string;
  priceCents?: number;
  currency?: string;
  interval?: BillingInterval;
  category?: string;
  executionFlow?: string;
  featureFlags?: Record<string, any> | null;
}

export interface PlansQuery {
  chunkSize?: number;
  initialOffset?: number;
  searchParam?: string;
  planTypeCode?: PlanTypeCode;
  marketCode?: MarketCode;
  isActive?: boolean;
}

export interface CreatePlanPayload {
  name: string;
  description?: string | null;
  isActive?: boolean;

  metadata?: Record<string, any> | null;

  planTypeCode: PlanTypeCode;
  marketCode: MarketCode;

  pricing: PlanPricing;
  limits?: PlanLimits;
  features?: PlanFeatures;

  strategyId?: number | null;
}

export interface UpdatePlanPayload {
  name?: string;
  description?: string | null;
  isActive?: boolean;

  metadata?: Record<string, any> | null;

  planTypeCode?: PlanTypeCode;
  marketCode?: MarketCode;

  pricing?: Partial<PlanPricing>;
  limits?: Partial<PlanLimits>;
  features?: PlanFeatures;

  strategyId?: number | null;
}

export interface ApiResponse<T> {
  message: string;
  data: T;
}

export interface PlanWebhookTokenResponse {
  webhookToken: string;
  token?: string;
}

export const subscriptionPlanApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ADMIN: list all plans
    adminGetPlans: builder.query<
      ApiResponse<SubscriptionPlan[] | [SubscriptionPlan[], number]>,
      PlansQuery | void
    >({
      query: (params) => ({
        url: "/admin/plans/subscription-plan/all",
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["SubscriptionPlan"],
    }),

    // PUBLIC/APP: active plans list
    listActivePlans: builder.query<
      ApiResponse<SubscriptionPlan[] | [SubscriptionPlan[], number]>,
      PlansQuery | void
    >({
      query: (params) => ({
        url: "/admin/plans/subscription-plan/list",
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["SubscriptionPlan"],
    }),

    // ADMIN: get single plan
    adminGetPlan: builder.query<ApiResponse<SubscriptionPlan>, number>({
      query: (planId) => ({
        url: `/admin/plans/subscription-plan/${planId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [
        { type: "SubscriptionPlan", id },
      ],
    }),

    // ADMIN: create plan
    adminCreatePlan: builder.mutation<
      ApiResponse<SubscriptionPlan>,
      CreatePlanPayload
    >({
      query: (body) => ({
        url: "/admin/plans/subscription-plan",
        method: "POST",
        body,
      }),
      invalidatesTags: ["SubscriptionPlan"],
    }),

    // ADMIN: update plan
    adminUpdatePlan: builder.mutation<
      ApiResponse<SubscriptionPlan>,
      { planId: number; body: UpdatePlanPayload }
    >({
      query: ({ planId, body }) => ({
        url: `/admin/plans/subscription-plan/${planId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, arg) => [
        "SubscriptionPlan",
        { type: "SubscriptionPlan", id: arg.planId },
      ],
    }),

    // ADMIN: soft delete/deactivate plan
    adminDeletePlan: builder.mutation<ApiResponse<unknown>, number>({
      query: (planId) => ({
        url: `/admin/plans/subscription-plan/${planId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["SubscriptionPlan"],
    }),

    // ADMIN: get plan webhook token
    adminGetPlanWebhookToken: builder.query<
      ApiResponse<PlanWebhookTokenResponse>,
      number
    >({
      query: (planId) => ({
        url: `/admin/plans/subscription-plan/${planId}/webhook-token`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [
        { type: "SubscriptionPlan", id },
      ],
    }),

    // ADMIN: rotate plan webhook token
    adminRotatePlanWebhookToken: builder.mutation<
      ApiResponse<PlanWebhookTokenResponse>,
      number
    >({
      query: (planId) => ({
        url: `/admin/plans/subscription-plan/${planId}/webhook-token/rotate`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        "SubscriptionPlan",
        { type: "SubscriptionPlan", id },
      ],
    }),
  }),
});

export const {
  useAdminGetPlansQuery,
  useListActivePlansQuery,
  useAdminGetPlanQuery,
  useAdminCreatePlanMutation,
  useAdminUpdatePlanMutation,
  useAdminDeletePlanMutation,
  useAdminGetPlanWebhookTokenQuery,
  useAdminRotatePlanWebhookTokenMutation,
} = subscriptionPlanApi;