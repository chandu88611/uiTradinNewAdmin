import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Ban,
  CalendarDays,
  CircleSlash,
  Clock3,
  Eye,
  Filter,
  GitBranch,
  Inbox,
  RefreshCcw,
  Search,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import {
  AdminStrategyTrade,
  AdminStrategyTradeStatus,
  useCloseAdminStrategyTradeMutation,
  useGetAdminStrategyTradesQuery,
  useLazyGetAdminStrategyTradeByIdQuery,
} from "../../../services/adminStrategyTradeApi";

type StrategyLike = {
  id?: number | string;
  strategyId?: number | string;
  name?: string;
  strategyName?: string;
  planId?: number | string;
  planIds?: Array<number | string>;
  [key: string]: any;
};

type Props = {
  open: boolean;
  onClose: () => void;
  strategy: StrategyLike | null;
};

const knownStatuses = [
  "received",
  "blocked",
  "fanned_out",
  "no_signals",
  "close_requested",
] as const;

type KnownStatus = (typeof knownStatuses)[number];

const statusOptions: Array<{
  label: string;
  value: KnownStatus | "";
  description: string;
}> = [
  {
    label: "All",
    value: "",
    description: "Show every admin strategy trade",
  },
  {
    label: "Received",
    value: "received",
    description: "Trade request received by server",
  },
  {
    label: "Blocked",
    value: "blocked",
    description: "Trade blocked by validation or settings",
  },
  {
    label: "Fanned Out",
    value: "fanned_out",
    description: "Trade sent to mapped client accounts",
  },
  {
    label: "No Signals",
    value: "no_signals",
    description: "No eligible signals/accounts found",
  },
  {
    label: "Close Requested",
    value: "close_requested",
    description: "Close request already sent",
  },
];

const statusMeta: Record<
  KnownStatus,
  {
    label: string;
    className: string;
    icon: React.ReactNode;
  }
> = {
  received: {
    label: "Received",
    className: "border-blue-400/30 bg-blue-400/10 text-blue-300",
    icon: <Inbox size={15} />,
  },
  blocked: {
    label: "Blocked",
    className: "border-rose-400/30 bg-rose-400/10 text-rose-300",
    icon: <Ban size={15} />,
  },
  fanned_out: {
    label: "Fanned Out",
    className: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    icon: <GitBranch size={15} />,
  },
  no_signals: {
    label: "No Signals",
    className: "border-yellow-400/30 bg-yellow-400/10 text-yellow-300",
    icon: <CircleSlash size={15} />,
  },
  close_requested: {
    label: "Close Requested",
    className: "border-purple-400/30 bg-purple-400/10 text-purple-300",
    icon: <XCircle size={15} />,
  },
};

const swalDark = {
  background: "#0f172a",
  color: "#e2e8f0",
};

const toast = Swal.mixin({
  toast: true,
  position: "top-end",
  timer: 2200,
  showConfirmButton: false,
  timerProgressBar: true,
});

const getStrategyId = (strategy: StrategyLike | null) => {
  return strategy?.strategyId ?? strategy?.id ?? "";
};

const getStrategyName = (strategy: StrategyLike | null) => {
  return strategy?.strategyName ?? strategy?.name ?? "Strategy";
};

const getDefaultPlanId = (strategy: StrategyLike | null) => {
  if (strategy?.planId) return strategy.planId;

  if (Array.isArray(strategy?.planIds) && strategy.planIds.length > 0) {
    return strategy.planIds[0];
  }

  return "";
};

const getTradeId = (trade: AdminStrategyTrade): string => {
  return String(
    trade.id ??
      trade.adminStrategyTradeId ??
      trade.admin_strategy_trade_id ??
      trade.strategyTradeId ??
      ""
  );
};

const getTradeStrategyId = (trade: AdminStrategyTrade): string => {
  return String(
    trade.strategyId ??
      trade.strategy_id ??
      trade.strategy?.id ??
      trade.payload?.strategyId ??
      "-"
  );
};

