import React, { useEffect, useMemo, useState } from "react";
import { message } from "antd";
import { ArrowLeft, Save, Plus, Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import {
  useAdminCreatePlanMutation,
  useAdminGetPlanQuery,
  useAdminUpdatePlanMutation,
  type CreatePlanPayload,
  type PlanFeatureRow,
  type UpdatePlanPayload,
} from "../../../services/subscriptionPlanApi";

type MarketCode = "FOREX" | "CRYPTO" | "INDIAN";

type FormState = {
  name: string;
  description: string;
  isActive: boolean;

  planTypeCode: string;
  marketCode: MarketCode;
  tier: string;

  priceInr: string;
  currency: string;
  interval: string;
  isFree: boolean;

  maxConnectedAccounts: string;
  maxDailyTrades: string;
  maxActiveStrategies: string;
  maxLotPerTrade: string;

  strategyId: string;

  features: Array<{
    key: string;
    value: string;
  }>;
};

const inputBase =
  "w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10 disabled:opacity-50 disabled:cursor-not-allowed";

const selectBase = inputBase;

const labelBase = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500";

const sectionBase =
  "rounded-2xl border border-slate-800 bg-slate-900/40 p-5";

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed";

const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed";

const dangerBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/20";

const emptyForm: FormState = {
  name: "",
  description: "",
  isActive: true,

  planTypeCode: "STRATEGY",
  marketCode: "FOREX",
  tier: "premium",

  priceInr: "1499",
  currency: "INR",
  interval: "monthly",
  isFree: false,

  maxConnectedAccounts: "",
  maxDailyTrades: "",
  maxActiveStrategies: "",
  maxLotPerTrade: "",

  strategyId: "",

  features: [
    { key: "max_accounts", value: "5" },
    { key: "max_strategies", value: "5" },
    { key: "WEBHOOK_EXECUTION", value: "ENABLED" },
  ],
};

function toNumberOrUndefined(value: string) {
  const s = String(value ?? "").trim();
  if (!s) return undefined;

  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

function toStringValue(value: any) {
  if (value === null || value === undefined) return "";
  return String(value);
}

function safeObj(value: any): Record<string, any> {
  if (value && typeof value === "object" && !Array.isArray(value)) return value;
  return {};
}

function featuresToRows(features: any): Array<{ key: string; value: string }> {
  if (!features) return [];

  if (Array.isArray(features)) {
    return features
      .filter((x: PlanFeatureRow) => x?.featureKey)
      .map((x: PlanFeatureRow) => ({
        key: String(x.featureKey),
        value: String(x.featureValue ?? ""),
      }));
  }

  if (typeof features === "object") {
    return Object.entries(features).map(([key, value]) => ({
      key,
      value: String(value ?? ""),
    }));
  }

  return [];
}

function rowsToFeatureObject(rows: Array<{ key: string; value: string }>) {
  return rows.reduce((acc: Record<string, string>, row) => {
    const key = row.key.trim();
    if (!key) return acc;

    acc[key] = row.value.trim();
    return acc;
  }, {});
}

function getStrategyIdFromPlan(plan: any) {
  if (plan?.strategy?.id) return String(plan.strategy.id);
  if (plan?.strategyId) return String(plan.strategyId);
  if (plan?.planStrategies?.[0]?.strategyId) {
    return String(plan.planStrategies[0].strategyId);
  }
  return "";
}

function buildCreatePayload(form: FormState): CreatePlanPayload {
  const priceInr = toNumberOrUndefined(form.priceInr) ?? 0;

  const limits: Record<string, any> = {};
  const maxConnectedAccounts = toNumberOrUndefined(form.maxConnectedAccounts);
  const maxDailyTrades = toNumberOrUndefined(form.maxDailyTrades);
  const maxActiveStrategies = toNumberOrUndefined(form.maxActiveStrategies);

  if (maxConnectedAccounts !== undefined) {
    limits.maxConnectedAccounts = maxConnectedAccounts;
  }

  if (maxDailyTrades !== undefined) {
    limits.maxDailyTrades = maxDailyTrades;
  }

  if (maxActiveStrategies !== undefined) {
    limits.maxActiveStrategies = maxActiveStrategies;
  }

  if (form.maxLotPerTrade.trim()) {
    limits.maxLotPerTrade = form.maxLotPerTrade.trim();
  }

  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    isActive: form.isActive,
    metadata: {
      tier: form.tier.trim() || undefined,
      market: form.marketCode,
    },
    planTypeCode: form.planTypeCode.trim(),
    marketCode: form.marketCode,
    pricing: {
      priceInr,
      currency: form.currency.trim() || "INR",
      interval: form.interval.trim() || "monthly",
      isFree: form.isFree,
    },
    limits,
    features: rowsToFeatureObject(form.features),
    strategyId: form.strategyId.trim() || null,
  };
}

function buildUpdatePayload(form: FormState): UpdatePlanPayload {
  const createPayload = buildCreatePayload(form);

  return {
    name: createPayload.name,
    description: createPayload.description,
    isActive: createPayload.isActive,
    metadata: createPayload.metadata,
    pricing: createPayload.pricing,
    limits: createPayload.limits,
    features: createPayload.features,
    strategyId: createPayload.strategyId,

    // Keep these also, because your backend supports create with these.
    // If backend ignores market/type on update, no issue.
    planTypeCode: createPayload.planTypeCode,
    marketCode: createPayload.marketCode,
  };
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className={labelBase}>{label}</label>
      {children}
    </div>
  );
}

