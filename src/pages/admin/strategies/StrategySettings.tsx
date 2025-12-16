import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Copy,
  RefreshCcw,
  Check,
  ArrowLeft,
  Settings2,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import {
  initializeSettings,
  updateWebhook,
  updateRisk,
  updateSizing,
} from "../../../slices/strategySettingsSlice";
import { RootState } from "../../../store";

const StrategySettings: React.FC = () => {
  const { id } = useParams();
  const dispatch = useDispatch();

  const settings = useSelector(
    (state: RootState) => state.strategySettings.settings[id!]
  );

  const [copied, setCopied] = useState(false);

  // REQUIRED: initialize settings if not present
  useEffect(() => {
    if (id) dispatch(initializeSettings(id));
  }, [id, dispatch]);

  if (!settings) return null;

  // -------------------------------
  // COPY FUNCTION
  // -------------------------------
  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  // -------------------------------
  // WEBHOOK UPDATE HANDLER
  // -------------------------------
  const updateWebhookField = (field: string, value: any) => {
    dispatch(
      updateWebhook({
        strategyId: id!,
        webhook: {
          ...settings.webhook,
          [field]: value,
        },
      })
    );
  };

  // -------------------------------
  // RISK UPDATE HANDLER
  // -------------------------------
  const updateRiskField = (field: string, value: any) => {
    dispatch(
      updateRisk({
        strategyId: id!,
        risk: {
          ...settings.risk,
          [field]: value,
        },
      })
    );
  };

  // -------------------------------
  // SIZING UPDATE HANDLER
  // -------------------------------
  const updateSizingField = (field: string, value: any) => {
    dispatch(
      updateSizing({
        strategyId: id!,
        sizing: {
          ...settings.sizing,
          [field]: value,
        },
      })
    );
  };

  // -------------------------------
  // RESET SETTINGS
  // -------------------------------
  const resetAll = () => {
    dispatch(initializeSettings(id!));
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100 flex items-center gap-2">
            <Settings2 size={20} className="text-emerald-400" />
            Strategy Settings
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Configure webhook, risk limits, and position sizing rules.
          </p>
        </div>
      </div>

      {/* GRID WRAPPER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ---------------------------------------- */}
        {/* PANEL 1 — TRADINGVIEW WEBHOOK SETTINGS  */}
        {/* ---------------------------------------- */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 space-y-5">
          <h3 className="text-lg font-semibold text-slate-200">
            TradingView Webhook
          </h3>

          {/* ENABLED */}
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.webhook.enabled}
              onChange={(e) => updateWebhookField("enabled", e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-900"
            />
            <span className="text-slate-300 text-sm">Enable Webhooks</span>
          </label>

          {/* URL */}
          <div>
            <label className="text-xs text-slate-400">Webhook URL</label>
            <div className="flex items-center gap-2 mt-1">
              <input
                value={settings.webhook.url}
                onChange={(e) => updateWebhookField("url", e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm"
              />
              <button
                onClick={() => copyText(settings.webhook.url)}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
              >
                {copied ? (
                  <Check size={16} className="text-emerald-400" />
                ) : (
                  <Copy size={16} className="text-slate-300" />
                )}
              </button>
            </div>
          </div>

          {/* SECRET */}
          <div>
            <label className="text-xs text-slate-400">Secret Key</label>
            <div className="flex items-center gap-2 mt-1">
              <input
                value={settings.webhook.secret}
                onChange={(e) => updateWebhookField("secret", e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm"
              />
              <button
                onClick={() =>
                  updateWebhookField(
                    "secret",
                    Math.random().toString(36).substring(2, 12)
                  )
                }
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
              >
                <RefreshCcw size={16} className="text-slate-300" />
              </button>
            </div>
          </div>

          {/* Example JSON */}
          <div>
            <label className="text-xs text-slate-400">Example Payload</label>
            <pre className="bg-slate-950 border border-slate-800 p-3 rounded-lg text-xs text-slate-400 overflow-x-auto mt-1">
{`{
  "strategy_id": "${id}",
  "type": "buy",
  "symbol": "EURUSD",
  "price": "{{close}}",
  "secret": "${settings.webhook.secret}"
}`}
            </pre>
          </div>
        </div>

        {/* ---------------------------------------- */}
        {/* PANEL 2 — RISK MANAGEMENT SETTINGS       */}
        {/* ---------------------------------------- */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 space-y-5">
          <h3 className="text-lg font-semibold text-slate-200">
            Risk Management
          </h3>

          {/* TRADES PER DAY */}
          <div>
            <label className="text-xs text-slate-400">
              Max Trades Per Day
            </label>
            <input
              type="number"
              value={settings.risk.maxTradesPerDay}
              onChange={(e) =>
                updateRiskField("maxTradesPerDay", Number(e.target.value))
              }
              className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 mt-1 text-sm"
            />
          </div>

          {/* MAX LOSS */}
          <div>
            <label className="text-xs text-slate-400">
              Max Loss Per Day (%)
            </label>
            <input
              type="number"
              value={settings.risk.maxLossPerDay}
              onChange={(e) =>
                updateRiskField("maxLossPerDay", Number(e.target.value))
              }
              className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 mt-1 text-sm"
            />
          </div>

          {/* SL / TP */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400">Default SL (%)</label>
              <input
                type="number"
                value={settings.risk.defaultSL}
                onChange={(e) =>
                  updateRiskField("defaultSL", Number(e.target.value))
                }
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 mt-1 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400">Default TP (%)</label>
              <input
                type="number"
                value={settings.risk.defaultTP}
                onChange={(e) =>
                  updateRiskField("defaultTP", Number(e.target.value))
                }
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 mt-1 text-sm"
              />
            </div>
          </div>

          {/* ORDER TYPE CHECKBOXES */}
          <div className="space-y-2">
            <label className="text-xs text-slate-400">Allowed Order Types</label>

            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={settings.risk.allowMarketOrders}
                onChange={(e) =>
                  updateRiskField("allowMarketOrders", e.target.checked)
                }
              />
              Market Orders
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={settings.risk.allowLimitOrders}
                onChange={(e) =>
                  updateRiskField("allowLimitOrders", e.target.checked)
                }
              />
              Limit Orders
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={settings.risk.allowStopOrders}
                onChange={(e) =>
                  updateRiskField("allowStopOrders", e.target.checked)
                }
              />
              Stop Orders
            </label>
          </div>
        </div>

        {/* ---------------------------------------- */}
        {/* PANEL 3 — POSITION SIZING SETTINGS       */}
        {/* ---------------------------------------- */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 space-y-5 lg:col-span-2">
          <h3 className="text-lg font-semibold text-slate-200">
            Position Sizing
          </h3>

          {/* MODE SELECT */}
          <div>
            <label className="text-xs text-slate-400">Mode</label>
            <select
              value={settings.sizing.mode}
              onChange={(e) => updateSizingField("mode", e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 text-sm mt-1"
            >
              <option value="fixed">Fixed Lot</option>
              <option value="percent">Percent of Balance</option>
              <option value="atr">ATR Based</option>
            </select>
          </div>

          {/* CONDITIONAL INPUTS BASED ON MODE */}
          {settings.sizing.mode === "fixed" && (
            <div>
              <label className="text-xs text-slate-400">Fixed Lot Size</label>
              <input
                type="number"
                value={settings.sizing.fixedLot}
                onChange={(e) =>
                  updateSizingField("fixedLot", Number(e.target.value))
                }
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 text-sm mt-1"
              />
            </div>
          )}

          {settings.sizing.mode === "percent" && (
            <div>
              <label className="text-xs text-slate-400">Percent of Balance (%)</label>
              <input
                type="number"
                value={settings.sizing.percentOfBalance}
                onChange={(e) =>
                  updateSizingField("percentOfBalance", Number(e.target.value))
                }
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 text-sm mt-1"
              />
            </div>
          )}

          {settings.sizing.mode === "atr" && (
            <div>
              <label className="text-xs text-slate-400">ATR Multiplier</label>
              <input
                type="number"
                value={settings.sizing.atrMultiplier}
                onChange={(e) =>
                  updateSizingField("atrMultiplier", Number(e.target.value))
                }
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 text-sm mt-1"
              />
            </div>
          )}
        </div>

      </div>

      {/* ---------------------------------------- */}
      {/* SAVE + RESET BUTTONS                    */}
      {/* ---------------------------------------- */}
      <div className="flex justify-end gap-3 pt-4">
        <button
          onClick={resetAll}
          className="px-4 py-2 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600"
        >
          Reset
        </button>

        <button
          onClick={() => console.log("Settings saved", settings)}
          className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
};

export default StrategySettings;
