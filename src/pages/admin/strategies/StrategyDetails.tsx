import React from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Settings2,
  TrendingUp,
  Users,
  Activity,
} from "lucide-react";

// Dummy fetch (replace with API later)
const dummyStrategies = {
  str1: {
    id: "str1",
    name: "Golden Scalper",
    market: "forex",
    category: "scalping",
    status: "active",
    tags: ["fast", "high-frequency"],
    stats: {
      totalTrades: 120,
      winRate: 72,
      activeSubscribers: 58,
    },
    lastSignals: [
      { id: 1, type: "BUY", pair: "EURUSD", price: "1.0835", time: "10:22 AM" },
      { id: 2, type: "SELL", pair: "GBPUSD", price: "1.2712", time: "09:55 AM" },
      { id: 3, type: "BUY", pair: "XAUUSD", price: "2029.10", time: "09:12 AM" },
      { id: 4, type: "SELL", pair: "USDJPY", price: "149.22", time: "08:30 AM" },
      { id: 5, type: "BUY", pair: "BTCUSD", price: "48320", time: "07:45 AM" },
    ],
  },
};

const StrategyDetails: React.FC = () => {
  const { id } = useParams();
  const strategy = dummyStrategies[id as "str1"];

  if (!strategy) {
    return (
      <div className="text-center text-slate-400 py-10">
        Strategy not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Back Button */}
      <Link
        to="/admin/strategies"
        className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-200 text-sm"
      >
        <ArrowLeft size={16} />
        Back to Strategies
      </Link>

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            {strategy.name}
          </h2>
          <p className="text-sm text-slate-400 mt-1 capitalize">
            Market: <b>{strategy.market}</b> • Category: <b>{strategy.category}</b>
          </p>
        </div>

        <Link
          to={`/admin/strategies/${strategy.id}/settings`}
          className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-4 py-2 rounded-lg text-sm hover:bg-emerald-500/30 transition"
        >
          <Settings2 size={16} />
          Settings
        </Link>
      </div>

      {/* STATUS */}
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

      {/* TAGS */}
      <div className="flex items-center gap-2 flex-wrap">
        {strategy.tags.map((tag) => (
          <span
            key={tag}
            className="px-3 py-1 rounded-full text-xs bg-slate-800 border border-slate-700 text-slate-300"
          >
            #{tag}
          </span>
        ))}
      </div>

      {/* STATS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* Total Trades */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 flex flex-col items-start">
          <div className="flex items-center gap-2 text-slate-400">
            <Activity size={18} className="text-emerald-400" />
            Total Trades
          </div>
          <p className="text-2xl font-semibold text-slate-100 mt-2">
            {strategy.stats.totalTrades}
          </p>
        </div>

        {/* Win Rate */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 flex flex-col items-start">
          <div className="flex items-center gap-2 text-slate-400">
            <TrendingUp size={18} className="text-emerald-400" />
            Win Rate
          </div>
          <p className="text-2xl font-semibold text-emerald-300 mt-2">
            {strategy.stats.winRate}%
          </p>
        </div>

        {/* Subscribers */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 flex flex-col items-start">
          <div className="flex items-center gap-2 text-slate-400">
            <Users size={18} className="text-emerald-400" />
            Active Subscribers
          </div>
          <p className="text-2xl font-semibold text-slate-100 mt-2">
            {strategy.stats.activeSubscribers}
          </p>
        </div>

      </div>

      {/* LAST 5 SIGNALS */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-4">
        <h3 className="text-slate-200 font-medium mb-3">Recent Signals</h3>

        <div className="space-y-2">
          {strategy.lastSignals.map((sig) => (
            <div
              key={sig.id}
              className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg px-4 py-2"
            >
              <div className="flex items-center gap-4">
                {/* Signal Type Badge */}
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    sig.type === "BUY"
                      ? "bg-emerald-400/20 text-emerald-300"
                      : "bg-rose-400/20 text-rose-300"
                  }`}
                >
                  {sig.type}
                </span>

                <div>
                  <p className="text-slate-100 text-sm font-semibold">
                    {sig.pair}
                  </p>
                  <p className="text-slate-400 text-xs">Price: {sig.price}</p>
                </div>
              </div>

              <span className="text-slate-500 text-xs">{sig.time}</span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default StrategyDetails;
