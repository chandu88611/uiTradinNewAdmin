import { baseApi } from "./baseApi";

export type AdminStrategyTradeStatus =
  | "received"
  | "blocked"
  | "fanned_out"
  | "no_signals"
  | "close_requested"
  | string;

export interface AdminStrategyTrade {
  id: number | string;
  strategyId?: number | string;
  planId?: number | string;
  status?: AdminStrategyTradeStatus;

  symbol?: string;
  side?: string;
  action?: string;
  price?: number | string;
  quantity?: number | string;
  volume?: number | string;

  payload?: any;
  requestPayload?: any;
  responsePayload?: any;
  error?: string | null;
  reason?: string | null;

  createdAt?: string;
  updatedAt?: string;
  closedAt?: string;

  [key: string]: any;
}

export interface AdminStrategyTradesQuery {
  strategyId?: number | string;
  planId?: number | string;
  status?: AdminStrategyTradeStatus;
  from?: string;
  to?: string;
  start?: number;
  count?: number;
}

export interface AdminStrategyTradesResponse {
  message?: string;
  data: AdminStrategyTrade[];
  total?: number;
  count?: number;
  start?: number;
  raw?: any;
}

export interface ApiMessageResponse<T = any> {
  message?: string;
  data?: T;
  [key: string]: any;
}

const buildQuery = (params: Record<string, any>): string => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    searchParams.set(key, String(value));
  });

  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
};

const normalizeTrade = (trade: any): AdminStrategyTrade => {
  return {
    ...trade,
    id:
      trade?.id ??
      trade?.adminStrategyTradeId ??
      trade?.admin_strategy_trade_id ??
      trade?.strategyTradeId,
    strategyId:
      trade?.strategyId ??
      trade?.strategy_id ??
      trade?.strategy?.id ??
      trade?.payload?.strategyId,
    planId:
      trade?.planId ??
      trade?.plan_id ??
      trade?.plan?.id ??
      trade?.payload?.planId,
    symbol: trade?.symbol ?? trade?.payload?.symbol ?? trade?.requestPayload?.symbol,
    side:
      trade?.side ??
      trade?.action ??
      trade?.payload?.side ??
      trade?.payload?.action ??
      trade?.requestPayload?.side,
  };
};

const normalizeListResponse = (response: any): AdminStrategyTradesResponse => {
  const source = response?.data ?? response;

  const rows = Array.isArray(source)
    ? source
    : Array.isArray(source?.rows)
      ? source.rows
      : Array.isArray(source?.items)
        ? source.items
        : Array.isArray(source?.trades)
          ? source.trades
          : Array.isArray(source?.data)
            ? source.data
            : [];

  return {
    message: response?.message ?? source?.message,
    data: rows.map(normalizeTrade),
    total: source?.total ?? response?.total,
    count: source?.count ?? rows.length,
    start: source?.start ?? response?.start,
    raw: response,
  };
};

const normalizeSingleResponse = (response: any): AdminStrategyTrade => {
  const source = response?.data ?? response?.trade ?? response;
  return normalizeTrade(source);
};

export const adminStrategyTradeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /trade/admin/strategy-trades?strategyId=4&planId=12&status=fanned_out&start=0&count=20
    getAdminStrategyTrades: builder.query<
      AdminStrategyTradesResponse,
      AdminStrategyTradesQuery
    >({
      query: ({
        strategyId,
        planId,
        status,
        from,
        to,
        start = 0,
        count = 20,
      }) => ({
        url: `/trade/admin/strategy-trades${buildQuery({
          strategyId,
          planId,
          status,
          from,
          to,
          start,
          count,
        })}`,
        method: "GET",
      }),
      transformResponse: normalizeListResponse,
      providesTags: ["AdminStrategyTrade"],
    }),

    // GET /trade/admin/strategy-trades/:adminStrategyTradeId
    getAdminStrategyTradeById: builder.query<AdminStrategyTrade, string | number>({
      query: (adminStrategyTradeId) => ({
        url: `/trade/admin/strategy-trades/${adminStrategyTradeId}`,
        method: "GET",
      }),
      transformResponse: normalizeSingleResponse,
      providesTags: (_result, _error, id) => [
        { type: "AdminStrategyTrade", id },
      ],
    }),

    // POST /trade/admin/strategy-trades/:adminStrategyTradeId/close
    closeAdminStrategyTrade: builder.mutation<
      ApiMessageResponse,
      string | number
    >({
      query: (adminStrategyTradeId) => ({
        url: `/trade/admin/strategy-trades/${adminStrategyTradeId}/close`,
        method: "POST",
      }),
      invalidatesTags: ["AdminStrategyTrade"],
    }),
  }),

  overrideExisting: false,
});

export const {
  useGetAdminStrategyTradesQuery,
  useLazyGetAdminStrategyTradesQuery,
  useGetAdminStrategyTradeByIdQuery,
  useLazyGetAdminStrategyTradeByIdQuery,
  useCloseAdminStrategyTradeMutation,
} = adminStrategyTradeApi;