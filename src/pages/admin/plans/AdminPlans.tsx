import React, { useMemo, useState } from "react";
import { Modal, message } from "antd";
import {
  Eye,
  MoreVertical,
  Plus,
  Edit3,
  Trash2,
  RefreshCcw,
  Search,
  IndianRupee,
  Activity,
  ShieldCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  useAdminDeletePlanMutation,
  useAdminGetPlanQuery,
  useAdminGetPlansQuery,
  type SubscriptionPlan,
  type PlanFeatureRow,
} from "../../../services/subscriptionPlanApi";

type MarketFilter = "" | "FOREX" | "CRYPTO" | "INDIAN";
type StatusFilter = "" | "true" | "false";

const inputBase =
  "w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10";

const selectBase = inputBase;

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed";

const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed";

const chip =
  "inline-flex items-center rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300";

const activeChip =
  "inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-300";

const inactiveChip =
  "inline-flex items-center rounded-full border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-xs font-bold text-red-300";

function formatINR(value: any) {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "₹0";
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function formatDate(value?: string) {
  if (!value) return "—";

  try {
    return new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
}

function unwrapPlans(data: any): { rows: SubscriptionPlan[]; total: number } {
  const raw = data?.data;

  if (Array.isArray(raw?.[0]) && typeof raw?.[1] === "number") {
    return {
      rows: raw[0] ?? [],
      total: raw[1] ?? raw[0]?.length ?? 0,
    };
  }

  if (Array.isArray(raw)) {
    return {
      rows: raw,
      total: raw.length,
    };
  }

  return {
    rows: [],
    total: 0,
  };
}

function getMarketCode(plan: SubscriptionPlan) {
  return (
    plan.market?.code ??
    plan.marketCode ??
    plan.metadata?.market ??
    "—"
  ).toString();
}

function getMarketName(plan: SubscriptionPlan) {
  return plan.market?.name ?? getMarketCode(plan);
}

function getPlanTypeCode(plan: SubscriptionPlan) {
  return (plan.planType?.code ?? plan.planTypeCode ?? "—").toString();
}

function getPlanTypeName(plan: SubscriptionPlan) {
  return plan.planType?.name ?? getPlanTypeCode(plan);
}

function featureArrayToObject(features: any): Record<string, any> {
  if (!features) return {};

  if (Array.isArray(features)) {
    return features.reduce((acc: Record<string, any>, item: PlanFeatureRow) => {
      if (item?.featureKey) {
        acc[item.featureKey] = item.featureValue;
      }

      return acc;
    }, {});
  }

  if (typeof features === "object") return features;

  return {};
}

function getFeatureText(plan: SubscriptionPlan, key: string) {
  const obj = featureArrayToObject(plan.features);
  return obj[key] ?? "—";
}

function getStrategyName(plan: SubscriptionPlan) {
  if (plan.strategy?.name) return plan.strategy.name;

  const first = plan.planStrategies?.[0]?.strategy;
  if (first?.name) return first.name;

  return "—";
}

function getStrategyCode(plan: SubscriptionPlan) {
  if (plan.strategy?.strategyCode) return plan.strategy.strategyCode;

  const first = plan.planStrategies?.[0]?.strategy;
  if (first?.strategyCode) return first.strategyCode;

  return "—";
}

function DarkModalShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[18px] border border-slate-800 bg-slate-950 shadow-2xl">
      {children}
    </div>
  );
}

