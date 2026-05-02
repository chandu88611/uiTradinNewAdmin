import React, { useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  Clock,
  EllipsisVertical,
  Eye,
  Power,
  PowerOff,
  RefreshCcw,
  Search,
  Settings,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import { useAdminGetPlansQuery } from "../../../services/subscriptionPlanApi";

import {
  useAdminDisableStrategyMutation,
  useAdminEnableStrategyMutation,
} from "../../../services/strategyApi";

import StrategyTradesSlideOver from "./StrategyTradesSlideOver";

type MarketUi = "forex" | "indian" | "crypto" | "unknown";
type StrategyStatus = "active" | "paused";

type StrategyRow = {
  id: string;
  strategyId: number;
  name: string;
  market: MarketUi;
  category: string;
  status: StrategyStatus;
  tags: string[];
  createdAt?: string;
  updatedAt?: string;
  planCount: number;
  planIds: number[];
  rawPlans: any[];

  /**
   * Trade APIs are account-based.
   * These fields are best-effort values extracted from plan/strategy/account payload.
   * If backend does not send accountId here, slide-over will ask admin to enter accountId.
   */
  accountId?: number | string;
  tradingAccountId?: number | string;
  userTradingAccountId?: number | string;
};

const swalDark = {
  background: "#0f172a",
  color: "#e2e8f0",
};

const normalizeArrayResponse = <T,>(response: any): T[] => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) {
    if (Array.isArray(data[0])) return data[0] as T[];
    return data as T[];
  }

  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.plans)) return data.plans;
  if (Array.isArray(data?.data)) return data.data;

  return [];
};

const getMarketUi = (marketCode?: string | null): MarketUi => {
  const value = String(marketCode || "").toUpperCase();

  if (value === "FOREX") return "forex";
  if (value === "INDIA" || value === "INDIAN" || value === "NSE") {
    return "indian";
  }
  if (value === "CRYPTO") return "crypto";

  return "unknown";
};

const getStrategyNameFromPlan = (plan: any, strategyId: number): string => {
  return (
    plan?.strategy?.name ||
    plan?.metadata?.strategyName ||
    plan?.metadata?.strategy_name ||
    plan?.features?.STRATEGY_NAME ||
    plan?.features?.strategyName ||
    plan?.name ||
    `Strategy #${strategyId}`
  );
};

const getStrategyEnabledFromPlans = (plans: any[]): boolean => {
  const explicitStrategyState = plans.find((plan) => {
    return (
      typeof plan?.strategy?.isEnabled === "boolean" ||
      typeof plan?.strategy?.enabled === "boolean" ||
      typeof plan?.strategy?.isActive === "boolean" ||
      typeof plan?.isStrategyEnabled === "boolean" ||
      typeof plan?.strategyEnabled === "boolean"
    );
  });

  if (explicitStrategyState) {
    return Boolean(
      explicitStrategyState?.strategy?.isEnabled ??
        explicitStrategyState?.strategy?.enabled ??
        explicitStrategyState?.strategy?.isActive ??
        explicitStrategyState?.isStrategyEnabled ??
        explicitStrategyState?.strategyEnabled
    );
  }

  return plans.some((plan) => plan?.isActive !== false);
};

const getAccountIdFromPlans = (plans: any[]): string | number | undefined => {
  for (const plan of plans) {
    const accountId =
      plan?.accountId ??
      plan?.tradingAccountId ??
      plan?.userTradingAccountId ??
      plan?.strategy?.accountId ??
      plan?.strategy?.tradingAccountId ??
      plan?.strategy?.userTradingAccountId ??
      plan?.metadata?.accountId ??
      plan?.metadata?.tradingAccountId ??
      plan?.metadata?.userTradingAccountId;

    if (accountId !== undefined && accountId !== null && accountId !== "") {
      return accountId;
    }
  }

  return undefined;
};

