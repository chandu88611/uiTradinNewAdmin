/* =================================
   AdminPlanForm.tsx (v2 – proper)
   ================================= */

import React, { useEffect, useMemo } from "react";
import { Form, message } from "antd";
import { useNavigate, useParams } from "react-router-dom";
import { Save, ArrowLeft } from "lucide-react";

import {
  useAdminCreatePlanMutation,
  useAdminGetPlanQuery,
  useAdminUpdatePlanMutation,
} from "../../../services/subscriptionPlanApi";

type PlanType = "BASIC" | "PRO" | "ELITE" | "BUNDLE";
type MarketCode = "NSE" | "BSE" | "FOREX" | "CRYPTO";

type BillingCycle = "MONTHLY" | "YEARLY";

type V2Pricing = {
  billing_cycle: BillingCycle;
  currency: "INR";
  price_inr: number;
  is_free?: boolean;
  metadata?: Record<string, any>;
};

type V2Limits = {
  min_balance?: number | null;
  max_daily_trade?: number | null;
  max_lot_per_trade?: number | null;
  max_trades_per_week?: number | null;
  max_connected_accounts?: number | null;
  max_copy_following_accounts?: number | null;
  metadata?: Record<string, any>;
};

type V2Features = {
  copy_trading?: boolean;
  priority_support?: boolean;
  strategies_enabled?: boolean;
  alerts_source?: string; // "tradingview"
  max_accounts?: number | null;
};

type V2PlanPayload = {
  planCode: string;
  name: string;
  description?: string | null;
  plan_type: PlanType;
  is_active: boolean;

  included_markets: MarketCode[]; // we store codes (backend can map to IDs)
  pricing: V2Pricing[];
  limits: V2Limits;
  features: V2Features;

  metadata?: Record<string, any>;
};

const inputBase =
  "w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10 disabled:opacity-60 disabled:cursor-not-allowed";
const labelBase = "text-xs text-slate-400";
const panelBase =
  "bg-slate-900/40 border border-slate-800 rounded-xl p-6 space-y-5";

const MARKET_OPTIONS: { value: MarketCode; label: string }[] = [
  { value: "NSE", label: "NSE" },
  { value: "BSE", label: "BSE" },
  { value: "FOREX", label: "Forex" },
  { value: "CRYPTO", label: "Crypto" },
];

const toBool = (v: any) => v === true || v === "true" || v === 1 || v === "1";

const safeObj = (v: any) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, any>) : {});