const getTradePlanId = (trade: AdminStrategyTrade): string => {
  return String(
    trade.planId ??
      trade.plan_id ??
      trade.plan?.id ??
      trade.payload?.planId ??
      "-"
  );
};

const getSide = (trade: AdminStrategyTrade): string => {
  return String(
    trade.side ??
      trade.action ??
      trade.payload?.side ??
      trade.payload?.action ??
      trade.requestPayload?.side ??
      trade.requestPayload?.action ??
      "-"
  ).toUpperCase();
};

const getSymbol = (trade: AdminStrategyTrade): string => {
  return String(
    trade.symbol ??
      trade.payload?.symbol ??
      trade.requestPayload?.symbol ??
      "-"
  );
};

const getPrice = (trade: AdminStrategyTrade): string => {
  const value =
    trade.price ??
    trade.entryPrice ??
    trade.payload?.price ??
    trade.payload?.entry ??
    trade.payload?.entryPrice ??
    trade.requestPayload?.price ??
    trade.requestPayload?.entry ??
    "-";

  return String(value);
};

const getQuantity = (trade: AdminStrategyTrade): string => {
  const value =
    trade.quantity ??
    trade.qty ??
    trade.volume ??
    trade.lot ??
    trade.payload?.quantity ??
    trade.payload?.qty ??
    trade.payload?.volume ??
    trade.payload?.lot ??
    trade.requestPayload?.quantity ??
    trade.requestPayload?.qty ??
    trade.requestPayload?.volume ??
    "-";

  return String(value);
};

const getReason = (trade: AdminStrategyTrade): string => {
  return String(
    trade.reason ??
      trade.error ??
      trade.message ??
      trade.payload?.reason ??
      trade.responsePayload?.reason ??
      trade.responsePayload?.message ??
      "-"
  );
};

const formatDate = (value?: string): string => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatStatusLabel = (status?: string): string => {
  const value = String(status || "").toLowerCase();

  if (value in statusMeta) {
    return statusMeta[value as KnownStatus].label;
  }

  return value || "-";
};

const getStatusClass = (status?: string) => {
  const value = String(status || "").toLowerCase();

  if (value in statusMeta) {
    return statusMeta[value as KnownStatus].className;
  }

  return "border-slate-600 bg-slate-700/60 text-slate-300";
};

const getStatusIcon = (status?: string) => {
  const value = String(status || "").toLowerCase();

  if (value in statusMeta) {
    return statusMeta[value as KnownStatus].icon;
  }

  return <Activity size={15} />;
};

const sideClass = (side: string) => {
  const value = side.toUpperCase();

  if (value === "BUY" || value === "LONG") {
    return "border-emerald-400/30 bg-emerald-400/10 text-emerald-300";
  }

  if (value === "SELL" || value === "SHORT") {
    return "border-rose-400/30 bg-rose-400/10 text-rose-300";
  }

  return "border-slate-600 bg-slate-700/60 text-slate-300";
};

