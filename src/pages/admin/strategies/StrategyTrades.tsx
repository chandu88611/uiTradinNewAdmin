import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckSquare,
  CircleDollarSign,
  Clock3,
  History,
  RefreshCcw,
  Search,
  ShieldAlert,
  Square,
  SquareX,
  XCircle,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import {
  TradeRow,
  useCloseTradesMutation,
  useGetClosedTradesQuery,
  useGetOpenTradesQuery,
} from "../../../services/adminStrategyTradeApi";

type TabKey = "OPEN" | "CLOSED";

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

const getTradeSignalId = (trade: TradeRow): string => {
  return String(
    trade.signalId ??
      trade.signal_id ??
      trade.id ??
      trade.tradeId ??
      trade.orderId ??
      ""
  );
};

const getSide = (trade: TradeRow): string => {
  return String(
    trade.side ??
      trade.orderSide ??
      trade.direction ??
      trade.transactionType ??
      "-"
  ).toUpperCase();
};

const getPrice = (trade: TradeRow): string => {
  const value =
    trade.entryPrice ??
    trade.price ??
    trade.avgEntryPrice ??
    trade.averagePrice ??
    "-";

  return String(value);
};

const getExitPrice = (trade: TradeRow): string => {
  const value = trade.exitPrice ?? trade.closePrice ?? trade.avgExitPrice ?? "-";
  return String(value);
};

const getQuantity = (trade: TradeRow): string => {
  const value = trade.quantity ?? trade.qty ?? trade.volume ?? trade.lot ?? "-";
  return String(value);
};

