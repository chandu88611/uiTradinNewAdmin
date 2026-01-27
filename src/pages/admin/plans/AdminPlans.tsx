/* ================================
   AdminPlans.tsx (v2 – tier plans)
   ================================ */

import React, { useMemo, useState } from "react";
import { Modal, message } from "antd";
import { MoreVertical, Plus, Edit3, Trash2, RefreshCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  useAdminDeletePlanMutation,
  useAdminGetPlansQuery,
  type SubscriptionPlan,
} from "../../../services/subscriptionPlanApi";

type PlanType = "BASIC" | "PRO" | "ELITE" | "BUNDLE";
type MarketCode = "NSE" | "BSE" | "FOREX" | "CRYPTO";
type BillingCycle = "MONTHLY" | "YEARLY";

const statusColors: Record<string, string> = {
  active: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
  inactive: "bg-red-500/20 text-red-300 border-red-400/40",
};

const planTypeLabel: Record<PlanType, string> = {
  BASIC: "Basic",
  PRO: "Pro",
  ELITE: "Elite",
  BUNDLE: "Bundle",
};

const marketLabel: Record<MarketCode, string> = {
  NSE: "NSE",
  BSE: "BSE",
  FOREX: "Forex",
  CRYPTO: "Crypto",
};

const formatINR = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

// ------------ Helpers to support BOTH shapes (old + new) -------------
const getMeta = (p: any): Record<string, any> => (p?.metadata && typeof p.metadata === "object" ? p.metadata : {});
const getFeatures = (p: any): Record<string, any> =>
  (p?.features && typeof p.features === "object" ? p.features : p?.featureFlags && typeof p.featureFlags === "object" ? p.featureFlags : {});

const getPlanType = (p: any): PlanType => {
  const meta = getMeta(p);
  const v = (p?.plan_type ?? meta?.plan_type ?? p?.planType ?? "").toString().toUpperCase();
  return (["BASIC", "PRO", "ELITE", "BUNDLE"].includes(v) ? v : "BASIC") as PlanType;
};

const getIncludedMarkets = (p: any): MarketCode[] => {
  const meta = getMeta(p);

  // v2 array could be: [{id,code,name}] OR ["NSE","BSE"]
  const arr = p?.included_markets ?? meta?.included_markets ?? [];
  if (Array.isArray(arr)) {
    const codes = arr
      .map((x: any) => (typeof x === "string" ? x : x?.code))
      .filter(Boolean)
      .map((s: string) => s.toUpperCase());
    const uniq = Array.from(new Set(codes));
    return uniq.filter((c) => ["NSE", "BSE", "FOREX", "CRYPTO"].includes(c)) as MarketCode[];
  }
  return [];
};

const getPricing = (p: any): Partial<Record<BillingCycle, number>> => {
  // v2: pricing: [{billing_cycle:"MONTHLY", price_inr: 799}]
  if (Array.isArray(p?.pricing)) {
    const out: Partial<Record<BillingCycle, number>> = {};
    for (const pr of p.pricing) {
      const cycle = (pr?.billing_cycle ?? pr?.billingCycle ?? "").toString().toUpperCase();
      const price = Number(pr?.price_inr ?? pr?.priceInr ?? pr?.price ?? 0);
      if (cycle === "MONTHLY") out.MONTHLY = price;
      if (cycle === "YEARLY") out.YEARLY = price;
    }
    return out;
  }

  // old: priceCents + interval
  if (p?.priceCents != null) {
    const price = Math.round(Number(p.priceCents) / 100);
    const interval = (p?.interval ?? "").toString().toLowerCase();
    if (interval === "monthly") return { MONTHLY: price };
    if (interval === "yearly") return { YEARLY: price };
  }

  return {};
};

const getLimits = (p: any): Record<string, any> => {
  // v2: limits object
  if (p?.limits && typeof p.limits === "object") return p.limits;
  // old: flat fields
  return {
    min_balance: p?.minBalance ?? p?.minBalanceInr ?? null,
    max_daily_trade: p?.maxDailyTrade ?? null,
    max_lot_per_trade: p?.maxLotPerTrade ?? null,
    max_trades_per_week: p?.maxTradesPerWeek ?? null,
    max_connected_accounts: p?.maxConnectedAccounts ?? null,
    max_copy_following_accounts: p?.maxCopyFollowingAccounts ?? null,
  };
};

