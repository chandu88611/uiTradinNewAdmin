import React, { useMemo, useState } from "react";
import { Modal, message } from "antd";
import {
  MoreVertical,
  Plus,
  RefreshCcw,
  Copy,
  Shield,
  Ban,
  KeyRound,
  CalendarClock,
} from "lucide-react";

import {
  useAdminGetSubscriptionsQuery,
  useAdminCreateSubscriptionMutation,
  useAdminUpdateSubscriptionStatusMutation,
  useAdminToggleSubscriptionExecutionMutation,
  useAdminRegenerateWebhookTokenMutation,
  type AdminSubscriptionsQuery,
  type SubscriptionStatusV2,
  type UserSubscriptionRow,
} from "../../../services/subscriptionsApi";

import {
  useAdminGetPlansQuery,
  type SubscriptionPlan,
} from "../../../services/subscriptionPlanApi";

const inputBase =
  "w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10";
const selectBase =
  "w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10";
const btnBase =
  "px-4 py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 transition disabled:opacity-60 disabled:cursor-not-allowed";

const statusColors: Record<string, string> = {
  trialing: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  active: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  past_due: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  paused: "bg-slate-500/15 text-slate-300 border-slate-400/30",
  liquidate_only: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/30",
  canceled: "bg-red-500/15 text-red-300 border-red-400/30",
  expired: "bg-red-500/15 text-red-300 border-red-400/30",
};

const statusLabel: Record<string, string> = {
  trialing: "Trial",
  active: "Active",
  past_due: "Past due",
  paused: "Paused",
  liquidate_only: "Liquidate only",
  canceled: "Canceled",
  expired: "Expired",
};

const formatDate = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};

const maskToken = (t?: string | null) => {
  if (!t) return "—";
  if (t.length <= 10) return t;
  return `${t.slice(0, 6)}…${t.slice(-4)}`;
};

const isExpiredByEndDate = (endDate?: string | null) => {
  if (!endDate) return false;
  const t = new Date(endDate).getTime();
  return Number.isFinite(t) && t < Date.now();
};