const buildStrategiesFromPlans = (plans: any[]): StrategyRow[] => {
  const map = new Map<number, any[]>();

  for (const plan of plans) {
    const strategyId = Number(plan?.strategyId ?? plan?.strategy?.id);

    if (!Number.isFinite(strategyId) || strategyId <= 0) continue;

    if (!map.has(strategyId)) {
      map.set(strategyId, []);
    }

    map.get(strategyId)!.push(plan);
  }

  return Array.from(map.entries()).map(([strategyId, groupedPlans]) => {
    const firstPlan = groupedPlans[0];

    const market = getMarketUi(
      firstPlan?.marketCode ||
        firstPlan?.metadata?.market ||
        firstPlan?.category
    );

    const category = String(
      firstPlan?.planTypeCode ||
        firstPlan?.metadata?.tier ||
        firstPlan?.category ||
        "general"
    );

    const enabled = getStrategyEnabledFromPlans(groupedPlans);

    const tags = Array.from(
      new Set(
        groupedPlans
          .flatMap((plan) => [
            plan?.marketCode,
            plan?.planTypeCode,
            plan?.pricing?.interval,
            plan?.metadata?.tier,
            plan?.metadata?.market,
          ])
          .filter(Boolean)
          .map((item) => String(item).toLowerCase())
      )
    );

    const accountId = getAccountIdFromPlans(groupedPlans);

    return {
      id: String(strategyId),
      strategyId,
      name: getStrategyNameFromPlan(firstPlan, strategyId),
      market,
      category,
      status: enabled ? "active" : "paused",
      tags,
      createdAt: firstPlan?.createdAt,
      updatedAt: firstPlan?.updatedAt,
      planCount: groupedPlans.length,
      planIds: groupedPlans
        .map((plan) => Number(plan?.id))
        .filter((id) => Number.isFinite(id)),
      rawPlans: groupedPlans,
      accountId,
      tradingAccountId: accountId,
      userTradingAccountId: accountId,
    };
  });
};

const marketBadge: Record<MarketUi, string> = {
  forex: "bg-blue-400/20 text-blue-300",
  indian: "bg-yellow-400/20 text-yellow-300",
  crypto: "bg-purple-400/20 text-purple-300",
  unknown: "bg-slate-700/60 text-slate-300",
};