const getModules = (p: any) => {
  const meta = getMeta(p);
  const features = getFeatures(p);
  // prefer explicit v2 in metadata.modules; fallback to features
  const m = (meta?.modules && typeof meta.modules === "object" ? meta.modules : {}) as Record<string, any>;

  // allow string "true"/"false" too
  const b = (v: any) => v === true || v === "true" || v === 1 || v === "1";

  return {
    strategies_enabled: b(m?.strategies_enabled ?? features?.strategies_enabled ?? meta?.strategies_enabled),
    copy_trading: b(m?.copy_trading ?? features?.copy_trading ?? features?.copyTrading),
    priority_support: b(m?.priority_support ?? features?.priority_support ?? features?.prioritySupport),
    alerts_source: (meta?.alerts_source ?? features?.alerts_source ?? "").toString() || "—",
  };
};

// UI constants
const inputBase =
  "w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10";
const selectBase = inputBase;
const btnBase =
  "px-4 py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 transition disabled:opacity-60 disabled:cursor-not-allowed";

const chip =
  "inline-flex items-center rounded-full border border-slate-700 bg-slate-950/40 px-2.5 py-1 text-[11px] text-slate-200";

const AdminPlans: React.FC = () => {
  const nav = useNavigate();

  // v2 filters
  const [searchParam, setSearchParam] = useState("");
  const [planType, setPlanType] = useState<PlanType | undefined>();
  const [market, setMarket] = useState<MarketCode | undefined>();
  const [billing, setBilling] = useState<BillingCycle | undefined>();
  const [isActive, setIsActive] = useState<boolean | undefined>();

  // pagination
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const query = useMemo(() => {
    return {
      chunkSize: pageSize,
      initialOffset: (page - 1) * pageSize,
      searchParam: searchParam?.trim() || undefined,
      planType,
      market,
      billingCycle: billing,
      isActive,
    };
  }, [page, pageSize, searchParam, planType, market, billing, isActive]);

  // NOTE: cast because your service types may still be legacy
  const { data, isLoading, refetch, isFetching } = useAdminGetPlansQuery(query as any);
  const [deletePlan, { isLoading: deleting }] = useAdminDeletePlanMutation();

  const rows: SubscriptionPlan[] = (data?.data?.[0] as any) || [];
  const total = (data?.data?.[1] as any) || 0;

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [planToDelete, setPlanToDelete] = useState<SubscriptionPlan | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  const confirmDelete = (plan: SubscriptionPlan) => {
    setPlanToDelete(plan);
    setDeleteModalOpen(true);
    setOpenMenuId(null);
  };

  const onDelete = async () => {
    if (!planToDelete) return;
    try {
      await deletePlan((planToDelete as any).id).unwrap();
      message.success("Plan deactivated");
      setDeleteModalOpen(false);
      setPlanToDelete(null);
      refetch();
    } catch (e: any) {
      message.error(e?.data?.message || "Failed to deactivate plan");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const loading = isLoading || isFetching;

  const resetFilters = () => {
    setSearchParam("");
    setPlanType(undefined);
    setMarket(undefined);
    setBilling(undefined);
    setIsActive(undefined);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">Plans</h1>
          <p className="text-slate-400 text-sm mt-1">
            v2: Tier-based plans (Basic/Pro/Elite/Bundle) + included markets + limits + modules.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
          >
            <RefreshCcw size={16} />
            Refresh
          </button>

          <button
            onClick={() => nav("/admin/plans/new")}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400"
          >
            <Plus size={16} /> Add Plan
          </button>
        </div>
      </div>

      {/* FILTERS */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="text-xs text-slate-400">Search</label>
            <input
              placeholder="Search by name / code"
              value={searchParam}
              onChange={(e) => {
                setSearchParam(e.target.value);
                setPage(1);
              }}
              className={inputBase}
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">Plan Type</label>
            <select
              value={planType ?? ""}
              onChange={(e) => {
                const v = e.target.value || "";
                setPlanType(v ? (v as PlanType) : undefined);
                setPage(1);
              }}
              className={selectBase}
            >
              <option value="">All</option>
              <option value="BASIC">Basic</option>
              <option value="PRO">Pro</option>
              <option value="ELITE">Elite</option>
              <option value="BUNDLE">Bundle</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">Market</label>
            <select
              value={market ?? ""}
              onChange={(e) => {
                const v = e.target.value || "";
                setMarket(v ? (v as MarketCode) : undefined);
                setPage(1);
              }}
              className={selectBase}
            >
              <option value="">All</option>
              <option value="NSE">NSE</option>
              <option value="BSE">BSE</option>
              <option value="FOREX">Forex</option>
              <option value="CRYPTO">Crypto</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">Billing</label>
            <select
              value={billing ?? ""}
              onChange={(e) => {
                const v = e.target.value || "";
                setBilling(v ? (v as BillingCycle) : undefined);
                setPage(1);
              }}
              className={selectBase}
            >
              <option value="">All</option>
              <option value="MONTHLY">Monthly</option>
              <option value="YEARLY">Yearly</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">Status</label>
            <select
              value={typeof isActive === "boolean" ? String(isActive) : ""}
              onChange={(e) => {
                const v = e.target.value;
                setIsActive(v === "" ? undefined : v === "true");
                setPage(1);
              }}
              className={selectBase}
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <button onClick={resetFilters} className={btnBase}>
            Reset Filters
          </button>

          {loading ? (
            <span className="text-xs text-slate-500">Loading…</span>
          ) : (
            <span className="text-xs text-slate-500">
              Showing <span className="text-slate-300">{rows.length}</span> of{" "}
              <span className="text-slate-300">{total}</span>
            </span>
          )}
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-slate-900/70">
              <tr className="text-left">
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Plan</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Type</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Markets</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Pricing</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Limits</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Modules</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Status</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-4">
                      <div className="h-4 w-40 bg-slate-800 rounded" />
                      <div className="h-3 w-28 bg-slate-800 rounded mt-2" />
                    </td>
                    <td className="px-4 py-4"><div className="h-4 w-16 bg-slate-800 rounded" /></td>
                    <td className="px-4 py-4"><div className="h-4 w-44 bg-slate-800 rounded" /></td>
                    <td className="px-4 py-4"><div className="h-4 w-28 bg-slate-800 rounded" /></td>
                    <td className="px-4 py-4"><div className="h-4 w-40 bg-slate-800 rounded" /></td>
                    <td className="px-4 py-4"><div className="h-4 w-40 bg-slate-800 rounded" /></td>
                    <td className="px-4 py-4"><div className="h-6 w-20 bg-slate-800 rounded-full" /></td>
                    <td className="px-4 py-4"><div className="h-9 w-12 bg-slate-800 rounded ml-auto" /></td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500 text-sm">
                    No plans found for the selected filters.
                  </td>
                </tr>
              ) : (
                rows.map((r: any) => {
                  const status = r.isActive ? "active" : "inactive";
                  const type = getPlanType(r);
                  const mkts = getIncludedMarkets(r);
                  const pricing = getPricing(r);
                  const limits = getLimits(r);
                  const mods = getModules(r);

                  return (
                    <tr key={r.id} className="hover:bg-slate-900/60 transition">
                      {/* Plan */}
                      <td className="px-4 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-100">{r.name}</span>
                          <span className="text-[11px] text-slate-400">
                            Code: <span className="text-slate-300">{r.planCode}</span>
                          </span>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="px-4 py-4">
                        <span className={chip}>{planTypeLabel[type]}</span>
                      </td>

                      {/* Markets */}
                      <td className="px-4 py-4">
                        {mkts.length === 0 ? (
                          <span className="text-xs text-slate-500">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {mkts.slice(0, 4).map((m) => (
                              <span key={m} className={chip}>{marketLabel[m]}</span>
                            ))}
                            {mkts.length > 4 ? <span className={chip}>+{mkts.length - 4}</span> : null}
                          </div>
                        )}
                      </td>

                      {/* Pricing */}
                      <td className="px-4 py-4">
                        <div className="text-sm text-slate-200 font-semibold">
                          {pricing.MONTHLY != null ? (
                            <div className="text-emerald-300">M: {formatINR(pricing.MONTHLY)}</div>
                          ) : (
                            <div className="text-slate-500">M: —</div>
                          )}
                          {pricing.YEARLY != null ? (
                            <div className="text-emerald-300">Y: {formatINR(pricing.YEARLY)}</div>
                          ) : (
                            <div className="text-slate-500">Y: —</div>
                          )}
                        </div>
                      </td>

                      {/* Limits */}
                      <td className="px-4 py-4">
                        <div className="text-xs text-slate-400 space-y-1">
                          <div>
                            Accounts:{" "}
                            <span className="text-slate-200 font-medium">
                              {limits.max_connected_accounts ?? limits.maxConnectedAccounts ?? "—"}
                            </span>
                          </div>
                          <div>
                            Copy follows:{" "}
                            <span className="text-slate-200 font-medium">
                              {limits.max_copy_following_accounts ?? limits.maxCopyFollowingAccounts ?? "—"}
                            </span>
                          </div>
                          <div>
                            Lot/Trade:{" "}
                            <span className="text-slate-200 font-medium">
                              {limits.max_lot_per_trade ?? limits.maxLotPerTrade ?? "—"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Modules */}
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span className={chip}>
                            Signals: <b className={mods.strategies_enabled ? "text-emerald-300" : "text-slate-400"}>{mods.strategies_enabled ? "ON" : "OFF"}</b>
                          </span>
                          <span className={chip}>
                            Copy: <b className={mods.copy_trading ? "text-emerald-300" : "text-slate-400"}>{mods.copy_trading ? "ON" : "OFF"}</b>
                          </span>
                          <span className={chip}>
                            Priority: <b className={mods.priority_support ? "text-emerald-300" : "text-slate-400"}>{mods.priority_support ? "ON" : "OFF"}</b>
                          </span>
                          <span className={chip}>Alerts: {mods.alerts_source}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4">
                        <span className={`px-2 py-1 rounded-full border text-xs uppercase tracking-wide ${statusColors[status]}`}>
                          {status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-4 text-right relative">
                        <button
                          onClick={() => setOpenMenuId(openMenuId === r.id ? null : r.id)}
                          className="p-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
                        >
                          <MoreVertical size={16} className="text-slate-300" />
                        </button>

                        {openMenuId === r.id && (
                          <div
                            className="absolute right-4 mt-2 w-44 bg-slate-900 border border-slate-700 rounded-xl shadow-xl overflow-hidden z-20"
                            onMouseLeave={() => setOpenMenuId(null)}
                          >
                            <button
                              onClick={() => {
                                setOpenMenuId(null);
                                nav(`/admin/plans/${r.id}`);
                              }}
                              className="w-full px-4 py-3 text-left text-sm text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                            >
                              <Edit3 size={14} /> Edit
                            </button>

                            <button
                              onClick={() => confirmDelete(r)}
                              className="w-full px-4 py-3 text-left text-sm text-red-400 hover:bg-slate-800 flex items-center gap-2"
                            >
                              <Trash2 size={14} /> Deactivate
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-800 bg-slate-900/30">
          <div className="text-xs text-slate-500">
            Page <span className="text-slate-300">{page}</span> of{" "}
            <span className="text-slate-300">{totalPages}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              className={btnBase}
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </button>

            <button
              className={btnBase}
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* DELETE */}
      <Modal
        title="Deactivate Plan"
        open={deleteModalOpen}
        onCancel={() => setDeleteModalOpen(false)}
        onOk={onDelete}
        okType="danger"
        okText={deleting ? "Deactivating..." : "Deactivate"}
        confirmLoading={deleting}
      >
        <p className="text-slate-300">
          Are you sure you want to deactivate{" "}
          <span className="text-red-400 font-semibold">{planToDelete?.name}</span>?
        </p>
        <p className="text-xs text-slate-500 mt-2">
          This hides the plan from listing. Existing subscriptions can still be handled safely.
        </p>
      </Modal>
    </div>
  );
};

export default AdminPlans;
