import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type WebhookConfig = {
  enabled: boolean;
  url: string;
  secret: string;
};

export type RiskConfig = {
  maxTradesPerDay: number;
  maxLossPerDay: number;
  defaultSL: number;
  defaultTP: number;
  allowMarketOrders: boolean;
  allowLimitOrders: boolean;
  allowStopOrders: boolean;
};

export type PositionSizingConfig = {
  mode: "fixed" | "percent" | "atr";
  fixedLot: number;
  percentOfBalance: number;
  atrMultiplier: number;
};

export type StrategySettings = {
  strategyId: string;
  webhook: WebhookConfig;
  risk: RiskConfig;
  sizing: PositionSizingConfig;
};

// Dummy initial template
const defaultSettings: StrategySettings = {
  strategyId: "",
  webhook: {
    enabled: true,
    url: "",
    secret: "",
  },
  risk: {
    maxTradesPerDay: 5,
    maxLossPerDay: 3,
    defaultSL: 1.0,
    defaultTP: 1.5,
    allowMarketOrders: true,
    allowLimitOrders: true,
    allowStopOrders: true,
  },
  sizing: {
    mode: "fixed",
    fixedLot: 0.1,
    percentOfBalance: 2,
    atrMultiplier: 1.5,
  },
};

interface SliceState {
  settings: { [strategyId: string]: StrategySettings };
}

const initialState: SliceState = {
  settings: {},
};

const strategySettingsSlice = createSlice({
  name: "strategySettings",
  initialState,
  reducers: {
    initializeSettings: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      if (!state.settings[id]) {
        state.settings[id] = {
          ...defaultSettings,
          strategyId: id,
          webhook: {
            enabled: true,
            url: `${window.location.origin}/webhook/${id}`,
            secret: Math.random().toString(36).substring(2, 12),
          },
        };
      }
    },

    updateWebhook: (
      state,
      action: PayloadAction<{ strategyId: string; webhook: WebhookConfig }>
    ) => {
      state.settings[action.payload.strategyId].webhook =
        action.payload.webhook;
    },

    updateRisk: (
      state,
      action: PayloadAction<{ strategyId: string; risk: RiskConfig }>
    ) => {
      state.settings[action.payload.strategyId].risk = action.payload.risk;
    },

    updateSizing: (
      state,
      action: PayloadAction<{ strategyId: string; sizing: PositionSizingConfig }>
    ) => {
      state.settings[action.payload.strategyId].sizing = action.payload.sizing;
    },
  },
});

export const {
  initializeSettings,
  updateWebhook,
  updateRisk,
  updateSizing,
} = strategySettingsSlice.actions;

export default strategySettingsSlice.reducer;
