import React, { useEffect, useMemo } from "react";
import { Form, message } from "antd";
import { useNavigate, useParams } from "react-router-dom";
import { Save, ArrowLeft } from "lucide-react";

import {
  useAdminCreatePlanMutation,
  useAdminGetPlanQuery,
  useAdminUpdatePlanMutation,
  type BillingInterval,
  type ExecutionFlow,
  type MarketCategory,
  type CreatePlanPayload,
  type UpdatePlanPayload,
} from "../../../services/subscriptionPlanApi";

const inputBase =
  "w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10 disabled:opacity-60 disabled:cursor-not-allowed";
const labelBase = "text-xs text-slate-400";
const panelBase =
  "bg-slate-900/40 border border-slate-800 rounded-xl p-6 space-y-5";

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
    const plan = data?.data;
    if (!plan) return;

    const maxLot =
      plan.maxLotPerTrade != null && String(plan.maxLotPerTrade).trim() !== ""
        ? Number(plan.maxLotPerTrade)
        : null;

    form.setFieldsValue({
      planCode: plan.planCode,
      name: plan.name,
      description: plan.description ?? "",
      category: plan.category,
      executionFlow: plan.executionFlow,
      priceCents: plan.priceCents,
      currency: plan.currency,
      interval: plan.interval,
      isActive: plan.isActive,
      maxActiveStrategies: plan.maxActiveStrategies ?? null,
      maxConnectedAccounts: plan.maxConnectedAccounts ?? null,
      maxDailyTrades: plan.maxDailyTrades ?? null,
      maxLotPerTrade: maxLot,
      featureFlags: plan.featureFlags ? JSON.stringify(plan.featureFlags, null, 2) : "",
      metadata: plan.metadata ? JSON.stringify(plan.metadata, null, 2) : "",
    });
  }, [isEdit, data, form]);

  const safeParseJson = (raw: string | undefined) => {
    const v = raw?.trim();
    if (!v) return null;
    return JSON.parse(v);
  };

  const onSubmit = async () => {
    try {
      const values = await form.validateFields();

      let featureFlags: Record<string, any> | null = null;
      let metadata: Record<string, any> | null = null;

      try {
        featureFlags = safeParseJson(values.featureFlags);
        metadata = safeParseJson(values.metadata);
      } catch {
        message.error("Invalid JSON in featureFlags / metadata");
        return;
      }

      if (!isEdit) {
        const payload: CreatePlanPayload = {
          planCode: String(values.planCode).trim(),
          name: String(values.name).trim(),
          description: values.description ? String(values.description).trim() : null,

          category: values.category as MarketCategory,
          executionFlow: values.executionFlow as ExecutionFlow,

          priceCents: Number(values.priceCents),
          currency: values.currency ? String(values.currency).trim() : "INR",
          interval: values.interval as BillingInterval,

          isActive: !!values.isActive,

          maxActiveStrategies: values.maxActiveStrategies ?? undefined,
          maxConnectedAccounts: values.maxConnectedAccounts ?? undefined,
          maxDailyTrades: values.maxDailyTrades ?? null,
          maxLotPerTrade: values.maxLotPerTrade ?? null,

          featureFlags,
          metadata,
        };

        await createPlan(payload).unwrap();
        message.success("Plan created");
        nav("/admin/plans");
      } else {
        const payload: UpdatePlanPayload = {
          name: values.name ? String(values.name).trim() : undefined,
          description: values.description ? String(values.description).trim() : null,

          category: values.category as MarketCategory,
          executionFlow: values.executionFlow as ExecutionFlow,

          priceCents: values.priceCents != null ? Number(values.priceCents) : undefined,
          currency: values.currency ? String(values.currency).trim() : undefined,
          interval: values.interval as BillingInterval,

          isActive: !!values.isActive,

          maxActiveStrategies: values.maxActiveStrategies ?? undefined,
          maxConnectedAccounts: values.maxConnectedAccounts ?? undefined,
          maxDailyTrades: values.maxDailyTrades ?? null,
          maxLotPerTrade: values.maxLotPerTrade ?? null,

          featureFlags,
          metadata,
        };

        await updatePlan({ planId: planId!, body: payload }).unwrap();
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
      {/* HEADER (same vibe as StrategySettings) */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            {isEdit ? "Edit Plan" : "Create Plan"}
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Category + Execution Flow controls which strategies can be linked.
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
          isActive: true,
          currency: "INR",
          interval: "monthly",
        }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* PANEL 1 — BASIC */}
          <div className={panelBase}>
            <h3 className="text-lg font-semibold text-slate-200">Basic</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelBase}>Plan Code</label>
                <Form.Item
                  name="planCode"
                  rules={[{ required: true, message: "Plan Code is required" }]}
                  noStyle
                >
                  <input
                    disabled={isEdit}
                    placeholder="FOREX_PRO_MONTHLY"
                    className={inputBase}
                  />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Plan Name</label>
                <Form.Item
                  name="name"
                  rules={[{ required: true, message: "Plan Name is required" }]}
                  noStyle
                >
                  <input placeholder="Forex Pro" className={inputBase} />
                </Form.Item>
              </div>
            </div>

            <div>
              <label className={labelBase}>Description</label>
              <Form.Item name="description" noStyle>
                <textarea
                  rows={3}
                  placeholder="Short description..."
                  className={inputBase}
                />
              </Form.Item>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelBase}>Market Category</label>
                <Form.Item
                  name="category"
                  rules={[{ required: true, message: "Market Category is required" }]}
                  noStyle
                >
                  <select className={inputBase}>
                    <option value="" disabled>
                      Select category
                    </option>
                    <option value="FOREX">Forex</option>
                    <option value="INDIA">Indian Market</option>
                    <option value="CRYPTO">Crypto</option>
                  </select>
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Execution Flow</label>
                <Form.Item
                  name="executionFlow"
                  rules={[{ required: true, message: "Execution Flow is required" }]}
                  noStyle
                >
                  <select className={inputBase}>
                    <option value="" disabled>
                      Select flow
                    </option>
                    <option value="PINE_CONNECTOR">Pine Connector</option>
                    <option value="MANAGED">Managed</option>
                    <option value="API">API</option>
                  </select>
                </Form.Item>
              </div>
            </div>

            {/* Active */}
            <Form.Item name="isActive" valuePropName="checked">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900"
                />
                <span className="text-slate-300 text-sm">Active</span>

                {isEdit && isLoading && (
                  <span className="text-xs text-slate-500 ml-2">Loading plan…</span>
                )}
              </label>
            </Form.Item>
          </div>

          {/* PANEL 2 — PRICING */}
          <div className={panelBase}>
            <h3 className="text-lg font-semibold text-slate-200">Pricing</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelBase}>Price (in cents)</label>
                <Form.Item
                  name="priceCents"
                  rules={[{ required: true, message: "Price is required" }]}
                  noStyle
                >
                  <input
                    type="number"
                    min={0}
                    placeholder="49900 (₹499)"
                    className={inputBase}
                  />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Currency</label>
                <Form.Item
                  name="currency"
                  rules={[{ required: true, message: "Currency is required" }]}
                  noStyle
                >
                  <input placeholder="INR" className={inputBase} />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Billing Interval</label>
                <Form.Item
                  name="interval"
                  rules={[{ required: true, message: "Billing Interval is required" }]}
                  noStyle
                >
                  <select className={inputBase}>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="lifetime">Lifetime</option>
                  </select>
                </Form.Item>
              </div>
            </div>
          </div>

          {/* PANEL 3 — LIMITS */}
          <div className={panelBase}>
            <h3 className="text-lg font-semibold text-slate-200">Limits</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelBase}>Max Active Strategies</label>
                <Form.Item name="maxActiveStrategies" noStyle>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 3"
                    className={inputBase}
                  />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Max Connected Accounts</label>
                <Form.Item name="maxConnectedAccounts" noStyle>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 2"
                    className={inputBase}
                  />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Max Daily Trades</label>
                <Form.Item name="maxDailyTrades" noStyle>
                  <input
                    type="number"
                    min={0}
                    placeholder="optional"
                    className={inputBase}
                  />
                </Form.Item>
              </div>

              <div>
                <label className={labelBase}>Max Lot / Trade</label>
                <Form.Item name="maxLotPerTrade" noStyle>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="optional"
                    className={inputBase}
                  />
                </Form.Item>
              </div>
            </div>
          </div>

          {/* PANEL 4 — ADVANCED JSON */}
          <div className={panelBase}>
            <h3 className="text-lg font-semibold text-slate-200">Advanced</h3>

            <div>
              <label className={labelBase}>Feature Flags (JSON)</label>
              <Form.Item name="featureFlags" noStyle>
                <textarea
                  rows={8}
                  className={inputBase}
                  placeholder={`{\n  "webhook_enabled": true,\n  "ea_access": true,\n  "vps_included": false\n}`}
                />
              </Form.Item>
            </div>

            <div>
              <label className={labelBase}>Metadata (JSON)</label>
              <Form.Item name="metadata" noStyle>
                <textarea
                  rows={8}
                  className={inputBase}
                  placeholder={`{\n  "notes": "any extra data"\n}`}
                />
              </Form.Item>
            </div>
          </div>
        </div>

        {/* FOOTER ACTIONS (optional, like StrategySettings) */}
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
