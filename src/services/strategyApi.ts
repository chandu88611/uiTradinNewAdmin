import { baseApi } from "./baseApi";

export interface ApiResponse<T> {
  message: string;
  data: T;
}

export interface StrategyActionResponse {
  id?: number;
  strategyId?: number;
  isEnabled?: boolean;
  enabled?: boolean;
  message?: string;
  [key: string]: any;
}

export interface UpdateStrategyInstanceVolumePayload {
  volume: number;
}

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface StrategyTradeScheduleWindow {
  id: string;
  label?: string;
  daysOfWeek: DayOfWeek[];
  startTime: string; // HH:mm - no trades from
  endTime: string; // HH:mm - no trades until
  isEnabled: boolean;
}

export interface AdminStrategyTradeSchedule {
  isEnabled: boolean;
  timezone: string;
  windows: StrategyTradeScheduleWindow[];
  updatedAt?: string;
}

export interface UpdateAdminStrategyTradeSchedulePayload {
  isEnabled: boolean;
  timezone: string;
  windows: StrategyTradeScheduleWindow[];
}

export const strategyApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    adminEnableStrategy: builder.mutation<
      ApiResponse<StrategyActionResponse>,
      number | string
    >({
      query: (strategyId) => ({
        url: `/strategy/${strategyId}/enable`,
        method: "PATCH",
      }),
      invalidatesTags: ["Strategy", "SubscriptionPlan"],
    }),

    adminDisableStrategy: builder.mutation<
      ApiResponse<StrategyActionResponse>,
      number | string
    >({
      query: (strategyId) => ({
        url: `/strategy/${strategyId}/disable`,
        method: "PATCH",
      }),
      invalidatesTags: ["Strategy", "SubscriptionPlan"],
    }),

    adminEnableStrategyInstance: builder.mutation<
      ApiResponse<StrategyActionResponse>,
      number | string
    >({
      query: (instanceId) => ({
        url: `/strategy/instance/${instanceId}/enable`,
        method: "PATCH",
      }),
      invalidatesTags: ["Strategy", "SubscriptionPlan"],
    }),

    adminDisableStrategyInstance: builder.mutation<
      ApiResponse<StrategyActionResponse>,
      number | string
    >({
      query: (instanceId) => ({
        url: `/strategy/instance/${instanceId}/disable`,
        method: "PATCH",
      }),
      invalidatesTags: ["Strategy", "SubscriptionPlan"],
    }),

    adminUpdateStrategyInstanceVolume: builder.mutation<
      ApiResponse<StrategyActionResponse>,
      { instanceId: number | string; body: UpdateStrategyInstanceVolumePayload }
    >({
      query: ({ instanceId, body }) => ({
        url: `/strategy/instance/${instanceId}/volume`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Strategy", "SubscriptionPlan"],
    }),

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
  }),
});

export const {
  useAdminEnableStrategyMutation,
  useAdminDisableStrategyMutation,
  useAdminEnableStrategyInstanceMutation,
  useAdminDisableStrategyInstanceMutation,
  useAdminUpdateStrategyInstanceVolumeMutation,
  useAdminGetStrategyTradeScheduleQuery,
  useAdminUpdateStrategyTradeScheduleMutation,
} = strategyApi;