import React, { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  CreditCard,
  Power,
  PowerOff,
  Settings2,
  Users,
} from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import { useAdminGetPlansQuery } from "../../../services/subscriptionPlanApi";

import {
  useAdminDisableStrategyMutation,
  useAdminEnableStrategyMutation,
} from "../../../services/strategyApi";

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
  if (value === "INDIA" || value === "INDIAN" || value === "NSE") return "indian";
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
      typeof plan?.isStrategyEnabled === "boolean" ||
      typeof plan?.strategyEnabled === "boolean"
    );
  });

  if (explicitStrategyState) {
    return Boolean(
      explicitStrategyState?.strategy?.isEnabled ??
        explicitStrategyState?.strategy?.enabled ??
        explicitStrategyState?.isStrategyEnabled ??
        explicitStrategyState?.strategyEnabled
    );
  }

  return plans.some((plan) => plan?.isActive !== false);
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
    };
  });
};

const formatDate = (date?: string): string => {
  if (!date) return "-";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleString();
};

const getPlanPrice = (plan: any): string => {
  const pricing = plan?.pricing;

  if (!pricing) return "-";
  if (pricing?.isFree) return "Free";

  const amount =
    pricing?.priceInr ??
    pricing?.amountInr ??
    pricing?.price ??
    plan?.priceInr ??
    plan?.price;

  if (amount === undefined || amount === null) return "-";

  return `₹${amount}`;
};

const StrategyDetails: React.FC = () => {
  const { id } = useParams();

  const strategyId = Number(id);
  const hasValidStrategyId = Number.isFinite(strategyId) && strategyId > 0;

  const {
    data: plansResponse,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useAdminGetPlansQuery(
    {
      chunkSize: 500,
      initialOffset: 0,
    },
    {
      skip: !hasValidStrategyId,
    }
  );

  const [enableStrategy, { isLoading: isEnabling }] =
    useAdminEnableStrategyMutation();

  const [disableStrategy, { isLoading: isDisabling }] =
    useAdminDisableStrategyMutation();

  const plans = useMemo(() => {
    return normalizeArrayResponse<any>(plansResponse);
  }, [plansResponse]);

  const strategies = useMemo(() => {
    return buildStrategiesFromPlans(plans);
  }, [plans]);

  const strategy = useMemo(() => {
    return strategies.find((item) => item.strategyId === strategyId) || null;
  }, [strategies, strategyId]);

  const isMutating = isEnabling || isDisabling;

  const handleToggle = async () => {
    if (!strategy) return;

    const nextAction = strategy.status === "active" ? "disable" : "enable";

    const result = await Swal.fire({
      ...swalDark,
      title:
        nextAction === "enable"
          ? `Enable ${strategy.name}?`
          : `Disable ${strategy.name}?`,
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

  if (!hasValidStrategyId) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/strategies"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-200 text-sm"
        >
          <ArrowLeft size={16} />
          Back to Strategies
        </Link>

        <p className="text-rose-300">Invalid strategy id.</p>
      </div>
    );
  }

  if (isLoading || isFetching) {
    return <p className="text-slate-400">Loading strategy details...</p>;
  }

  if (isError || !strategy) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/strategies"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-200 text-sm"
        >
          <ArrowLeft size={16} />
          Back to Strategies
        </Link>

        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6">
          <h2 className="text-lg font-semibold text-slate-100">
            Strategy not found
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Could not find strategy #{id} from subscription plan data.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/admin/strategies"
        className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-200 text-sm"
      >
        <ArrowLeft size={16} />
        Back to Strategies
      </Link>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            {strategy.name}
          </h2>

          <p className="text-sm text-slate-400 mt-1 capitalize">
            Market: <b>{strategy.market}</b> • Category:{" "}
            <b>{strategy.category}</b>
          </p>

          <p className="text-xs text-slate-500 mt-1">
            Strategy ID: {strategy.strategyId} • Plans: {strategy.planCount}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={`/admin/strategies/${strategy.strategyId}/settings`}
            className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-4 py-2 rounded-lg text-sm hover:bg-emerald-500/30 transition"
          >
            <Settings2 size={16} />
            Settings
          </Link>

          <button
            onClick={handleToggle}
            disabled={isMutating}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm border disabled:opacity-60 ${
              strategy.status === "active"
                ? "bg-yellow-500/20 border-yellow-400/30 text-yellow-300 hover:bg-yellow-500/30"
                : "bg-emerald-500/20 border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/30"
            }`}
          >
            {strategy.status === "active" ? (
              <>
                <PowerOff size={16} />
                Disable
              </>
            ) : (
              <>
                <Power size={16} />
                Enable
              </>
            )}
          </button>
        </div>
      </div>

      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 w-fit">
        <span
          className={`px-4 py-1 rounded-full text-sm ${
            strategy.status === "active"
              ? "bg-emerald-400/20 text-emerald-300"
              : "bg-yellow-400/20 text-yellow-300"
          }`}
        >
          {strategy.status.toUpperCase()}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {strategy.tags.length > 0 ? (
          strategy.tags.map((tag) => (
            <span
              key={tag}
              className="px-3 py-1 rounded-full text-xs bg-slate-800 border border-slate-700 text-slate-300"
            >
              #{tag}
            </span>
          ))
        ) : (
          <span className="text-sm text-slate-500">No tags</span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center gap-2 text-slate-400">
            <CreditCard size={18} className="text-emerald-400" />
            Linked Plans
          </div>

          <p className="text-2xl font-semibold text-slate-100 mt-2">
            {strategy.planCount}
          </p>
        </div>

        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center gap-2 text-slate-400">
            <Activity size={18} className="text-emerald-400" />
            Strategy ID
          </div>

          <p className="text-2xl font-semibold text-slate-100 mt-2">
            {strategy.strategyId}
          </p>
        </div>

        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center gap-2 text-slate-400">
            <Users size={18} className="text-emerald-400" />
            Market
          </div>

          <p className="text-2xl font-semibold text-slate-100 mt-2 capitalize">
            {strategy.market}
          </p>
        </div>
      </div>

      <div className="bg-slate-900/40 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800">
          <h3 className="text-slate-200 font-medium">Linked Plans</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-slate-300">
            <thead className="bg-slate-900/60 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 text-left">Plan ID</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Market</th>
                <th className="px-4 py-3 text-left">Price</th>
                <th className="px-4 py-3 text-left">Active</th>
                <th className="px-4 py-3 text-left">Updated</th>
              </tr>
            </thead>

            <tbody>
              {strategy.rawPlans.map((plan) => (
                <tr
                  key={String(plan?.id)}
                  className="border-b border-slate-800/70 hover:bg-slate-800/40 transition"
                >
                  <td className="px-4 py-3">{plan?.id ?? "-"}</td>
                  <td className="px-4 py-3 text-slate-100">
                    {plan?.name ?? "-"}
                  </td>
                  <td className="px-4 py-3">
                    {plan?.planTypeCode ?? plan?.metadata?.tier ?? "-"}
                  </td>
                  <td className="px-4 py-3">
                    {plan?.marketCode ?? plan?.metadata?.market ?? "-"}
                  </td>
                  <td className="px-4 py-3">{getPlanPrice(plan)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs ${
                        plan?.isActive !== false
                          ? "bg-emerald-400/20 text-emerald-300"
                          : "bg-yellow-400/20 text-yellow-300"
                      }`}
                    >
                      {plan?.isActive !== false ? "active" : "inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {formatDate(plan?.updatedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        This page uses subscription-plan data because direct strategy details API
        is not present in the backend documentation.
      </p>
    </div>
  );
};

export default StrategyDetails;