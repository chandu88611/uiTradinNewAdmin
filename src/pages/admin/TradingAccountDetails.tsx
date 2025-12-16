import React, { useState } from "react";
import {
  ArrowLeft,
  Server,
  Activity,
  BarChart3,
  RefreshCw,
  Wallet,
  LineChart,
  User,
  Wifi,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";

const dummyAccount = {
  id: "acc1",
  user: "Rahul Sharma",
  broker: "IC Markets",
  accountId: "5023011",
  balance: 1220.5,
  equity: 1187.4,
  vpsNode: "VPS-1",
  strategy: "Golden Scalper",
  status: "connected",
  market: "forex",
  lastSync: "2025-01-05 12:40:22",
};

const dummyTrades = [
  {
    id: 1,
    symbol: "XAUUSD",
    type: "BUY",
    lot: 0.10,
    profit: 12.4,
    time: "12:20:15",
  },
  {
    id: 2,
    symbol: "EURUSD",
    type: "SELL",
    lot: 0.20,
    profit: -4.6,
    time: "12:18:51",
  },
];

const dummyPositions = [
  {
    symbol: "USDJPY",
    type: "BUY",
    lot: 0.30,
    entry: 148.22,
    current: 148.40,
    profit: 5.8,
  },
];

const dummyLogs = [
  "Synced successfully with MT5 terminal.",
  "Strategy Golden Scalper executed a BUY on XAUUSD.",
  "Trade closed with profit of $12.4",
];

const statusColor = {
  connected: "bg-emerald-500/20 text-emerald-300",
  disconnected: "bg-yellow-500/20 text-yellow-300",
};

const TradingAccountDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const acc = dummyAccount; // replace later with API

  return (
    <div className="space-y-7">
      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-slate-300 hover:text-white mb-2"
      >
        <ArrowLeft size={16} /> Back
      </button>

      {/* HEADER */}
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-semibold text-slate-100 flex items-center gap-2">
          <Wallet size={20} className="text-emerald-400" />
          Trading Account Details
        </h1>

        <button
          onClick={() => navigate(`/admin/trading-accounts/${id}/settings`)}
          className="px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700"
        >
          Settings
        </button>
      </div>

      {/* SUMMARY CARD */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* User */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-2 text-slate-400 mb-1">
            <User size={16} /> User
          </div>
          <div className="text-slate-100 font-semibold">{acc.user}</div>
        </div>

        {/* Broker */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-2 text-slate-400 mb-1">
            <Activity size={16} /> Broker
          </div>
          <div className="text-slate-100 font-semibold">
            {acc.broker} — {acc.accountId}
          </div>
        </div>

        {/* Status */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-2 text-slate-400 mb-1">
            <Wifi size={16} /> Status
          </div>
          <span
            className={`px-3 py-1 rounded-full text-sm  `}
          >
            {acc.status}
          </span>
        </div>
      </div>

      {/* Balance + VPS + Strategy */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* Balance */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-slate-400 text-sm">Balance</div>
          <div className="text-2xl font-bold text-emerald-300">
            ${acc.balance.toFixed(2)}
          </div>
        </div>

        {/* Equity */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-slate-400 text-sm">Equity</div>
          <div className="text-2xl font-bold text-cyan-300">
            ${acc.equity.toFixed(2)}
          </div>
        </div>

        {/* VPS NODE */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center">
          <div>
            <div className="text-slate-400 text-sm">VPS Node</div>
            <div className="text-lg font-semibold text-slate-100">
              {acc.vpsNode}
            </div>
          </div>
          <Server size={26} className="text-emerald-400" />
        </div>

        {/* Strategy */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-slate-400 text-sm">Strategy</div>
          <div className="text-lg font-semibold text-slate-100">
            {acc.strategy || "Not Assigned"}
          </div>
        </div>

      </div>

      {/* RECENT TRADES */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-5">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-slate-100 font-semibold flex items-center gap-2">
            <BarChart3 size={16} className="text-emerald-400" />
            Recent Trades
          </h3>
          <button className="text-slate-400 hover:text-slate-200 flex items-center gap-1 text-sm">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {dummyTrades.length === 0 ? (
          <p className="text-slate-500 text-sm">No trades yet.</p>
        ) : (
          <div className="space-y-2">
            {dummyTrades.map((t) => (
              <div
                key={t.id}
                className="flex justify-between p-3 bg-slate-800/50 rounded-lg border border-slate-700"
              >
                <div className="text-slate-300">
                  {t.symbol} — {t.type} ({t.lot} lots)
                </div>
                <div
                  className={`font-semibold ${
                    t.profit >= 0 ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {t.profit >= 0 ? "+" : ""}
                  {t.profit}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* OPEN POSITIONS */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-5">
        <h3 className="text-slate-100 font-semibold mb-4">Open Positions</h3>

        {dummyPositions.length === 0 ? (
          <p className="text-slate-500 text-sm">No open positions.</p>
        ) : (
          <div className="space-y-2">
            {dummyPositions.map((p) => (
              <div
                key={p.symbol}
                className="p-3 rounded-lg bg-slate-800/40 border border-slate-700"
              >
                <div className="flex justify-between">
                  <div className="text-slate-300">
                    {p.symbol} — {p.type} ({p.lot} lots)
                  </div>
                  <div
                    className={`font-semibold ${
                      p.profit >= 0 ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {p.profit >= 0 ? "+" : ""}
                    {p.profit}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* LOGS */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-5">
        <h3 className="text-slate-100 font-semibold mb-3">Activity Logs</h3>

        <ul className="list-disc pl-5 text-slate-400 space-y-1 text-sm">
          {dummyLogs.map((log, idx) => (
            <li key={idx}>{log}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default TradingAccountDetails;