const AdminPlanForm: React.FC = () => {
  const nav = useNavigate();
  const params = useParams();

  const planId = useMemo(() => (params.id ? Number(params.id) : null), [params.id]);
  const isEdit = !!planId && Number.isFinite(planId);

  const [form] = Form.useForm();

  const { data, isLoading } = useAdminGetPlanQuery(planId as number, { skip: !isEdit });
  const [createPlan, { isLoading: creating }] = useAdminCreatePlanMutation();
  const [updatePlan, { isLoading: updating }] = useAdminUpdatePlanMutation();

  useEffect(() => {
    if (!isEdit) return;
    const plan: any = data?.data;
    if (!plan) return;

    const meta = safeObj(plan.metadata);
    const features = safeObj(plan.features ?? plan.featureFlags);

    // plan_type
    const planType = ((plan.plan_type ?? meta.plan_type ?? "BASIC") as string).toUpperCase() as PlanType;

    // included_markets can be [{code}] or ["NSE"]
    const includedRaw = plan.included_markets ?? meta.included_markets ?? [];
    const included_markets: MarketCode[] = Array.isArray(includedRaw)
      ? includedRaw
          .map((x: any) => (typeof x === "string" ? x : x?.code))
          .filter(Boolean)
          .map((s: string) => s.toUpperCase())
          .filter((c: string) => ["NSE", "BSE", "FOREX", "CRYPTO"].includes(c)) as MarketCode[]
      : [];

    // pricing
    const pricingArr: any[] = Array.isArray(plan.pricing) ? plan.pricing : [];
    const monthly = pricingArr.find((p) => String(p?.billing_cycle ?? "").toUpperCase() === "MONTHLY");
    const yearly = pricingArr.find((p) => String(p?.billing_cycle ?? "").toUpperCase() === "YEARLY");

    // limits
    const limits = safeObj(plan.limits);

    // modules
    const strategies_enabled = toBool(features.strategies_enabled ?? meta.strategies_enabled);
    const copy_trading = toBool(features.copy_trading ?? features.copyTrading);
    const priority_support = toBool(features.priority_support ?? features.prioritySupport);
    const alerts_source = (meta.alerts_source ?? features.alerts_source ?? "tradingview") as string;

    form.setFieldsValue({
      planCode: plan.planCode,
      name: plan.name,
      description: plan.description ?? "",

      plan_type: planType,
      is_active: !!plan.isActive,

      included_markets,

      // pricing (simple 2 inputs)
      monthly_price_inr: monthly?.price_inr ?? null,
      yearly_price_inr: yearly?.price_inr ?? null,
      currency: "INR",

      // limits
      min_balance: limits.min_balance ?? null,
      max_daily_trade: limits.max_daily_trade ?? null,
      max_lot_per_trade: limits.max_lot_per_trade ?? null,
      max_trades_per_week: limits.max_trades_per_week ?? null,
      max_connected_accounts: limits.max_connected_accounts ?? null,
      max_copy_following_accounts: limits.max_copy_following_accounts ?? null,

      // features
      strategies_enabled,
      copy_trading,
      priority_support,
      alerts_source,
      max_accounts: features.max_accounts != null ? Number(features.max_accounts) : null,

      // raw json (optional)
      metadata_json: JSON.stringify(meta, null, 2),
      features_json: JSON.stringify(features, null, 2),
    });
  }, [isEdit, data, form]);

  const safeParseJsonObj = (raw?: string) => {
    const v = raw?.trim();
    if (!v) return {};
    const parsed = JSON.parse(v);
    return safeObj(parsed);
  };

  const onSubmit = async () => {
    try {
      const values = await form.validateFields();

      const metaFromEditor = safeParseJsonObj(values.metadata_json);
      const featuresFromEditor = safeParseJsonObj(values.features_json);

      const plan_type: PlanType = String(values.plan_type || "BASIC").toUpperCase() as PlanType;

      const included_markets: MarketCode[] = Array.isArray(values.included_markets)
        ? values.included_markets
        : [];

      const monthlyPrice = values.monthly_price_inr != null && String(values.monthly_price_inr).trim() !== ""
        ? Number(values.monthly_price_inr)
        : null;
      const yearlyPrice = values.yearly_price_inr != null && String(values.yearly_price_inr).trim() !== ""
        ? Number(values.yearly_price_inr)
        : null;

      const pricing: V2Pricing[] = [];
      if (monthlyPrice != null) {
        pricing.push({
          billing_cycle: "MONTHLY",
          currency: "INR",
          price_inr: monthlyPrice,
          is_free: monthlyPrice === 0,
          metadata: { cycle: "MONTHLY" },
        });
      }
      if (yearlyPrice != null) {
        pricing.push({
          billing_cycle: "YEARLY",
          currency: "INR",
          price_inr: yearlyPrice,
          is_free: yearlyPrice === 0,
          metadata: { cycle: "YEARLY" },
        });
      }

      const limits: V2Limits = {
        metadata: { generated: true },
        min_balance: values.min_balance != null && String(values.min_balance).trim() !== "" ? Number(values.min_balance) : null,
        max_daily_trade: values.max_daily_trade != null && String(values.max_daily_trade).trim() !== "" ? Number(values.max_daily_trade) : null,
        max_lot_per_trade: values.max_lot_per_trade != null && String(values.max_lot_per_trade).trim() !== "" ? Number(values.max_lot_per_trade) : null,
        max_trades_per_week: values.max_trades_per_week != null && String(values.max_trades_per_week).trim() !== "" ? Number(values.max_trades_per_week) : null,
        max_connected_accounts: values.max_connected_accounts != null && String(values.max_connected_accounts).trim() !== "" ? Number(values.max_connected_accounts) : null,
        max_copy_following_accounts:
          values.max_copy_following_accounts != null && String(values.max_copy_following_accounts).trim() !== ""
            ? Number(values.max_copy_following_accounts)
            : null,
      };

      const features: V2Features = {
        strategies_enabled: !!values.strategies_enabled,
        copy_trading: !!values.copy_trading,
        priority_support: !!values.priority_support,
        alerts_source: String(values.alerts_source || "tradingview"),
        max_accounts: values.max_accounts != null && String(values.max_accounts).trim() !== "" ? Number(values.max_accounts) : null,
      };

      // metadata: keep your v2 keys in one place
      const metadata: Record<string, any> = {
        ...metaFromEditor,
        alerts_source: features.alerts_source,
        strategies_enabled: features.strategies_enabled,
        plan_type,
        included_markets,
      };

      // features_json editor is optional; merge but enforce canonical keys
      const mergedFeatures: Record<string, any> = {
        ...featuresFromEditor,
        copy_trading: features.copy_trading,
        priority_support: features.priority_support,
        strategies_enabled: features.strategies_enabled,
        max_accounts: features.max_accounts,
        alerts_source: features.alerts_source,
      };

      const payload: V2PlanPayload = {
        planCode: String(values.planCode).trim(),
        name: String(values.name).trim(),
        description: values.description ? String(values.description).trim() : null,

        plan_type,
        is_active: !!values.is_active,

        included_markets,
        pricing,
        limits,
        features: mergedFeatures as any,

        metadata,
      };

      // NOTE: Cast because your service types may still be legacy.
      // Backend should accept this v2 shape.
      if (!isEdit) {
        await createPlan(payload as any).unwrap();
        message.success("Plan created");
        nav("/admin/plans");
      } else {
        await updatePlan({ planId: planId!, body: payload as any }).unwrap();
        message.success("Plan updated");
        nav("/admin/plans");
      }
    } catch (e: any) {
      message.error(e?.data?.message || "Failed to save plan");
    }
  };

  const saving = creating || updating;

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            {isEdit ? "Edit Plan" : "Create Plan"}
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            v2: Plans are tier-based and can include multiple markets. Execution eligibility is derived from connected accounts + strategy scope.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => nav("/admin/plans")}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
          >
            <ArrowLeft size={16} /> Back
          </button>

          <button
            onClick={onSubmit}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Save size={16} /> {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      <Form
        form={form}
        layout="vertical"
        initialValues={{
          plan_type: "BASIC",
          is_active: true,
          currency: "INR",
          included_markets: ["NSE", "BSE", "FOREX", "CRYPTO"],
          alerts_source: "tradingview",
          strategies_enabled: false,
          copy_trading: false,
          priority_support: false,
          metadata_json: "{}",
          features_json: "{}",
        }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* PANEL 1 — BASIC */}
          <div className={panelBase}>
            <h3 className="text-lg font-semibold text-slate-200">Basic</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelBase}>Plan Code</label>
                <Form.Item name="planCode" rules={[{ required: true, message: "Plan Code is required" }]} noStyle>
                  <input disabled={isEdit} placeholder="BASIC_ALL" className={inputBase} />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Plan Name</label>
                <Form.Item name="name" rules={[{ required: true, message: "Plan Name is required" }]} noStyle>
                  <input placeholder="Basic All" className={inputBase} />
                </Form.Item>
              </div>
            </div>

            <div>
              <label className={labelBase}>Description</label>
              <Form.Item name="description" noStyle>
                <textarea rows={3} placeholder="Short description..." className={inputBase} />
              </Form.Item>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Plan type */}
              <div>
                <label className={labelBase}>Plan Type (Tier)</label>
                <Form.Item name="plan_type" rules={[{ required: true }]} noStyle>
                  <select className={inputBase}>
                    <option value="BASIC">BASIC</option>
                    <option value="PRO">PRO</option>
                    <option value="ELITE">ELITE</option>
                    <option value="BUNDLE">BUNDLE</option>
                  </select>
                </Form.Item>
                <div className="text-[11px] text-slate-500 mt-2">
                  Only these tiers exist in v2 (no market-specific plan category).
                </div>
              </div>

              {/* Included markets */}
              <div>
                <label className={labelBase}>Included Markets</label>
                <Form.Item name="included_markets" noStyle>
                  <div className="grid grid-cols-2 gap-2">
                    {MARKET_OPTIONS.map((m) => (
                      <label
                        key={m.value}
                        className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2"
                      >
                        <Form.Item name="included_markets" noStyle>
                          <></>
                        </Form.Item>
                        {/* We use Form's value directly via Form.Item below */}
                        <Form.Item
                          shouldUpdate={(prev, next) => prev.included_markets !== next.included_markets}
                          noStyle
                        >
                          {({ getFieldValue, setFieldsValue }) => {
                            const arr: MarketCode[] = getFieldValue("included_markets") || [];
                            const checked = arr.includes(m.value);
                            return (
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const nextArr = e.target.checked
                                    ? Array.from(new Set([...arr, m.value]))
                                    : arr.filter((x) => x !== m.value);
                                  setFieldsValue({ included_markets: nextArr });
                                }}
                                className="h-4 w-4 rounded border-slate-700 bg-slate-900"
                              />
                            );
                          }}
                        </Form.Item>
                        <span className="text-sm text-slate-200">{m.label}</span>
                      </label>
                    ))}
                  </div>
                </Form.Item>
              </div>
            </div>

            {/* Active */}
            <Form.Item name="is_active" valuePropName="checked">
              <label className="flex items-center gap-3">
                <input type="checkbox" className="h-4 w-4 rounded border-slate-700 bg-slate-900" />
                <span className="text-slate-300 text-sm">Active</span>
                {isEdit && isLoading && <span className="text-xs text-slate-500 ml-2">Loading…</span>}
              </label>
            </Form.Item>
          </div>

          {/* PANEL 2 — PRICING */}
          <div className={panelBase}>
            <h3 className="text-lg font-semibold text-slate-200">Pricing</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelBase}>Monthly (INR)</label>
                <Form.Item name="monthly_price_inr" noStyle>
                  <input type="number" min={0} placeholder="799" className={inputBase} />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Yearly (INR)</label>
                <Form.Item name="yearly_price_inr" noStyle>
                  <input type="number" min={0} placeholder="7990" className={inputBase} />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Currency</label>
                <Form.Item name="currency" noStyle>
                  <input disabled className={inputBase} />
                </Form.Item>
              </div>
            </div>

            <div className="text-[11px] text-slate-500">
              Leave a field empty if you don’t offer that billing cycle.
            </div>
          </div>

          {/* PANEL 3 — LIMITS */}
          <div className={panelBase}>
            <h3 className="text-lg font-semibold text-slate-200">Limits</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelBase}>Min Balance</label>
                <Form.Item name="min_balance" noStyle>
                  <input type="number" min={0} placeholder="5000" className={inputBase} />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Max Daily Trade Value</label>
                <Form.Item name="max_daily_trade" noStyle>
                  <input type="number" min={0} placeholder="250000" className={inputBase} />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Max Lot / Trade</label>
                <Form.Item name="max_lot_per_trade" noStyle>
                  <input type="number" min={0} step="0.01" placeholder="3" className={inputBase} />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Max Trades / Week</label>
                <Form.Item name="max_trades_per_week" noStyle>
                  <input type="number" min={0} placeholder="200" className={inputBase} />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Max Connected Accounts</label>
                <Form.Item name="max_connected_accounts" noStyle>
                  <input type="number" min={0} placeholder="3" className={inputBase} />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Max Copy Following Accounts</label>
                <Form.Item name="max_copy_following_accounts" noStyle>
                  <input type="number" min={0} placeholder="0" className={inputBase} />
                </Form.Item>
              </div>
            </div>
          </div>

          {/* PANEL 4 — FEATURES */}
          <div className={panelBase}>
            <h3 className="text-lg font-semibold text-slate-200">Features</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelBase}>Alerts Source</label>
                <Form.Item name="alerts_source" noStyle>
                  <select className={inputBase}>
                    <option value="tradingview">TradingView</option>
                    <option value="internal">Internal</option>
                  </select>
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Max Accounts (UI)</label>
                <Form.Item name="max_accounts" noStyle>
                  <input type="number" min={0} placeholder="1 / 3 / 5" className={inputBase} />
                </Form.Item>
                <div className="text-[11px] text-slate-500 mt-2">
                  Optional UI hint; enforcement should use limits.max_connected_accounts.
                </div>
              </div>
            </div>

            <div className="border border-slate-800 rounded-xl p-4 bg-slate-950/30 space-y-3">
              <div className="text-sm font-semibold text-slate-200">Capabilities</div>

              <Form.Item name="strategies_enabled" valuePropName="checked" className="mb-0">
                <label className="flex items-center gap-3">
                  <input type="checkbox" className="h-4 w-4 rounded border-slate-700 bg-slate-900" />
                  <span className="text-slate-300 text-sm">Strategies Enabled (Signals)</span>
                </label>
              </Form.Item>

              <Form.Item name="copy_trading" valuePropName="checked" className="mb-0">
                <label className="flex items-center gap-3">
                  <input type="checkbox" className="h-4 w-4 rounded border-slate-700 bg-slate-900" />
                  <span className="text-slate-300 text-sm">Copy Trading</span>
                </label>
              </Form.Item>

              <Form.Item name="priority_support" valuePropName="checked" className="mb-0">
                <label className="flex items-center gap-3">
                  <input type="checkbox" className="h-4 w-4 rounded border-slate-700 bg-slate-900" />
                  <span className="text-slate-300 text-sm">Priority Support</span>
                </label>
              </Form.Item>

              <div className="text-[11px] text-slate-500">
                These map to <b>features</b> and are mirrored into <b>metadata</b> (plan listing uses metadata + features).
              </div>
            </div>
          </div>

          {/* PANEL 5 — ADVANCED (optional, but practical) */}
          <div className={panelBase}>
            <h3 className="text-lg font-semibold text-slate-200">Advanced (Optional)</h3>

            <div>
              <label className={labelBase}>Metadata JSON</label>
              <Form.Item name="metadata_json" noStyle>
                <textarea rows={8} className={inputBase} placeholder={`{\n  "alerts_source": "tradingview"\n}`} />
              </Form.Item>
            </div>

            <div>
              <label className={labelBase}>Features JSON</label>
              <Form.Item name="features_json" noStyle>
                <textarea rows={8} className={inputBase} placeholder={`{\n  "copy_trading": false\n}`} />
              </Form.Item>
            </div>

            <div className="text-[11px] text-slate-500">
              You can ignore these editors. The form will enforce the canonical v2 keys on save.
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => form.resetFields()}
            className="px-4 py-2 rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 border border-slate-600"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={onSubmit}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </Form>
    </div>
  );
};

export default AdminPlanForm;