const AdminSubscriptions: React.FC = () => {
  // Filters
  const [search, setSearch] = useState(""); // user email/name (backend can ignore if not supported)
  const [statusV2, setStatusV2] = useState<SubscriptionStatusV2 | "">("");
  const [executionEnabled, setExecutionEnabled] = useState<boolean | undefined>(undefined);

  // Pagination
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const query: AdminSubscriptionsQuery = useMemo(() => {
    return {
      offset: (page - 1) * pageSize,
      limit: pageSize,
      search: search?.trim() || undefined,
      statusV2: statusV2 || undefined,
      executionEnabled,
    };
  }, [page, pageSize, search, statusV2, executionEnabled]);

  const { data, isLoading, isFetching, refetch } = useAdminGetSubscriptionsQuery(query);

  // Backend: { data: [rows, total] }
  const rows: UserSubscriptionRow[] = (data?.data?.[0] as any) || [];
  const total = (data?.data?.[1] as any) || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const loading = isLoading || isFetching;

  // Actions menu
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Modals: Create Subscription
  const [createOpen, setCreateOpen] = useState(false);
  const [createUserId, setCreateUserId] = useState<string>("");
  const [createPlanId, setCreatePlanId] = useState<string>("");
  const [createTrialDays, setCreateTrialDays] = useState<string>("");
  const [createAutoRenew, setCreateAutoRenew] = useState(true);

  const [adminCreate, { isLoading: creating }] = useAdminCreateSubscriptionMutation();

  // For plan dropdown (reuse your plans API)
  const plansQuery = useMemo(
    () => ({
      chunkSize: 50,
      initialOffset: 0,
      isActive: true,
    }),
    []
  );
  const { data: plansResp } = useAdminGetPlansQuery(plansQuery as any);
  const plans: SubscriptionPlan[] = (plansResp?.data?.[0] as any) || [];

  // Status modal
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<UserSubscriptionRow | null>(null);
  const [newStatus, setNewStatus] = useState<SubscriptionStatusV2>("active");
  const [liqUntil, setLiqUntil] = useState<string>(""); // ISO-ish

  const [updateStatus, { isLoading: updatingStatus }] = useAdminUpdateSubscriptionStatusMutation();

  // Execution modal
  const [execOpen, setExecOpen] = useState(false);
  const [execTarget, setExecTarget] = useState<UserSubscriptionRow | null>(null);
  const [execEnabledDraft, setExecEnabledDraft] = useState<boolean>(true);
  const [toggleExec, { isLoading: togglingExec }] = useAdminToggleSubscriptionExecutionMutation();

  // Token regen modal
  const [tokenOpen, setTokenOpen] = useState(false);
  const [tokenTarget, setTokenTarget] = useState<UserSubscriptionRow | null>(null);
  const [regenToken, { isLoading: regenerating }] = useAdminRegenerateWebhookTokenMutation();

  const resetFilters = () => {
    setSearch("");
    setStatusV2("");
    setExecutionEnabled(undefined);
    setPage(1);
  };

  const copyToClipboard = async (txt: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      message.success("Copied");
    } catch {
      message.error("Failed to copy");
    }
  };

  const onCreate = async () => {
    const userId = Number(createUserId);
    const planId = Number(createPlanId);
    const trialDays = createTrialDays ? Number(createTrialDays) : undefined;

    if (!Number.isFinite(userId) || userId <= 0) return message.error("Enter valid User ID");
    if (!Number.isFinite(planId) || planId <= 0) return message.error("Select a plan");

    try {
      await adminCreate({
        userId,
        planId,
        trialDays: trialDays && trialDays > 0 ? trialDays : undefined,
        autoRenew: createAutoRenew,
      }).unwrap();

      message.success("Subscription created");
      setCreateOpen(false);
      setCreateUserId("");
      setCreatePlanId("");
      setCreateTrialDays("");
      setCreateAutoRenew(true);
      refetch();
    } catch (e: any) {
      message.error(e?.data?.message || "Failed to create subscription");
    }
  };

  const openStatusModal = (r: UserSubscriptionRow) => {
    setStatusTarget(r);
    setNewStatus((r.statusV2 || "active") as SubscriptionStatusV2);
    setLiqUntil("");
    setStatusOpen(true);
    setOpenMenuId(null);
  };

  const onUpdateStatus = async () => {
    if (!statusTarget) return;
    try {
      await updateStatus({
        id: statusTarget.id,
        body: {
          statusV2: newStatus,
          liquidateOnlyUntil: newStatus === "liquidate_only" && liqUntil ? liqUntil : undefined,
        },
      }).unwrap();

      message.success("Status updated");
      setStatusOpen(false);
      setStatusTarget(null);
      refetch();
    } catch (e: any) {
      message.error(e?.data?.message || "Failed to update status");
    }
  };

  const openExecModal = (r: UserSubscriptionRow) => {
    setExecTarget(r);
    setExecEnabledDraft(!!r.executionEnabled);
    setExecOpen(true);
    setOpenMenuId(null);
  };

  const onToggleExecution = async () => {
    if (!execTarget) return;

    // If canceled/expired, we still allow API call but backend should force false.
    try {
      await toggleExec({
        id: execTarget.id,
        body: { enabled: execEnabledDraft },
      }).unwrap();

      message.success("Execution updated");
      setExecOpen(false);
      setExecTarget(null);
      refetch();
    } catch (e: any) {
      message.error(e?.data?.message || "Failed to update execution");
    }
  };

  const openTokenModal = (r: UserSubscriptionRow) => {
    setTokenTarget(r);
    setTokenOpen(true);
    setOpenMenuId(null);
  };

  const onRegenerateToken = async () => {
    if (!tokenTarget) return;
    try {
      const res = await regenToken({ id: tokenTarget.id }).unwrap();
      message.success("Token regenerated");
      setTokenOpen(false);
      setTokenTarget(null);
      refetch();

      const token = (res as any)?.data?.webhookToken;
      if (token) copyToClipboard(token);
    } catch (e: any) {
      message.error(e?.data?.message || "Failed to regenerate token");
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            Subscriptions
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Manage user access, execution kill-switch & webhook tokens.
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
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400"
          >
            <Plus size={16} /> Assign Subscription
          </button>
        </div>
      </div>

      {/* FILTERS PANEL */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="text-xs text-slate-400">Search</label>
            <input
              placeholder="Search user (email/name)"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className={inputBase}
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">Status</label>
            <select
              value={statusV2}
              onChange={(e) => {
                setStatusV2((e.target.value || "") as any);
                setPage(1);
              }}
              className={selectBase}
            >
              <option value="">All</option>
              <option value="trialing">Trial</option>
              <option value="active">Active</option>
              <option value="past_due">Past due</option>
              <option value="paused">Paused</option>
              <option value="liquidate_only">Liquidate only</option>
              <option value="canceled">Canceled</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">Execution</label>
            <select
              value={typeof executionEnabled === "boolean" ? String(executionEnabled) : ""}
              onChange={(e) => {
                const v = e.target.value;
                setExecutionEnabled(v === "" ? undefined : v === "true");
                setPage(1);
              }}
              className={selectBase}
            >
              <option value="">All</option>
              <option value="true">Enabled</option>
              <option value="false">Disabled</option>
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
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">User</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Plan</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Status</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Execution</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Period</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400">Webhook</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-400 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-4"><div className="h-4 w-44 bg-slate-800 rounded" /></td>
                    <td className="px-4 py-4"><div className="h-4 w-40 bg-slate-800 rounded" /></td>
                    <td className="px-4 py-4"><div className="h-6 w-24 bg-slate-800 rounded-full" /></td>
                    <td className="px-4 py-4"><div className="h-6 w-24 bg-slate-800 rounded-full" /></td>
                    <td className="px-4 py-4"><div className="h-3 w-48 bg-slate-800 rounded" /></td>
                    <td className="px-4 py-4"><div className="h-4 w-40 bg-slate-800 rounded" /></td>
                    <td className="px-4 py-4"><div className="h-9 w-12 bg-slate-800 rounded ml-auto" /></td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500 text-sm">
                    No subscriptions found for the selected filters.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const st = (r.statusV2 || "active") as SubscriptionStatusV2;
                  const endExpired = isExpiredByEndDate(r.endDate);

                  return (
                    <tr key={r.id} className="hover:bg-slate-900/60 transition">
                      {/* User */}
                      <td className="px-4 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-100">
                            {r.user?.name || `User #${r.userId}`}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {r.user?.email || "—"}
                          </span>
                        </div>
                      </td>

                      {/* Plan */}
                      <td className="px-4 py-4">
                        <div className="flex flex-col">
                          <span className="text-slate-200 font-medium">
                            {r.plan?.name || `Plan #${r.planId}`}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {r.plan?.planCode ? `Code: ${r.plan.planCode}` : ""}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-1 rounded-full border text-xs uppercase tracking-wide ${
                              statusColors[st] || statusColors.active
                            }`}
                            title={endExpired ? "End date passed" : undefined}
                          >
                            {statusLabel[st] || st}
                          </span>
                          {endExpired && (
                            <span className="text-[11px] text-red-300">
                              (end passed)
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Execution */}
                      <td className="px-4 py-4">
                        <span
                          className={`px-2 py-1 rounded-full border text-xs uppercase tracking-wide ${
                            r.executionEnabled
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                              : "bg-red-500/15 text-red-300 border-red-400/30"
                          }`}
                        >
                          {r.executionEnabled ? "enabled" : "disabled"}
                        </span>
                      </td>

                      {/* Period */}
                      <td className="px-4 py-4">
                        <div className="text-xs text-slate-400 space-y-1">
                          <div>
                            Start:{" "}
                            <span className="text-slate-200">{formatDate(r.startDate)}</span>
                          </div>
                          <div>
                            End:{" "}
                            <span className="text-slate-200">{formatDate(r.endDate)}</span>
                          </div>
                        </div>
                      </td>

                      {/* Webhook */}
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-300 text-sm font-mono">
                            {maskToken(r.webhookToken)}
                          </span>
                          {r.webhookToken && (
                            <button
                              onClick={() => copyToClipboard(r.webhookToken!)}
                              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
                              title="Copy token"
                            >
                              <Copy size={14} className="text-slate-300" />
                            </button>
                          )}
                        </div>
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
                            className="absolute right-4 mt-2 w-56 bg-slate-900 border border-slate-700 rounded-xl shadow-xl overflow-hidden z-20"
                            onMouseLeave={() => setOpenMenuId(null)}
                          >
                            <button
                              onClick={() => openStatusModal(r)}
                              className="w-full px-4 py-3 text-left text-sm text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                            >
                              <Shield size={14} /> Change status
                            </button>

                            <button
                              onClick={() => openExecModal(r)}
                              className="w-full px-4 py-3 text-left text-sm text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                            >
                              <Ban size={14} /> Toggle execution
                            </button>

                            <button
                              onClick={() => openTokenModal(r)}
                              className="w-full px-4 py-3 text-left text-sm text-amber-300 hover:bg-slate-800 flex items-center gap-2"
                            >
                              <KeyRound size={14} /> Regenerate token
                            </button>

                            <button
                              onClick={() => {
                                // quick action: pause (optional)
                                setOpenMenuId(null);
                                setStatusTarget(r);
                                setNewStatus("paused");
                                setLiqUntil("");
                                setStatusOpen(true);
                              }}
                              className="w-full px-4 py-3 text-left text-sm text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                            >
                              <CalendarClock size={14} /> Pause now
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

      {/* CREATE SUBSCRIPTION MODAL */}
      <Modal
        title="Assign Subscription"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={onCreate}
        okText={creating ? "Creating..." : "Create"}
        confirmLoading={creating}
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs text-slate-400">User ID</label>
            <input
              value={createUserId}
              onChange={(e) => setCreateUserId(e.target.value)}
              placeholder="e.g. 12"
              className={inputBase}
            />
            <p className="text-xs text-slate-500 mt-1">
              (Later we can add user search dropdown.)
            </p>
          </div>

          <div>
            <label className="text-xs text-slate-400">Plan</label>
            <select
              value={createPlanId}
              onChange={(e) => setCreatePlanId(e.target.value)}
              className={selectBase}
            >
              <option value="">Select plan</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.interval}) - {p.planCode}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">Trial Days (optional)</label>
            <input
              value={createTrialDays}
              onChange={(e) => setCreateTrialDays(e.target.value)}
              placeholder="e.g. 7"
              className={inputBase}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={createAutoRenew}
              onChange={(e) => setCreateAutoRenew(e.target.checked)}
            />
            <span className="text-sm text-slate-300">Auto renew</span>
          </div>
        </div>
      </Modal>

      {/* STATUS MODAL */}
      <Modal
        title="Update Subscription Status"
        open={statusOpen}
        onCancel={() => setStatusOpen(false)}
        onOk={onUpdateStatus}
        okText={updatingStatus ? "Updating..." : "Update"}
        confirmLoading={updatingStatus}
      >
        <div className="space-y-4">
          <div className="text-xs text-slate-500">
            Subscription ID:{" "}
            <span className="text-slate-300">{statusTarget?.id ?? "—"}</span>
          </div>

          <div>
            <label className="text-xs text-slate-400">Status</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as SubscriptionStatusV2)}
              className={selectBase}
            >
              <option value="trialing">Trial</option>
              <option value="active">Active</option>
              <option value="past_due">Past due</option>
              <option value="paused">Paused</option>
              <option value="liquidate_only">Liquidate only</option>
              <option value="canceled">Canceled</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          {newStatus === "liquidate_only" && (
            <div>
              <label className="text-xs text-slate-400">
                Liquidate only until (ISO date/time)
              </label>
              <input
                value={liqUntil}
                onChange={(e) => setLiqUntil(e.target.value)}
                placeholder="2025-12-13T18:30:00Z"
                className={inputBase}
              />
              <p className="text-xs text-slate-500 mt-1">
                Leave empty to use default (backend may set +24h).
              </p>
            </div>
          )}

          <div className="text-xs text-slate-500">
            Note: “Canceled/Expired” will force execution disabled.
          </div>
        </div>
      </Modal>

      {/* EXECUTION MODAL */}
      <Modal
        title="Toggle Execution"
        open={execOpen}
        onCancel={() => setExecOpen(false)}
        onOk={onToggleExecution}
        okText={togglingExec ? "Updating..." : "Update"}
        confirmLoading={togglingExec}
      >
        <div className="space-y-3">
          <div className="text-xs text-slate-500">
            Subscription ID:{" "}
            <span className="text-slate-300">{execTarget?.id ?? "—"}</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={execEnabledDraft}
              onChange={(e) => setExecEnabledDraft(e.target.checked)}
            />
            <span className="text-sm text-slate-300">
              Execution enabled
            </span>
          </div>

          <p className="text-xs text-slate-500">
            If subscription is canceled/expired, backend will force disable.
          </p>
        </div>
      </Modal>

      {/* TOKEN REGEN MODAL */}
      <Modal
        title="Regenerate Webhook Token"
        open={tokenOpen}
        onCancel={() => setTokenOpen(false)}
        onOk={onRegenerateToken}
        okText={regenerating ? "Regenerating..." : "Regenerate"}
        confirmLoading={regenerating}
        okType="danger"
      >
        <p className="text-slate-300">
          Regenerating token will immediately invalidate the old token.
        </p>
        <p className="text-xs text-slate-500 mt-2">
          After regeneration, we copy the new token to clipboard automatically.
        </p>
      </Modal>
    </div>
  );
};

export default AdminSubscriptions;
