import React, { useMemo, useState } from "react";
import { Modal, message } from "antd";
import { MoreVertical, Plus, Edit3, Trash2, RefreshCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  useAdminDeletePlanMutation,
  useAdminGetPlansQuery,
  type MarketCategory,
  type ExecutionFlow,
  type BillingInterval,
  type SubscriptionPlan,
} from "../../../services/subscriptionPlanApi";

const statusColors: Record<string, string> = {
  active: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
  inactive: "bg-red-500/20 text-red-300 border-red-400/40",
};

const categoryLabels: Record<string, string> = {
  FOREX: "Forex",
  INDIA: "Indian Market",
  CRYPTO: "Crypto",
};

const flowLabels: Record<string, string> = {
  PINE_CONNECTOR: "Pine Connector",
  MANAGED: "Managed",
  API: "API",
};

const intervalLabels: Record<string, string> = {
  monthly: "monthly",
  yearly: "yearly",
  lifetime: "lifetime",
};

const formatINR = (priceCents: number) => {
  const rupees = Math.round(priceCents / 100);
  return `₹${rupees.toLocaleString("en-IN")}`;
};

const inputBase =
  "w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10";
const selectBase =
  "w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10";
const btnBase =
  "px-4 py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 transition disabled:opacity-60 disabled:cursor-not-allowed";