export default function AdminPlanForm() {
  const nav = useNavigate();
  const params = useParams();

  const planId = useMemo(() => {
    if (!params.id || params.id === "new") return null;

    const n = Number(params.id);
    return Number.isFinite(n) ? n : null;
  }, [params.id]);

  const isEdit = !!planId;

  const [form, setForm] = useState<FormState>(emptyForm);

  const { data, isLoading } = useAdminGetPlanQuery(planId as number, {
    skip: !isEdit,
  });

  const [createPlan, { isLoading: creating }] = useAdminCreatePlanMutation();
  const [updatePlan, { isLoading: updating }] = useAdminUpdatePlanMutation();

  const saving = creating || updating;

  useEffect(() => {
    if (!isEdit) {
      setForm(emptyForm);
      return;
    }

    const plan: any = data?.data;
    if (!plan) return;

    const metadata = safeObj(plan.metadata);
    const limits = safeObj(plan.limits);
    const featureRows = featuresToRows(plan.features);

    setForm({
      name: toStringValue(plan.name),
      description: toStringValue(plan.description),
      isActive: plan.isActive !== false,

      planTypeCode: toStringValue(
        plan.planType?.code ?? plan.planTypeCode ?? "STRATEGY"
      ),
      marketCode: toStringValue(
        plan.market?.code ?? plan.marketCode ?? metadata.market ?? "FOREX"
      ) as MarketCode,
      tier: toStringValue(metadata.tier ?? ""),

      priceInr: toStringValue(plan.pricing?.priceInr ?? ""),
      currency: toStringValue(plan.pricing?.currency ?? "INR"),
      interval: toStringValue(plan.pricing?.interval ?? "monthly"),
      isFree: plan.pricing?.isFree === true,

      maxConnectedAccounts: toStringValue(limits.maxConnectedAccounts ?? ""),
      maxDailyTrades: toStringValue(limits.maxDailyTrades ?? ""),
      maxActiveStrategies: toStringValue(limits.maxActiveStrategies ?? ""),
      maxLotPerTrade: toStringValue(limits.maxLotPerTrade ?? ""),

      strategyId: getStrategyIdFromPlan(plan),

      features:
        featureRows.length > 0
          ? featureRows
          : [
              { key: "max_accounts", value: "" },
              { key: "max_strategies", value: "" },
            ],
    });
  }, [isEdit, data]);

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const addFeature = () => {
    setForm((prev) => ({
      ...prev,
      features: [...prev.features, { key: "", value: "" }],
    }));
  };

  const updateFeature = (
    index: number,
    key: "key" | "value",
    value: string
  ) => {
    setForm((prev) => {
      const next = [...prev.features];
      next[index] = {
        ...next[index],
        [key]: value,
      };

      return {
        ...prev,
        features: next,
      };
    });
  };

  const removeFeature = (index: number) => {
    setForm((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index),
    }));
  };

  const validate = () => {
    if (!form.name.trim()) {
      message.error("Plan name is required");
      return false;
    }

    if (!form.planTypeCode.trim()) {
      message.error("Plan type code is required");
      return false;
    }

    if (!form.marketCode.trim()) {
      message.error("Market is required");
      return false;
    }

    if (!form.isFree && toNumberOrUndefined(form.priceInr) === undefined) {
      message.error("Valid price is required");
      return false;
    }

    return true;
  };

  const onSubmit = async () => {
    if (!validate()) return;

    try {
      if (isEdit && planId) {
        const body = buildUpdatePayload(form);
        await updatePlan({ planId, body }).unwrap();
        message.success("Plan updated successfully");
      } else {
        const body = buildCreatePayload(form);
        await createPlan(body).unwrap();
        message.success("Plan created successfully");
      }

      nav("/admin/plans");
    } catch (err: any) {
      message.error(err?.data?.message || "Failed to save plan");
    }
  };

  return (
    <div className="space-y-6 text-slate-100">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <button
            type="button"
            onClick={() => nav("/admin/plans")}
            className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-slate-200"
          >
            <ArrowLeft size={16} />
            Back to Plans
          </button>

          <h1 className="text-2xl font-bold tracking-tight">
            {isEdit ? "Edit Plan" : "Add Plan"}
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Configure plan details, pricing, limits, features and attached strategy.
          </p>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={() => nav("/admin/plans")} className={btnBase}>
            Cancel
          </button>

          <button
            type="button"
            disabled={saving || isLoading}
            onClick={onSubmit}
            className={primaryBtn}
          >
            <Save size={16} />
            {saving ? "Saving..." : isEdit ? "Update Plan" : "Create Plan"}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-8 text-sm text-slate-400">
          Loading plan...
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <section className={sectionBase}>
              <div className="mb-5">
                <h2 className="text-base font-bold">Basic Details</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Main plan information shown to users and admins.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Plan Name">
                  <input
                    value={form.name}
                    onChange={(e) => patch("name", e.target.value)}
                    className={inputBase}
                    placeholder="FOREX Premium"
                  />
                </Field>

                <Field label="Status">
                  <select
                    value={form.isActive ? "true" : "false"}
                    onChange={(e) => patch("isActive", e.target.value === "true")}
                    className={selectBase}
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </Field>

                <Field label="Plan Type Code">
                  <input
                    value={form.planTypeCode}
                    onChange={(e) => patch("planTypeCode", e.target.value)}
                    className={inputBase}
                    placeholder="STRATEGY"
                  />
                </Field>

                <Field label="Market">
                  <select
                    value={form.marketCode}
                    onChange={(e) => patch("marketCode", e.target.value as MarketCode)}
                    className={selectBase}
                  >
                    <option value="FOREX">FOREX</option>
                    <option value="CRYPTO">CRYPTO</option>
                    <option value="INDIAN">INDIAN</option>
                  </select>
                </Field>

                <Field label="Tier">
                  <input
                    value={form.tier}
                    onChange={(e) => patch("tier", e.target.value)}
                    className={inputBase}
                    placeholder="basic / premium / ultra"
                  />
                </Field>

                <Field label="Strategy ID">
                  <input
                    value={form.strategyId}
                    onChange={(e) => patch("strategyId", e.target.value)}
                    className={inputBase}
                    placeholder="1"
                  />
                </Field>

                <div className="md:col-span-2">
                  <Field label="Description">
                    <textarea
                      value={form.description}
                      onChange={(e) => patch("description", e.target.value)}
                      className={`${inputBase} min-h-[110px] resize-none`}
                      placeholder="Premium: 5+ accounts, 1+ strategies"
                    />
                  </Field>
                </div>
              </div>
            </section>

            <section className={sectionBase}>
              <div className="mb-5">
                <h2 className="text-base font-bold">Pricing</h2>
                <p className="mt-1 text-sm text-slate-500">
                  This maps directly to pricing object in backend.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-4">
                <Field label="Price INR">
                  <input
                    value={form.priceInr}
                    onChange={(e) => patch("priceInr", e.target.value)}
                    disabled={form.isFree}
                    className={inputBase}
                    placeholder="1499"
                    inputMode="numeric"
                  />
                </Field>

                <Field label="Currency">
                  <input
                    value={form.currency}
                    onChange={(e) => patch("currency", e.target.value)}
                    className={inputBase}
                    placeholder="INR"
                  />
                </Field>

                <Field label="Interval">
                  <select
                    value={form.interval}
                    onChange={(e) => patch("interval", e.target.value)}
                    className={selectBase}
                  >
                    <option value="monthly">monthly</option>
                    <option value="yearly">yearly</option>
                    <option value="lifetime">lifetime</option>
                  </select>
                </Field>

                <Field label="Free Plan">
                  <select
                    value={form.isFree ? "true" : "false"}
                    onChange={(e) => patch("isFree", e.target.value === "true")}
                    className={selectBase}
                  >
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </select>
                </Field>
              </div>
            </section>

            <section className={sectionBase}>
              <div className="mb-5">
                <h2 className="text-base font-bold">Limits</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Optional limits object. Empty fields are not sent.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Max Connected Accounts">
                  <input
                    value={form.maxConnectedAccounts}
                    onChange={(e) => patch("maxConnectedAccounts", e.target.value)}
                    className={inputBase}
                    placeholder="5"
                    inputMode="numeric"
                  />
                </Field>

                <Field label="Max Daily Trades">
                  <input
                    value={form.maxDailyTrades}
                    onChange={(e) => patch("maxDailyTrades", e.target.value)}
                    className={inputBase}
                    placeholder="20"
                    inputMode="numeric"
                  />
                </Field>

                <Field label="Max Active Strategies">
                  <input
                    value={form.maxActiveStrategies}
                    onChange={(e) => patch("maxActiveStrategies", e.target.value)}
                    className={inputBase}
                    placeholder="5"
                    inputMode="numeric"
                  />
                </Field>

                <Field label="Max Lot Per Trade">
                  <input
                    value={form.maxLotPerTrade}
                    onChange={(e) => patch("maxLotPerTrade", e.target.value)}
                    className={inputBase}
                    placeholder="1"
                  />
                </Field>
              </div>
            </section>

            <section className={sectionBase}>
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold">Features</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Backend accepts features as object.
                  </p>
                </div>

                <button type="button" onClick={addFeature} className={btnBase}>
                  <Plus size={16} />
                  Add Feature
                </button>
              </div>

              <div className="space-y-3">
                {form.features.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-700 p-5 text-center text-sm text-slate-500">
                    No features added.
                  </div>
                ) : (
                  form.features.map((feature, index) => (
                    <div
                      key={index}
                      className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-3 md:grid-cols-[1fr_1fr_auto]"
                    >
                      <input
                        value={feature.key}
                        onChange={(e) => updateFeature(index, "key", e.target.value)}
                        className={inputBase}
                        placeholder="WEBHOOK_EXECUTION"
                      />

                      <input
                        value={feature.value}
                        onChange={(e) => updateFeature(index, "value", e.target.value)}
                        className={inputBase}
                        placeholder="ENABLED"
                      />

                      <button
                        type="button"
                        onClick={() => removeFeature(index)}
                        className={dangerBtn}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            <section className={sectionBase}>
              <h2 className="text-base font-bold">Payload Preview</h2>
              <p className="mt-1 text-sm text-slate-500">
                This is what will be sent to backend.
              </p>

              <pre className="mt-4 max-h-[580px] overflow-auto rounded-2xl border border-slate-800 bg-black/30 p-4 text-xs leading-5 text-slate-300">
                {JSON.stringify(
                  isEdit ? buildUpdatePayload(form) : buildCreatePayload(form),
                  null,
                  2
                )}
              </pre>
            </section>

            <section className={sectionBase}>
              <h2 className="text-base font-bold">Backend Body Format</h2>

              <div className="mt-4 space-y-3 text-sm text-slate-400">
                <div>
                  <span className="font-semibold text-slate-200">Create:</span>{" "}
                  sends name, description, isActive, metadata, planTypeCode,
                  marketCode, pricing, limits, features and strategyId.
                </div>

                <div>
                  <span className="font-semibold text-slate-200">Update:</span>{" "}
                  sends updated fields using same structure.
                </div>

                <div>
                  <span className="font-semibold text-slate-200">Delete:</span>{" "}
                  handled from listing page using planId.
                </div>
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}