const Strategies: React.FC = () => {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const [tradeDrawerOpen, setTradeDrawerOpen] = useState(false);
  const [selectedStrategyForTrades, setSelectedStrategyForTrades] =
    useState<StrategyRow | null>(null);

  const {
    data: plansResponse,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useAdminGetPlansQuery({
    chunkSize: 500,
    initialOffset: 0,
  });

  const [enableStrategy, { isLoading: isEnabling }] =
    useAdminEnableStrategyMutation();

  const [disableStrategy, { isLoading: isDisabling }] =
    useAdminDisableStrategyMutation();

  const strategies = useMemo(() => {
    const plans = normalizeArrayResponse<any>(plansResponse);
    return buildStrategiesFromPlans(plans);
  }, [plansResponse]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return strategies;

    return strategies.filter((strategy) => {
      return (
        strategy.name.toLowerCase().includes(query) ||
        strategy.market.toLowerCase().includes(query) ||
        strategy.category.toLowerCase().includes(query) ||
        strategy.tags.some((tag) => tag.toLowerCase().includes(query)) ||
        String(strategy.strategyId).includes(query) ||
        String(strategy.accountId || "").includes(query)
      );
    });
  }, [search, strategies]);

  const openTradeMonitor = (strategy: StrategyRow) => {
    setSelectedStrategyForTrades(strategy);
    setTradeDrawerOpen(true);
    setOpenMenu(null);
  };

  const closeTradeMonitor = () => {
    setTradeDrawerOpen(false);
  };

  const toggleStrategy = async (strategy: StrategyRow) => {
    const nextAction = strategy.status === "active" ? "disable" : "enable";

    const result = await Swal.fire({
      ...swalDark,
      title:
        nextAction === "enable"
          ? `Enable ${strategy.name}?`
          : `Disable ${strategy.name}?`,
      text:
        nextAction === "enable"
          ? "This will enable the global strategy catalog item."
          : "This will disable the global strategy catalog item.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText:
        nextAction === "enable" ? "Enable Strategy" : "Disable Strategy",
      cancelButtonText: "Cancel",
      confirmButtonColor: nextAction === "enable" ? "#10b981" : "#f59e0b",
    });

    if (!result.isConfirmed) return;

    try {
      if (nextAction === "enable") {
        await enableStrategy(strategy.strategyId).unwrap();
      } else {
        await disableStrategy(strategy.strategyId).unwrap();
      }

      await Swal.fire({
        ...swalDark,
        title: "Success",
        text:
          nextAction === "enable"
            ? "Strategy enabled successfully."
            : "Strategy disabled successfully.",
        icon: "success",
        confirmButtonColor: "#10b981",
      });

      setOpenMenu(null);
      refetch();
    } catch (error: any) {
      await Swal.fire({
        ...swalDark,
        title: "Failed",
        text:
          error?.data?.message ||
          error?.message ||
          `Failed to ${nextAction} strategy.`,
        icon: "error",
        confirmButtonColor: "#ef4444",
      });
    }
  };

  const isMutating = isEnabling || isDisabling;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-slate-100">
            <BarChart3 size={20} className="text-emerald-400" />
            Strategies
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Manage strategy catalog status and monitor account-level trades.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate("/admin/strategies/trade-schedule")}
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:border-emerald-400 hover:text-emerald-300"
          >
            <Clock size={16} />
            Trade Blocking Schedule
          </button>

          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:border-emerald-400 hover:text-emerald-300 disabled:opacity-60"
          >
            <RefreshCcw size={16} className={isFetching ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="flex w-full items-center rounded-xl border border-slate-800 bg-slate-900/40 p-4 md:w-96">
        <Search size={16} className="text-slate-500" />
        <input
          value={search}
          placeholder="Search strategy, market, plan, account..."
          className="w-full bg-transparent px-2 py-2 text-sm text-slate-200 outline-none"
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          Failed to load strategy data from plans API.
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40 shadow-xl">
        <table className="min-w-full text-sm text-slate-300">
          <thead className="border-b border-slate-800 bg-slate-900/60 text-slate-400">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Market</th>
              <th className="px-4 py-3 text-left">Category</th>
              <th className="px-4 py-3 text-left">Plans</th>
              <th className="px-4 py-3 text-left">Trade Account</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>

          <tbody>
            {(isLoading || isFetching) && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  Loading strategies...
                </td>
              </tr>
            )}

            {!isLoading && !isFetching && filtered.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  No strategies found.
                </td>
              </tr>
            )}

            {!isLoading &&
              !isFetching &&
              filtered.map((strategy) => (
                <tr
                  key={strategy.id}
                  className="border-b border-slate-800/70 transition hover:bg-slate-800/40"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-100">
                      {strategy.name}
                    </div>

                    <div className="text-xs text-slate-500">
                      Strategy ID: {strategy.strategyId}
                    </div>

                    {strategy.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {strategy.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs capitalize ${
                        marketBadge[strategy.market]
                      }`}
                    >
                      {strategy.market}
                    </span>
                  </td>

                  <td className="px-4 py-3 capitalize">
                    {strategy.category}
                  </td>

                  <td className="px-4 py-3">
                    <span className="text-slate-200">
                      {strategy.planCount}
                    </span>

                    <div className="text-xs text-slate-500">
                      {strategy.planIds.length
                        ? `Plan IDs: ${strategy.planIds.join(", ")}`
                        : "No plan ids"}
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    {strategy.accountId ? (
                      <>
                        <span className="text-slate-200">
                          {strategy.accountId}
                        </span>
                        <div className="text-xs text-slate-500">
                          Auto detected
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="text-yellow-300">Not linked</span>
                        <div className="text-xs text-slate-500">
                          Enter manually in monitor
                        </div>
                      </>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        strategy.status === "active"
                          ? "bg-emerald-400/20 text-emerald-300"
                          : "bg-yellow-400/20 text-yellow-300"
                      }`}
                    >
                      {strategy.status}
                    </span>
                  </td>

                  <td className="relative px-4 py-3 text-center">
                    <button
                      disabled={isMutating}
                      onClick={() =>
                        setOpenMenu(
                          openMenu === strategy.id ? null : strategy.id
                        )
                      }
                      className="rounded-lg p-2 hover:bg-slate-700/40 disabled:opacity-60"
                    >
                      <EllipsisVertical size={18} />
                    </button>

                    <AnimatePresence>
                      {openMenu === strategy.id && (
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="absolute right-4 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-xl"
                        >
                          <button
                            onClick={() => openTradeMonitor(strategy)}
                            className="flex w-full items-center gap-2 px-4 py-2 text-left hover:bg-slate-800"
                          >
                            <Activity size={16} className="text-emerald-300" />
                            Trade Monitor
                          </button>

                          <button
                            onClick={() =>
                              navigate(`/admin/strategies/${strategy.id}`)
                            }
                            className="flex w-full items-center gap-2 px-4 py-2 text-left hover:bg-slate-800"
                          >
                            <Eye size={16} className="text-blue-300" />
                            View Details
                          </button>

                          <button
                            onClick={() =>
                              navigate(
                                `/admin/strategies/${strategy.id}/settings`
                              )
                            }
                            className="flex w-full items-center gap-2 px-4 py-2 text-left hover:bg-slate-800"
                          >
                            <Settings size={16} className="text-emerald-300" />
                            Settings
                          </button>

                          <button
                            onClick={() => toggleStrategy(strategy)}
                            className="flex w-full items-center gap-2 px-4 py-2 text-left hover:bg-slate-800"
                          >
                            {strategy.status === "active" ? (
                              <>
                                <PowerOff
                                  size={16}
                                  className="text-yellow-300"
                                />
                                Disable Strategy
                              </>
                            ) : (
                              <>
                                <Power
                                  size={16}
                                  className="text-emerald-300"
                                />
                                Enable Strategy
                              </>
                            )}
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-slate-500">
        Strategy list is derived from subscription plans. Trade monitor uses
        account-based trade APIs, so accountId is required for open/closed trades
        and close-trade actions.
      </p>

      <StrategyTradesSlideOver
        open={tradeDrawerOpen}
        onClose={closeTradeMonitor}
        strategy={selectedStrategyForTrades}
      />
    </div>
  );
};

export default Strategies;