const AdminPlans: React.FC = () => {
  const nav = useNavigate();

  // filters
  const [searchParam, setSearchParam] = useState("");
  const [category, setCategory] = useState<MarketCategory | undefined>();
  const [executionFlow, setExecutionFlow] = useState<ExecutionFlow | undefined>();
  const [interval, setInterval] = useState<BillingInterval | undefined>();
  const [isActive, setIsActive] = useState<boolean | undefined>();

  // pagination (server side)
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const query = useMemo(() => {
    return {
      chunkSize: pageSize,
      initialOffset: (page - 1) * pageSize,
      searchParam: searchParam?.trim() || undefined,
      category,
      executionFlow,
      interval,
      isActive,
    };
  }, [page, pageSize, searchParam, category, executionFlow, interval, isActive]);

  const { data, isLoading, refetch, isFetching } = useAdminGetPlansQuery(query);
  const [deletePlan, { isLoading: deleting }] = useAdminDeletePlanMutation();

  // backend returns: { data: [rows, total] }
  const rows: SubscriptionPlan[] = (data?.data?.[0] as any) || [];
  const total = (data?.data?.[1] as any) || 0;

  // delete modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [planToDelete, setPlanToDelete] = useState<SubscriptionPlan | null>(null);

  // action dropdown (simple)
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  const confirmDelete = (plan: SubscriptionPlan) => {
    setPlanToDelete(plan);
    setDeleteModalOpen(true);
    setOpenMenuId(null);
  };

  const onDelete = async () => {
    if (!planToDelete) return;

    try {
      await deletePlan(planToDelete.id).unwrap();
      message.success("Plan deactivated");
      setDeleteModalOpen(false);
      setPlanToDelete(null);
      refetch();
    } catch (e: any) {
      message.error(e?.data?.message || "Failed to delete plan");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const loading = isLoading || isFetching;

  const resetFilters = () => {
    setSearchParam("");
    setCategory(undefined);
    setExecutionFlow(undefined);
    setInterval(undefined);
    setIsActive(undefined);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            Subscription Plans
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Plans separated by Forex, Indian Market & Crypto + Flow enforcement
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

      {/* FILTERS PANEL */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="text-xs text-slate-400">Search</label>
            <input
              placeholder="Search by name / planCode"
              value={searchParam}
              onChange={(e) => {
                setSearchParam(e.target.value);
                setPage(1);
              }}
              className={inputBase}
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">Category</label>
            <select
              value={category ?? ""}
              onChange={(e) => {
                const v = e.target.value || "";
                setCategory((v ? (v as MarketCategory) : undefined) as any);
                setPage(1);
              }}
              className={selectBase}
            >
              <option value="">All</option>
              <option value="FOREX">Forex</option>
              <option value="INDIA">Indian Market</option>
              <option value="CRYPTO">Crypto</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">Flow</label>
            <select
              value={executionFlow ?? ""}
              onChange={(e) => {
                const v = e.target.value || "";
                setExecutionFlow((v ? (v as ExecutionFlow) : undefined) as any);
                setPage(1);
              }}
              className={selectBase}
            >
              <option value="">All</option>
              <option value="PINE_CONNECTOR">Pine Connector</option>
              <option value="MANAGED">Managed</option>
              <option value="API">API</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">Interval</label>
            <select
              value={interval ?? ""}
              onChange={(e) => {
                const v = e.target.value || "";
                setInterval((v ? (v as BillingInterval) : undefined) as any);
                setPage(1);
              }}
              className={selectBase}
            >
              <option value="">All</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="lifetime">Lifetime</option>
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

      {/* TABLE (custom) */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-slate-900/70">
              <tr className="text-left">
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Plan</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Category</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Flow</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Price</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Limits</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Status</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Flags</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400 text-right">
                  Actions
                </th>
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
                    <td className="px-4 py-4">
                      <div className="h-4 w-20 bg-slate-800 rounded" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-24 bg-slate-800 rounded" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-28 bg-slate-800 rounded" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-3 w-32 bg-slate-800 rounded" />
                      <div className="h-3 w-24 bg-slate-800 rounded mt-2" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-6 w-20 bg-slate-800 rounded-full" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-6 w-28 bg-slate-800 rounded" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-9 w-12 bg-slate-800 rounded ml-auto" />
                    </td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500 text-sm">
                    No plans found for the selected filters.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const status = r.isActive ? "active" : "inactive";
                  const ff = r.featureFlags || {};
                  const keys = Object.keys(ff).filter((k) => !!ff[k]);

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

                      {/* Category */}
                      <td className="px-4 py-4">
                        <span className="text-slate-300 text-sm">
                          {categoryLabels[String(r.category)] || String(r.category)}
                        </span>
                      </td>

                      {/* Flow */}
                      <td className="px-4 py-4">
                        <span className="text-slate-300 text-sm">
                          {flowLabels[String(r.executionFlow)] || String(r.executionFlow)}
                        </span>
                      </td>

                      {/* Price */}
                      <td className="px-4 py-4">
                        <span className="text-emerald-300 font-semibold">
                          {formatINR(r.priceCents)} /{" "}
                          {intervalLabels[r.interval] || r.interval}
                        </span>
                      </td>

                      {/* Limits */}
                      <td className="px-4 py-4">
                        <div className="text-xs text-slate-400 space-y-1">
                          <div>
                            Strategies:{" "}
                            <span className="text-slate-200 font-medium">
                              {r.maxActiveStrategies ?? "-"}
                            </span>
                          </div>
                          <div>
                            Accounts:{" "}
                            <span className="text-slate-200 font-medium">
                              {r.maxConnectedAccounts ?? "-"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4">
                        <span
                          className={`px-2 py-1 rounded-full border text-xs uppercase tracking-wide ${statusColors[status]}`}
                        >
                          {status}
                        </span>
                      </td>

                      {/* Flags */}
                      <td className="px-4 py-4">
                        {keys.length === 0 ? (
                          <span className="text-xs text-slate-500">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {keys.slice(0, 3).map((k) => (
                              <span
                                key={k}
                                className="px-2 py-1 rounded-md text-xs bg-slate-800 text-slate-200 border border-slate-700"
                              >
                                {k}
                              </span>
                            ))}
                            {keys.length > 3 && (
                              <span className="px-2 py-1 rounded-md text-xs bg-slate-800 text-slate-200 border border-slate-700">
                                +{keys.length - 3}
                              </span>
                            )}
                          </div>
                        )}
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

        {/* PAGINATION (custom) */}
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
          This will hide the plan from public listing. Existing subscriptions can still be handled safely.
        </p>
      </Modal>
    </div>
  );
};

export default AdminPlans;