const getPnl = (trade: TradeRow): string => {
  const value = trade.pnl ?? trade.profit ?? trade.realizedPnl ?? "-";
  return String(value);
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

const statusClass = (status?: string) => {
  const value = String(status || "").toUpperCase();

  if (value === "OPEN") return "bg-emerald-400/15 text-emerald-300";
  if (value === "CLOSED") return "bg-blue-400/15 text-blue-300";
  if (value === "FAILED") return "bg-rose-400/15 text-rose-300";

  return "bg-slate-700/70 text-slate-300";
};

const sideClass = (side: string) => {
  const value = side.toUpperCase();

  if (value === "BUY" || value === "LONG") {
    return "bg-emerald-400/15 text-emerald-300";
  }

  if (value === "SELL" || value === "SHORT") {
    return "bg-rose-400/15 text-rose-300";
  }

  return "bg-slate-700/70 text-slate-300";
};

const StrategyTrades: React.FC = () => {
  const { strategyId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialAccountId = searchParams.get("accountId") || "";

  const [tab, setTab] = useState<TabKey>("OPEN");
  const [accountId, setAccountId] = useState(initialAccountId);
  const [appliedAccountId, setAppliedAccountId] = useState(initialAccountId);
  const [search, setSearch] = useState("");
  const [selectedSignalIds, setSelectedSignalIds] = useState<string[]>([]);
  const [start, setStart] = useState(0);
  const count = 20;

  const hasAccount = appliedAccountId.trim().length > 0;

  const {
    data: openTradesResponse,
    isLoading: isOpenLoading,
    isFetching: isOpenFetching,
    isError: isOpenError,
    refetch: refetchOpen,
  } = useGetOpenTradesQuery(
    {
      accountId: appliedAccountId,
      start,
      count,
      status: "OPEN",
    },
    {
      skip: !hasAccount || tab !== "OPEN",
    }
  );

  const {
    data: closedTradesResponse,
    isLoading: isClosedLoading,
    isFetching: isClosedFetching,
    isError: isClosedError,
    refetch: refetchClosed,
  } = useGetClosedTradesQuery(
    {
      accountId: appliedAccountId,
      start,
      count,
      status: "CLOSED",
    },
    {
      skip: !hasAccount || tab !== "CLOSED",
    }
  );

  const [closeTrades, { isLoading: isClosing }] = useCloseTradesMutation();

  const trades = tab === "OPEN"
    ? openTradesResponse?.data || []
    : closedTradesResponse?.data || [];

  const isLoading =
    tab === "OPEN"
      ? isOpenLoading || isOpenFetching
      : isClosedLoading || isClosedFetching;

  const isError = tab === "OPEN" ? isOpenError : isClosedError;

  const filteredTrades = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return trades;

    return trades.filter((trade) => {
      return (
        getTradeSignalId(trade).toLowerCase().includes(query) ||
        String(trade.symbol || "").toLowerCase().includes(query) ||
        getSide(trade).toLowerCase().includes(query) ||
        String(trade.status || "").toLowerCase().includes(query)
      );
    });
  }, [search, trades]);

  const openTradeSignalIds = useMemo(() => {
    return filteredTrades
      .filter((trade) => String(trade.status || "OPEN").toUpperCase() === "OPEN")
      .map(getTradeSignalId)
      .filter(Boolean);
  }, [filteredTrades]);

  const allVisibleSelected =
    openTradeSignalIds.length > 0 &&
    openTradeSignalIds.every((id) => selectedSignalIds.includes(id));

  const applyAccount = () => {
    const nextAccountId = accountId.trim();

    setAppliedAccountId(nextAccountId);
    setSelectedSignalIds([]);
    setStart(0);

    if (nextAccountId) {
      setSearchParams({ accountId: nextAccountId });
    } else {
      setSearchParams({});
    }
  };

  const refetchCurrent = async () => {
    if (!hasAccount) return;

    if (tab === "OPEN") {
      await refetchOpen();
    } else {
      await refetchClosed();
    }
  };

  const toggleSelect = (signalId: string) => {
    setSelectedSignalIds((current) => {
      if (current.includes(signalId)) {
        return current.filter((id) => id !== signalId);
      }

      return [...current, signalId];
    });
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedSignalIds((current) =>
        current.filter((id) => !openTradeSignalIds.includes(id))
      );
      return;
    }

    setSelectedSignalIds((current) =>
      Array.from(new Set([...current, ...openTradeSignalIds]))
    );
  };

  const confirmAndClose = async (signalIds: string[], isCloseAll: boolean) => {
    if (!isCloseAll && signalIds.length === 0) {
      toast.fire({
        icon: "warning",
        title: "Select at least one open trade.",
      });
      return;
    }

    const result = await Swal.fire({
      ...swalDark,
      title: isCloseAll ? "Close all open trades?" : "Close selected trades?",
      text: isCloseAll
        ? "This will request closing all open trades for this account."
        : `This will request closing ${signalIds.length} selected trade(s).`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: isCloseAll ? "Close All" : "Close Selected",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ef4444",
    });

    if (!result.isConfirmed) return;

    try {
      await closeTrades({
        signalIds,
        isCloseAll,
      }).unwrap();

      setSelectedSignalIds([]);

      toast.fire({
        icon: "success",
        title: isCloseAll
          ? "Close all request sent."
          : "Close trade request sent.",
      });

      await refetchOpen();
    } catch (error: any) {
      Swal.fire({
        ...swalDark,
        title: "Close failed",
        text:
          error?.data?.message ||
          error?.message ||
          "Unable to close trade(s).",
        icon: "error",
        confirmButtonColor: "#ef4444",
      });
    }
  };

  const closeOneTrade = async (trade: TradeRow) => {
    const signalId = getTradeSignalId(trade);

    if (!signalId) {
      toast.fire({
        icon: "error",
        title: "Signal ID missing for this trade.",
      });
      return;
    }

    await confirmAndClose([signalId], false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <Link
            to="/admin/strategies"
            className="mb-3 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-300"
          >
            <ArrowLeft size={16} />
            Back to strategies
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-slate-100">
              <CircleDollarSign size={22} className="text-emerald-400" />
              Strategy Trade Monitor
            </h2>

            {strategyId && (
              <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-400">
                Strategy ID: {strategyId}
              </span>
            )}
          </div>

          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Trade APIs are account-based. Enter the trading account ID linked to
            this strategy to view open and closed trades.
          </p>
        </div>

        <div className="flex flex-col gap-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-3 sm:flex-row sm:items-center">
          <input
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") applyAccount();
            }}
            placeholder="Enter accountId"
            className="min-w-[220px] rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400"
          />

          <button
            type="button"
            onClick={applyAccount}
            className="rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-300"
          >
            Load Trades
          </button>

          <button
            type="button"
            onClick={refetchCurrent}
            disabled={!hasAccount || isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:border-emerald-400 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCcw size={16} className={isLoading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Account
          </p>
          <p className="mt-2 text-lg font-semibold text-slate-100">
            {appliedAccountId || "Not selected"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Visible trades
          </p>
          <p className="mt-2 text-lg font-semibold text-slate-100">
            {filteredTrades.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Selected open trades
          </p>
          <p className="mt-2 text-lg font-semibold text-slate-100">
            {selectedSignalIds.length}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/40 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setTab("OPEN");
              setSelectedSignalIds([]);
              setStart(0);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm ${
              tab === "OPEN"
                ? "bg-emerald-400 text-slate-950"
                : "border border-slate-700 bg-slate-800 text-slate-300 hover:border-emerald-400"
            }`}
          >
            <Clock3 size={16} />
            Open Trades
          </button>

          <button
            onClick={() => {
              setTab("CLOSED");
              setSelectedSignalIds([]);
              setStart(0);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm ${
              tab === "CLOSED"
                ? "bg-blue-400 text-slate-950"
                : "border border-slate-700 bg-slate-800 text-slate-300 hover:border-blue-400"
            }`}
          >
            <History size={16} />
            Closed Trades
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center rounded-xl border border-slate-800 bg-slate-950/70 px-3">
            <Search size={16} className="text-slate-500" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search signal, symbol, side..."
              className="w-full bg-transparent px-2 py-2 text-sm text-slate-100 outline-none sm:w-64"
            />
          </div>

          {tab === "OPEN" && (
            <>
              <button
                type="button"
                onClick={() => confirmAndClose(selectedSignalIds, false)}
                disabled={selectedSignalIds.length === 0 || isClosing}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-4 py-2 text-sm text-yellow-300 hover:bg-yellow-400/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <SquareX size={16} />
                Close Selected
              </button>

              <button
                type="button"
                onClick={() => confirmAndClose([], true)}
                disabled={!hasAccount || isClosing}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-400/40 bg-rose-400/10 px-4 py-2 text-sm text-rose-300 hover:bg-rose-400/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <XCircle size={16} />
                Close All
              </button>
            </>
          )}
        </div>
      </div>

      {!hasAccount && (
        <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-4 text-sm text-yellow-200">
          Enter an account ID to load trades. The documented trade APIs require
          <span className="font-semibold"> accountId</span>.
        </div>
      )}

      {isError && hasAccount && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <ShieldAlert size={18} />
          Failed to load trades.
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/40 shadow-xl">
        <table className="min-w-full text-sm text-slate-300">
          <thead className="border-b border-slate-800 bg-slate-900/70 text-slate-400">
            <tr>
              {tab === "OPEN" && (
                <th className="px-4 py-3 text-left">
                  <button
                    type="button"
                    onClick={toggleSelectAllVisible}
                    className="inline-flex items-center gap-2 hover:text-emerald-300"
                  >
                    {allVisibleSelected ? (
                      <CheckSquare size={16} />
                    ) : (
                      <Square size={16} />
                    )}
                    Select
                  </button>
                </th>
              )}
              <th className="px-4 py-3 text-left">Signal ID</th>
              <th className="px-4 py-3 text-left">Symbol</th>
              <th className="px-4 py-3 text-left">Side</th>
              <th className="px-4 py-3 text-left">Qty / Volume</th>
              <th className="px-4 py-3 text-left">Entry</th>
              {tab === "CLOSED" && (
                <>
                  <th className="px-4 py-3 text-left">Exit</th>
                  <th className="px-4 py-3 text-left">P&L</th>
                </>
              )}
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">
                {tab === "OPEN" ? "Opened" : "Closed"}
              </th>
              {tab === "OPEN" && (
                <th className="px-4 py-3 text-center">Action</th>
              )}
            </tr>
          </thead>

          <tbody>
            {isLoading && (
              <tr>
                <td
                  colSpan={tab === "OPEN" ? 9 : 9}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  Loading trades...
                </td>
              </tr>
            )}

            {!isLoading && hasAccount && filteredTrades.length === 0 && (
              <tr>
                <td
                  colSpan={tab === "OPEN" ? 9 : 9}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  No {tab === "OPEN" ? "open" : "closed"} trades found.
                </td>
              </tr>
            )}

            {!isLoading &&
              filteredTrades.map((trade, index) => {
                const signalId = getTradeSignalId(trade);
                const side = getSide(trade);
                const checked = selectedSignalIds.includes(signalId);
                const status = String(trade.status || tab).toUpperCase();

                return (
                  <tr
                    key={`${signalId}-${index}`}
                    className="border-b border-slate-800/70 transition hover:bg-slate-800/40"
                  >
                    {tab === "OPEN" && (
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSelect(signalId)}
                          className="text-slate-400 hover:text-emerald-300"
                        >
                          {checked ? (
                            <CheckSquare size={17} />
                          ) : (
                            <Square size={17} />
                          )}
                        </button>
                      </td>
                    )}

                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">
                        {signalId || "-"}
                      </div>
                      {trade.id && (
                        <div className="text-xs text-slate-500">
                          Row ID: {String(trade.id)}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-100">
                        {trade.symbol || "-"}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs ${sideClass(
                          side
                        )}`}
                      >
                        {side}
                      </span>
                    </td>

                    <td className="px-4 py-3">{getQuantity(trade)}</td>

                    <td className="px-4 py-3">{getPrice(trade)}</td>

                    {tab === "CLOSED" && (
                      <>
                        <td className="px-4 py-3">{getExitPrice(trade)}</td>
                        <td className="px-4 py-3">{getPnl(trade)}</td>
                      </>
                    )}

                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs ${statusClass(
                          status
                        )}`}
                      >
                        {status}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-slate-400">
                      {tab === "OPEN"
                        ? formatDate(trade.createdAt)
                        : formatDate(trade.closedAt || trade.updatedAt)}
                    </td>

                    {tab === "OPEN" && (
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => closeOneTrade(trade)}
                          disabled={isClosing || !signalId}
                          className="rounded-xl border border-rose-400/40 bg-rose-400/10 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-400/20 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Close
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          API uses <span className="text-slate-300">accountId</span>. Strategy
          ID is shown for context only until backend supports direct
          strategy-level trade queries.
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={start <= 0 || isLoading}
            onClick={() => setStart((current) => Math.max(0, current - count))}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>

          <button
            type="button"
            disabled={isLoading || filteredTrades.length < count}
            onClick={() => setStart((current) => current + count)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default StrategyTrades;