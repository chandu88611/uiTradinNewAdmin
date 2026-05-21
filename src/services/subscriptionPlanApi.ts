import { baseApi } from "./baseApi";

export type PlanTypeCode = "STRATEGY" | "BASIC" | "PREMIUM" | "ULTRA" | string;
export type MarketCode = "FOREX" | "CRYPTO" | "INDIAN" | string;
export type BillingInterval = "monthly" | "yearly" | "lifetime" | string;

export interface PlanType {
  id: string;
  code: string;
  name: string;
  createdAt?: string;
}

export interface Market {
  id: number;
  code: MarketCode;
  name: string;
  createdAt?: string;
}

export interface PlanPricing {
  id?: number;
  planId?: number;
  priceInr?: number;
  currency?: string;
  interval?: BillingInterval;
  isFree?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlanLimits {
  maxConnectedAccounts?: number;
  maxDailyTrades?: number;
  maxActiveStrategies?: number;
  maxLotPerTrade?: number | string | null;
  [key: string]: any;
}

export type PlanFeatures = Record<string, any>;

export interface PlanFeatureRow {
  id?: number;
  planId?: number;
  featureKey: string;
  featureValue: string;
  createdAt?: string;
}

export interface Strategy {
  id: string | number;
  strategyCode?: string;
  name: string;
  description?: string;
  category?: string;
  version?: number;
  defaultParams?: Record<string, any>;
  riskProfile?: string;
  capitalRequirement?: string;
  isActive?: boolean;
  isDeprecated?: boolean;
  isCopyable?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlanStrategy {
  id: string | number;
  planId: number;
  strategyId: string | number;
  createdAt?: string;
  strategy?: Strategy;
}

export interface SubscriptionPlan {
  id: number;
  planTypeId?: string;
  marketId?: number;

  name: string;
  description?: string | null;
  isActive?: boolean;

  metadata?: Record<string, any> | null;

  createdAt?: string;
  updatedAt?: string;

  planType?: PlanType | null;
  market?: Market | null;
  pricing?: PlanPricing | null;
  limits?: PlanLimits | null;

  features?: PlanFeatureRow[] | PlanFeatures | null;

  bundleItems?: any[];
  planStrategies?: PlanStrategy[];

  strategy?: {
    id: number | string;
    strategyCode?: string;
    name: string;
    isActive?: boolean;
  } | null;

  subscriberAlreadyHasPlan?: boolean;

  // Backward compatibility
  planTypeCode?: PlanTypeCode;
  marketCode?: MarketCode;
  strategyId?: number | string | null;
  webhookToken?: string | null;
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

  strategyId?: number | string | null;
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

  strategyId?: number | string | null;
}

export interface ApiResponse<T> {
  message: string;
  data: T;
  subscriberHasAnyActivePlan?: boolean;
  subscriberActivePlanIds?: number[];
}

export interface PlanWebhookTokenResponse {
  webhookToken: string;
  token?: string;
}

export const subscriptionPlanApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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

    adminGetPlan: builder.query<ApiResponse<SubscriptionPlan>, number>({
      query: (planId) => ({
        url: `/admin/plans/subscription-plan/${planId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [
        { type: "SubscriptionPlan", id },
      ],
    }),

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

    adminDeletePlan: builder.mutation<ApiResponse<unknown>, number>({
      query: (planId) => ({
        url: `/admin/plans/subscription-plan/${planId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["SubscriptionPlan"],
    }),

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