function PlanDetailsModal({
  planId,
  open,
  onClose,
}: {
  planId: number | null;
  open: boolean;
  onClose: () => void;
}) {
  const { data, isLoading } = useAdminGetPlanQuery(planId as number, {
    skip: !open || !planId,
  });

  const plan = data?.data;
  const featureObj = featureArrayToObject(plan?.features);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={920}
      centered
      destroyOnClose
      title={null}
      closable={false}
      modalRender={(node) => <DarkModalShell>{node}</DarkModalShell>}
      bodyStyle={{
        padding: 0,
        background: "#020617",
      }}
    >
      <div className="overflow-hidden rounded-[18px] bg-slate-950 text-slate-100">
        <div className="border-b border-slate-800 bg-slate-950 px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold">
                {isLoading ? "Loading plan..." : plan?.name ?? "Plan Details"}
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Complete admin plan information from backend.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {plan ? (
                <span className={plan.isActive ? activeChip : inactiveChip}>
                  {plan.isActive ? "ACTIVE" : "INACTIVE"}
                </span>
              ) : null}

              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="p-6 text-sm text-slate-400">Loading...</div>
        ) : !plan ? (
          <div className="p-6 text-sm text-red-300">Plan not found.</div>
        ) : (
          <div className="max-h-[72vh] overflow-auto p-6">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
                <div className="text-xs text-slate-500">Market</div>
                <div className="mt-1 text-base font-bold">
                  {getMarketName(plan)}
                </div>
                <div className="text-xs text-slate-400">
                  {getMarketCode(plan)}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
                <div className="text-xs text-slate-500">Plan Type</div>
                <div className="mt-1 text-base font-bold">
                  {getPlanTypeName(plan)}
                </div>
                <div className="text-xs text-slate-400">
                  {getPlanTypeCode(plan)}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
                <div className="text-xs text-slate-500">Price</div>
                <div className="mt-1 text-base font-bold text-emerald-300">
                  {plan.pricing?.isFree
                    ? "Free"
                    : formatINR(plan.pricing?.priceInr)}
                </div>
                <div className="text-xs text-slate-400">
                  {plan.pricing?.currency ?? "INR"} /{" "}
                  {plan.pricing?.interval ?? "monthly"}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="text-xs text-slate-500">Description</div>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {plan.description || "—"}
              </p>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold">
                  <Activity size={16} className="text-emerald-300" />
                  Strategy
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Name</span>
                    <span className="text-right text-slate-200">
                      {getStrategyName(plan)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Code</span>
                    <span className="text-right text-slate-200">
                      {getStrategyCode(plan)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Attached Count</span>
                    <span className="text-right text-slate-200">
                      {plan.planStrategies?.length ?? 0}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold">
                  <ShieldCheck size={16} className="text-emerald-300" />
                  Limits
                </div>

                {plan.limits ? (
                  <div className="space-y-2 text-sm">
                    {Object.entries(plan.limits).map(([key, value]) => (
                      <div key={key} className="flex justify-between gap-4">
                        <span className="text-slate-500">{key}</span>
                        <span className="text-right text-slate-200">
                          {String(value ?? "—")}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-slate-500">
                    No limits configured.
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="mb-3 text-sm font-bold">Features</div>

              {Object.keys(featureObj).length === 0 ? (
                <div className="text-sm text-slate-500">
                  No features configured.
                </div>
              ) : (
                <div className="grid gap-2 md:grid-cols-2">
                  {Object.entries(featureObj).map(([key, value]) => (
                    <div
                      key={key}
                      className="flex justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2 text-sm"
                    >
                      <span className="text-slate-400">{key}</span>
                      <span className="text-right font-semibold text-slate-200">
                        {String(value)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
                <div className="text-xs text-slate-500">Created</div>
                <div className="mt-1 text-sm text-slate-200">
                  {formatDate(plan.createdAt)}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
                <div className="text-xs text-slate-500">Updated</div>
                <div className="mt-1 text-sm text-slate-200">
                  {formatDate(plan.updatedAt)}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="mb-3 text-sm font-bold">Raw Metadata</div>
              <pre className="max-h-60 overflow-auto rounded-xl bg-black/30 p-3 text-xs text-slate-300">
                {JSON.stringify(plan.metadata ?? {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default function AdminPlans() {
  const nav = useNavigate();

  const [page, setPage] = useState(1);
  const [chunkSize] = useState(10);
  const [searchParam, setSearchParam] = useState("");
  const [marketCode, setMarketCode] = useState<MarketFilter>("");
  const [isActive, setIsActive] = useState<StatusFilter>("");

  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [detailsPlanId, setDetailsPlanId] = useState<number | null>(null);
  const [deletePlanId, setDeletePlanId] = useState<number | null>(null);

  const queryParams = useMemo(() => {
    return {
      chunkSize,
      initialOffset: (page - 1) * chunkSize,
      searchParam: searchParam.trim() || undefined,
      marketCode: marketCode || undefined,
      isActive: isActive === "" ? undefined : isActive === "true",
    };
  }, [chunkSize, page, searchParam, marketCode, isActive]);

  const { data, isLoading, isFetching, refetch } =
    useAdminGetPlansQuery(queryParams);

  const [deletePlan, { isLoading: deleting }] =
    useAdminDeletePlanMutation();

  const { rows, total } = unwrapPlans(data);
  const loading = isLoading || isFetching;
  const totalPages = Math.max(1, Math.ceil(total / chunkSize));

  const summary = useMemo(() => {
    const active = rows.filter((p) => p.isActive).length;
    const forex = rows.filter((p) => getMarketCode(p) === "FOREX").length;
    const crypto = rows.filter((p) => getMarketCode(p) === "CRYPTO").length;
    const indian = rows.filter((p) => getMarketCode(p) === "INDIAN").length;

    return { active, forex, crypto, indian };
  }, [rows]);

  const resetFilters = () => {
    setSearchParam("");
    setMarketCode("");
    setIsActive("");
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!deletePlanId) return;

    try {
      await deletePlan(deletePlanId).unwrap();
      message.success("Plan deleted successfully");
      setDeletePlanId(null);
      refetch();
    } catch (err: any) {
      message.error(err?.data?.message || "Failed to delete plan");
    }
  };

  return (
    <div className="space-y-6 text-slate-100">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Subscription Plans
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Manage market plans, pricing, limits, features and attached strategy.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => refetch()} className={btnBase}>
            <RefreshCcw size={16} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => nav("/admin/plans/new")}
            className={primaryBtn}
          >
            <Plus size={16} />
            Add Plan
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="text-xs text-slate-500">Total Plans</div>
          <div className="mt-1 text-2xl font-bold">{total}</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="text-xs text-slate-500">Active</div>
          <div className="mt-1 text-2xl font-bold text-emerald-300">
            {summary.active}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="text-xs text-slate-500">Forex / Crypto</div>
          <div className="mt-1 text-2xl font-bold">
            {summary.forex} / {summary.crypto}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="text-xs text-slate-500">Indian</div>
          <div className="mt-1 text-2xl font-bold">{summary.indian}</div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_180px_180px_auto]">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              value={searchParam}
              onChange={(e) => {
                setSearchParam(e.target.value);
                setPage(1);
              }}
              placeholder="Search by plan name..."
              className={`${inputBase} pl-9`}
            />
          </div>

          <select
            value={marketCode}
            onChange={(e) => {
              setMarketCode(e.target.value as MarketFilter);
              setPage(1);
            }}
            className={selectBase}
          >
            <option value="">All Markets</option>
            <option value="FOREX">Forex</option>
            <option value="CRYPTO">Crypto</option>
            <option value="INDIAN">Indian</option>
          </select>

          <select
            value={isActive}
            onChange={(e) => {
              setIsActive(e.target.value as StatusFilter);
              setPage(1);
            }}
            className={selectBase}
          >
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>

          <button type="button" onClick={resetFilters} className={btnBase}>
            Reset
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/40">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-slate-950/70">
              <tr className="text-left">
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Plan
                </th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Market
                </th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Pricing
                </th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Features
                </th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Strategy
                </th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800">
              {loading ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    <td className="px-4 py-4">
                      <div className="h-4 w-44 rounded bg-slate-800" />
                      <div className="mt-2 h-3 w-64 rounded bg-slate-800" />
                    </td>

                    <td className="px-4 py-4">
                      <div className="h-6 w-24 rounded-full bg-slate-800" />
                    </td>

                    <td className="px-4 py-4">
                      <div className="h-4 w-24 rounded bg-slate-800" />
                    </td>

                    <td className="px-4 py-4">
                      <div className="h-4 w-36 rounded bg-slate-800" />
                    </td>

                    <td className="px-4 py-4">
                      <div className="h-4 w-40 rounded bg-slate-800" />
                    </td>

                    <td className="px-4 py-4">
                      <div className="h-6 w-20 rounded-full bg-slate-800" />
                    </td>

                    <td className="px-4 py-4">
                      <div className="ml-auto h-8 w-10 rounded bg-slate-800" />
                    </td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    No plans found.
                  </td>
                </tr>
              ) : (
                rows.map((plan) => {
                  const market = getMarketCode(plan);
                  const type = getPlanTypeCode(plan);
                  const maxAccounts = getFeatureText(plan, "max_accounts");
                  const maxStrategies = getFeatureText(plan, "max_strategies");

                  return (
                    <tr
                      key={plan.id}
                      className="transition hover:bg-slate-950/40"
                    >
                      <td className="px-4 py-4">
                        <div className="font-bold text-slate-100">
                          {plan.name}
                        </div>

                        <div className="mt-1 max-w-[420px] truncate text-xs text-slate-500">
                          {plan.description || "—"}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <span className={chip}>ID: {plan.id}</span>
                          <span className={chip}>{type}</span>

                          {plan.metadata?.tier ? (
                            <span className={chip}>
                              Tier: {String(plan.metadata.tier)}
                            </span>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className={chip}>{market}</span>
                        <div className="mt-1 text-xs text-slate-500">
                          {getMarketName(plan)}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1 font-bold text-emerald-300">
                          <IndianRupee size={14} />
                          {plan.pricing?.isFree
                            ? "Free"
                            : formatINR(plan.pricing?.priceInr)}
                        </div>

                        <div className="mt-1 text-xs text-slate-500">
                          {plan.pricing?.currency ?? "INR"} /{" "}
                          {plan.pricing?.interval ?? "monthly"}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="space-y-1 text-xs">
                          <div className="text-slate-400">
                            Accounts:{" "}
                            <span className="font-bold text-slate-200">
                              {maxAccounts}
                            </span>
                          </div>

                          <div className="text-slate-400">
                            Strategies:{" "}
                            <span className="font-bold text-slate-200">
                              {maxStrategies}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="max-w-[220px] truncate text-sm font-semibold text-slate-200">
                          {getStrategyName(plan)}
                        </div>

                        <div className="max-w-[220px] truncate text-xs text-slate-500">
                          {getStrategyCode(plan)}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={plan.isActive ? activeChip : inactiveChip}
                        >
                          {plan.isActive ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </td>

                      <td className="relative px-4 py-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId(
                              openMenuId === plan.id ? null : plan.id
                            )
                          }
                          className={btnBase}
                        >
                          <MoreVertical size={16} />
                        </button>

                        {openMenuId === plan.id ? (
                          <div
                            className="absolute right-4 z-30 mt-2 w-44 overflow-hidden rounded-xl border border-slate-700 bg-slate-950 shadow-2xl"
                            onMouseLeave={() => setOpenMenuId(null)}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDetailsPlanId(plan.id);
                              }}
                              className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm text-slate-200 hover:bg-slate-900"
                            >
                              <Eye size={14} />
                              View Details
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                nav(`/admin/plans/${plan.id}`);
                              }}
                              className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm text-slate-200 hover:bg-slate-900"
                            >
                              <Edit3 size={14} />
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDeletePlanId(plan.id);
                              }}
                              className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm text-red-300 hover:bg-red-500/10"
                            >
                              <Trash2 size={14} />
                              Delete
                            </button>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-800 bg-slate-950/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-500">
            Page <span className="font-bold text-slate-300">{page}</span> of{" "}
            <span className="font-bold text-slate-300">{totalPages}</span> ·
            Total <span className="font-bold text-slate-300">{total}</span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={btnBase}
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className={btnBase}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <PlanDetailsModal
        open={!!detailsPlanId}
        planId={detailsPlanId}
        onClose={() => setDetailsPlanId(null)}
      />

      <Modal
        open={!!deletePlanId}
        onCancel={() => setDeletePlanId(null)}
        onOk={confirmDelete}
        confirmLoading={deleting}
        okText="Delete"
        cancelText="Cancel"
        okButtonProps={{ danger: true }}
        title="Delete plan?"
        centered
      >
        <p>
          This will call:
          <br />
          <code>/admin/plans/subscription-plan/{deletePlanId}</code>
        </p>
      </Modal>
    </div>
  );
}