const escapeHtml = (value: string) => {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

const StrategyTradesSlideOver: React.FC<Props> = ({
  open,
  onClose,
  strategy,
}) => {
  const defaultStrategyId = String(getStrategyId(strategy) || "");
  const defaultPlanId = String(getDefaultPlanId(strategy) || "");

  const [strategyId, setStrategyId] = useState(defaultStrategyId);
  const [planId, setPlanId] = useState(defaultPlanId);
  const [status, setStatus] = useState<KnownStatus | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [start, setStart] = useState(0);

  const count = 20;

  React.useEffect(() => {
    if (!open) return;

    setStrategyId(String(getStrategyId(strategy) || ""));
    setPlanId(String(getDefaultPlanId(strategy) || ""));
    setStatus("");
    setFrom("");
    setTo("");
    setSearch("");
    setStart(0);
  }, [open, strategy]);

  const shouldSkip = !open || (!strategyId && !planId);

  const { data, isLoading, isFetching, isError, refetch } =
    useGetAdminStrategyTradesQuery(
      {
        strategyId: strategyId || undefined,
        planId: planId || undefined,
        status: status || undefined,
        from: from ? new Date(from).toISOString() : undefined,
        to: to ? new Date(to).toISOString() : undefined,
        start,
        count,
      },
      {
        skip: shouldSkip,
      }
    );

  const [getTradeById, { isFetching: isDetailsLoading }] =
    useLazyGetAdminStrategyTradeByIdQuery();

  const [closeTrade, { isLoading: isClosing }] =
    useCloseAdminStrategyTradeMutation();

  const trades = data?.data || [];

  const filteredTrades = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return trades;

    return trades.filter((trade) => {
      return (
        getTradeId(trade).toLowerCase().includes(query) ||
        getTradeStrategyId(trade).toLowerCase().includes(query) ||
        getTradePlanId(trade).toLowerCase().includes(query) ||
        getSymbol(trade).toLowerCase().includes(query) ||
        getSide(trade).toLowerCase().includes(query) ||
        String(trade.status || "").toLowerCase().includes(query) ||
        getReason(trade).toLowerCase().includes(query)
      );
    });
  }, [search, trades]);

  const statusCounts = useMemo(() => {
    const counts: Record<KnownStatus, number> = {
      received: 0,
      blocked: 0,
      fanned_out: 0,
      no_signals: 0,
      close_requested: 0,
    };

    trades.forEach((trade) => {
      const currentStatus = String(trade.status || "").toLowerCase();

      if (currentStatus in counts) {
        counts[currentStatus as KnownStatus] += 1;
      }
    });

    return counts;
  }, [trades]);

  const handleApplyFilters = () => {
    if (start !== 0) {
      setStart(0);
      return;
    }

    refetch();
  };

  const handleResetFilters = () => {
    setStrategyId(String(getStrategyId(strategy) || ""));
    setPlanId(String(getDefaultPlanId(strategy) || ""));
    setStatus("");
    setFrom("");
    setTo("");
    setSearch("");
    setStart(0);
  };

  const handleViewDetails = async (trade: AdminStrategyTrade) => {
    const id = getTradeId(trade);

    if (!id) {
      toast.fire({
        icon: "error",
        title: "Trade ID missing.",
      });
      return;
    }

    try {
      const details = await getTradeById(id).unwrap();
      const safeJson = escapeHtml(JSON.stringify(details, null, 2));

      await Swal.fire({
        ...swalDark,
        title: `Trade #${id}`,
        html: `
          <pre style="text-align:left;white-space:pre-wrap;word-break:break-word;background:#020617;border:1px solid #334155;border-radius:12px;padding:12px;max-height:420px;overflow:auto;font-size:12px;">${safeJson}</pre>
        `,
        width: 850,
        confirmButtonColor: "#10b981",
      });
    } catch (error: any) {
      Swal.fire({
        ...swalDark,
        title: "Failed to load details",
        text:
          error?.data?.message ||
          error?.message ||
          "Unable to fetch strategy trade details.",
        icon: "error",
        confirmButtonColor: "#ef4444",
      });
    }
  };

  const canCloseTrade = (trade: AdminStrategyTrade) => {
    const tradeStatus = String(trade.status || "").toLowerCase();

    return tradeStatus === "fanned_out" || tradeStatus === "received";
  };

  const handleCloseTrade = async (trade: AdminStrategyTrade) => {
    const id = getTradeId(trade);

    if (!id) {
      toast.fire({
        icon: "error",
        title: "Trade ID missing.",
      });
      return;
    }

    const result = await Swal.fire({
      ...swalDark,
      title: `Close trade #${id}?`,
      text: "This will send a close request for this admin strategy trade.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Close Trade",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#475569",
    });

    if (!result.isConfirmed) return;

    try {
      await closeTrade(id).unwrap();

      toast.fire({
        icon: "success",
        title: "Close request sent.",
      });

      refetch();
    } catch (error: any) {
      Swal.fire({
        ...swalDark,
        title: "Close failed",
        text:
          error?.data?.message ||
          error?.message ||
          "Unable to close strategy trade.",
        icon: "error",
        confirmButtonColor: "#ef4444",
      });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            className="fixed right-0 top-0 z-[90] flex h-screen w-full flex-col border-l border-slate-800 bg-slate-950 text-slate-50 shadow-2xl sm:w-[96vw] xl:w-[1240px]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          >
            <div className="border-b border-slate-800 bg-slate-950/95 px-5 py-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-100">
                    Admin Strategy Trades
                  </h2>

                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1">
                      {getStrategyName(strategy)}
                    </span>

                    {strategyId && (
                      <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1">
                        Strategy ID: {strategyId}
                      </span>
                    )}

                    {planId && (
                      <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1">
                        Plan ID: {planId}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 transition hover:border-rose-400 hover:text-rose-300"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {statusOptions.map((item) => {
                  const isActive = status === item.value;
                  const countValue = item.value
                    ? statusCounts[item.value]
                    : trades.length;

                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setStatus(item.value);
                        setStart(0);
                      }}
                      className={`rounded-2xl border p-3 text-left transition ${
                        isActive
                          ? "border-emerald-400 bg-emerald-400/10"
                          : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={`text-sm font-semibold ${
                            isActive ? "text-emerald-300" : "text-slate-200"
                          }`}
                        >
                          {item.label}
                        </span>

                        <span
                          className={`rounded-full px-2 py-0.5 text-xs ${
                            isActive
                              ? "bg-emerald-400/20 text-emerald-200"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {countValue}
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {item.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-6">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    Strategy ID
                  </label>
                  <input
                    value={strategyId}
                    onChange={(event) => {
                      setStrategyId(event.target.value);
                      setStart(0);
                    }}
                    placeholder="strategyId"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-emerald-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    Plan ID
                  </label>
                  <input
                    value={planId}
                    onChange={(event) => {
                      setPlanId(event.target.value);
                      setStart(0);
                    }}
                    placeholder="planId"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-emerald-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(event) => {
                      setStatus(event.target.value as KnownStatus | "");
                      setStart(0);
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-emerald-400"
                  >
                    {statusOptions.map((item) => (
                      <option key={item.label} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    From
                  </label>
                  <input
                    type="datetime-local"
                    value={from}
                    onChange={(event) => {
                      setFrom(event.target.value);
                      setStart(0);
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-emerald-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    To
                  </label>
                  <input
                    type="datetime-local"
                    value={to}
                    onChange={(event) => {
                      setTo(event.target.value);
                      setStart(0);
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-emerald-400"
                  />
                </div>

                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    disabled={shouldSkip || isFetching}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Filter size={16} />
                    Apply
                  </button>

                  <button
                    type="button"
                    onClick={() => refetch()}
                    disabled={shouldSkip || isFetching}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-slate-300 transition hover:border-emerald-400 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
                    title="Refresh"
                  >
                    <RefreshCcw
                      size={16}
                      className={isFetching ? "animate-spin" : ""}
                    />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center rounded-xl border border-slate-800 bg-slate-900 px-3">
                  <Search size={16} className="text-slate-500" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search id, strategy, plan, symbol, side, status..."
                    className="w-full bg-transparent px-2 py-2 text-sm text-slate-100 outline-none md:w-96"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <CalendarDays size={15} />
                    <span>
                      Showing {filteredTrades.length} of{" "}
                      {data?.total ?? data?.count ?? trades.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 transition hover:border-rose-400 hover:text-rose-300"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {shouldSkip && (
                <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-4 text-sm text-yellow-200">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={18} />
                    Enter strategyId or planId to load admin strategy trades.
                  </div>
                </div>
              )}

              {isError && !shouldSkip && (
                <div className="mb-4 flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
                  <ShieldAlert size={18} />
                  Failed to load admin strategy trades.
                </div>
              )}

              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/40">
                <table className="min-w-full text-sm text-slate-300">
                  <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3 text-left">Trade</th>
                      <th className="px-4 py-3 text-left">Strategy / Plan</th>
                      <th className="px-4 py-3 text-left">Symbol</th>
                      <th className="px-4 py-3 text-left">Side</th>
                      <th className="px-4 py-3 text-left">Qty</th>
                      <th className="px-4 py-3 text-left">Price</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-left">Reason / Error</th>
                      <th className="px-4 py-3 text-left">Created</th>
                      <th className="px-4 py-3 text-center">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(isLoading || isFetching) && (
                      <tr>
                        <td
                          colSpan={10}
                          className="px-4 py-12 text-center text-slate-500"
                        >
                          Loading admin strategy trades...
                        </td>
                      </tr>
                    )}

                    {!isLoading &&
                      !isFetching &&
                      !shouldSkip &&
                      filteredTrades.length === 0 && (
                        <tr>
                          <td
                            colSpan={10}
                            className="px-4 py-12 text-center text-slate-500"
                          >
                            No admin strategy trades found.
                          </td>
                        </tr>
                      )}

                    {!isLoading &&
                      !isFetching &&
                      filteredTrades.map((trade, index) => {
                        const id = getTradeId(trade);
                        const side = getSide(trade);
                        const tradeStatus = String(
                          trade.status || "-"
                        ).toLowerCase();

                        return (
                          <tr
                            key={`${id || "trade"}-${index}`}
                            className="border-b border-slate-800/70 transition hover:bg-slate-800/40"
                          >
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-100">
                                #{id || "-"}
                              </div>
                              <div className="text-xs text-slate-500">
                                Admin trade
                              </div>
                            </td>

                            <td className="px-4 py-3">
                              <div className="text-slate-100">
                                Strategy: {getTradeStrategyId(trade)}
                              </div>
                              <div className="text-xs text-slate-500">
                                Plan: {getTradePlanId(trade)}
                              </div>
                            </td>

                            <td className="px-4 py-3">
                              <span className="font-semibold text-slate-100">
                                {getSymbol(trade)}
                              </span>
                            </td>

                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${sideClass(
                                  side
                                )}`}
                              >
                                {side}
                              </span>
                            </td>

                            <td className="px-4 py-3">{getQuantity(trade)}</td>

                            <td className="px-4 py-3">{getPrice(trade)}</td>

                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${getStatusClass(
                                  tradeStatus
                                )}`}
                              >
                                {getStatusIcon(tradeStatus)}
                                {formatStatusLabel(tradeStatus)}
                              </span>
                            </td>

                            <td className="max-w-[280px] px-4 py-3">
                              <div
                                className="truncate text-slate-300"
                                title={getReason(trade)}
                              >
                                {getReason(trade)}
                              </div>
                            </td>

                            <td className="px-4 py-3 text-slate-400">
                              <div className="flex items-center gap-2 whitespace-nowrap">
                                <Clock3 size={14} />
                                {formatDate(trade.createdAt)}
                              </div>
                            </td>

                            <td className="px-4 py-3">
                              <div className="flex justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleViewDetails(trade)}
                                  disabled={isDetailsLoading || !id}
                                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 transition hover:border-blue-400 hover:text-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  <Eye size={14} />
                                  View
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleCloseTrade(trade)}
                                  disabled={
                                    isClosing || !id || !canCloseTrade(trade)
                                  }
                                  className="inline-flex items-center gap-1 rounded-xl border border-rose-400/40 bg-rose-400/10 px-3 py-1.5 text-xs text-rose-300 transition hover:bg-rose-400/20 disabled:cursor-not-allowed disabled:opacity-40"
                                  title={
                                    canCloseTrade(trade)
                                      ? "Send close request"
                                      : "Close allowed only for received/fanned_out trades"
                                  }
                                >
                                  <XCircle size={14} />
                                  Close
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-800 bg-slate-950 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                API filters: strategyId, planId, status, from, to, start, count.
                Close action uses adminStrategyTradeId.
              </p>

              <div className="flex items-center gap-2">
                <span className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-400">
                  Page start: {start}
                </span>

                <button
                  type="button"
                  disabled={start <= 0 || isFetching}
                  onClick={() =>
                    setStart((current) => Math.max(0, current - count))
                  }
                  className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300 transition hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={isFetching || trades.length < count}
                  onClick={() => setStart((current) => current + count)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300 transition hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

export default StrategyTradesSlideOver;