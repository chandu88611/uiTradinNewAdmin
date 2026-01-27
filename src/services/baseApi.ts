import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl:   'https://backend.globalalgotrading.com/'
  }),
  tagTypes: ["SubscriptionPlan", "User", "Todos","UserSubscription","AdminSettings"]
,
  endpoints: () => ({})
})
