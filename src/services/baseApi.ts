import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl:   'https://backend.tradebro.io/',
    credentials: "include",

  }),
      
  tagTypes: ["SubscriptionPlan", "User", "Todos","UserSubscription","AdminSettings",

    "User",
  "AdminUser",
  "SubscriptionPlan",
  "UserSubscription",
  "AdminWithdrawal",
  "WithdrawalSettings",
  "Strategy",
  "AdminStrategyTradeSchedule",
  "SupportTicket",
  "AdminSettings",
  "AdminStrategyTrade"

  ]
,
  endpoints: () => ({})
})
