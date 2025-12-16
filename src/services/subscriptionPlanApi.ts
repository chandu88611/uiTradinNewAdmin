// src/store/services/subscriptionPlanApi.ts
import { baseApi } from "./baseApi"; // your existing RTK baseApi

export type MarketCategory = "FOREX" | "CRYPTO" | "INDIA";
export type ExecutionFlow = "PINE_CONNECTOR" | "MANAGED" | "API";
export type BillingInterval = "monthly" | "yearly" | "lifetime";

export interface SubscriptionPlan {
  id: number;
  planCode: string;
  name: string;
  description: string | null;

  priceCents: number;
  currency: string;
  interval: BillingInterval;

  category: MarketCategory;
  executionFlow: ExecutionFlow;

  maxActiveStrategies: number;
  maxConnectedAccounts: number;
  maxDailyTrades: number | null;
  maxLotPerTrade: string | null;

  featureFlags: Record<string, any> | null;
  isActive: boolean;

  metadata: Record<string, any> | null;

  createdAt: string;
  updatedAt: string;
}

export interface PlansQuery {
  chunkSize?: number;
  initialOffset?: number;
  searchParam?: string;
  category?: MarketCategory;
  executionFlow?: ExecutionFlow;
  isActive?: boolean;
}

export interface CreatePlanPayload {
  planCode: string;
  name: string;
  description?: string | null;

  priceCents: number;
  currency?: string;
  interval: BillingInterval;

  category: MarketCategory;
  executionFlow: ExecutionFlow;

  maxActiveStrategies?: number;
  maxConnectedAccounts?: number;
  maxDailyTrades?: number | null;
  maxLotPerTrade?: number | null;

  featureFlags?: Record<string, any> | null;
  isActive?: boolean;
  metadata?: Record<string, any> | null;
}

export interface UpdatePlanPayload extends Partial<CreatePlanPayload> {}

export const subscriptionPlanApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ADMIN: list plans (paginated)
    adminGetPlans: builder.query<
      { message: string; data: [SubscriptionPlan[], number] },
      PlansQuery
    >({
      query: (params) => ({
        url: "/admin/plans/subscription-plan/all",
        method: "GET",
        params,
      }),
      providesTags: ["SubscriptionPlan"],
    }),

    // ADMIN: get single
    adminGetPlan: builder.query<{ message: string; data: SubscriptionPlan }, number>({
      query: (planId) => `admin/plans/subscription-plan/${planId}`,
      providesTags: (_r, _e, id) => [{ type: "SubscriptionPlan", id }],
    }),

    // ADMIN: create
    adminCreatePlan: builder.mutation<{ message: string; data: SubscriptionPlan }, CreatePlanPayload>({
      query: (body) => ({
        url: "admin/plans/subscription-plan",
        method: "POST",
        body,
      }),
      invalidatesTags: ["SubscriptionPlan"],
    }),

    // ADMIN: update
    adminUpdatePlan: builder.mutation<{ message: string }, { planId: number; body: UpdatePlanPayload }>({
      query: ({ planId, body }) => ({
        url: `admin/plans/subscription-plan/${planId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, arg) => ["SubscriptionPlan", { type: "SubscriptionPlan", id: arg.planId }],
    }),

    // ADMIN: delete (soft -> deactivate)
    adminDeletePlan: builder.mutation<{ message: string }, number>({
      query: (planId) => ({
        url: `admin/plans/subscription-plan/${planId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["SubscriptionPlan"],
    }),

    // PUBLIC: active list
    listActivePlans: builder.query<{ message: string; data: SubscriptionPlan[] }, { category?: MarketCategory; executionFlow?: ExecutionFlow } | void>({
      query: (params) => ({
        url: "admin/plans/subscription-plan/list",
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["SubscriptionPlan"],
    }),
  }),
});

export const {
  useAdminGetPlansQuery,
  useAdminGetPlanQuery,
  useAdminCreatePlanMutation,
  useAdminUpdatePlanMutation,
  useAdminDeletePlanMutation,
  useListActivePlansQuery,
} = subscriptionPlanApi;
