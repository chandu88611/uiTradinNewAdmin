// src/pages/admin/trading-accounts/TradingAccounts.tsx
import React, { useState, useMemo } from "react";
import {
  Search,
  MoreVertical,
  Eye,
  Settings,
  PauseCircle,
  Server,
  Trash2,
  Plus,
  Wallet,
} from "lucide-react";

type TradingAccount = {
  id: string;
  user: string;
  broker: string;
  market: "forex" | "indian" | "crypto";
  accountId: string;
  balance: number;
  equity: number;
  vpsNode: string;
  strategy: string | null;
  status: "connected" | "disconnected" | "expired";
  lastSync: string;
};

const dummyAccounts: TradingAccount[] = [
  {
    id: "acc1",
    user: "Rahul Sharma",
    broker: "IC Markets",
    market: "forex",
    accountId: "5023011",
    balance: 1220.5,
    equity: 1187.4,
    vpsNode: "VPS-1",
    strategy: "Golden Scalper",
    status: "connected",
    lastSync: "2025-01-05 12:40:22",
  },
  {
    id: "acc2",
    user: "Amit Gupta",
    broker: "Zerodha",
    market: "indian",
    accountId: "ZR00123",
    balance: 50000,
    equity: 49840,
    vpsNode: "VPS-2",
    strategy: "Bank Nifty Blast",
    status: "disconnected",
    lastSync: "2025-01-04 09:25:10",
  },
  {
    id: "acc3",
    user: "John Wick",
    broker: "Binance",
    market: "crypto",
    accountId: "BIN-8832",
    balance: 890,
    equity: 870,
    vpsNode: "VPS-1",
    strategy: "BTC Swing Master",
    status: "connected",
    lastSync: "2025-01-05 12:48:50",
  },
];

const statusColors = {
  connected: "bg-emerald-400/20 text-emerald-300",
  disconnected: "bg-yellow-400/20 text-yellow-300",
  expired: "bg-rose-400/20 text-rose-300",
};

const TradingAccounts: React.FC = () => {
  const [accounts, setAccounts] = useState(dummyAccounts);
  const [search, setSearch] = useState("");
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return accounts.filter((acc) =>
      [
        acc.user,
        acc.broker,
        acc.accountId,
        acc.strategy || "",
        acc.market,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [search, accounts]);

  const deleteAccount = (id: string) => {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    setMenuOpenId(null);
  };

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold tracking-tight flex items-center gap-2 text-slate-100">
          <Wallet className="text-emerald-400" size={20} /> Trading Accounts
        </h2>

        <button className="flex items-center gap-2 bg-emerald-500 px-4 py-2 rounded-xl text-slate-950 font-semibold text-sm hover:bg-emerald-400">
          <Plus size={16} /> Add Account
        </button>
      </div>

      {/* SEARCH */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-3 w-full md:w-72">
          <Search size={16} className="text-slate-500" />
          <input
            placeholder="Search accounts…"
            className="w-full bg-transparent px-2 py-2 text-sm text-slate-200 outline-none"
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className=" rounded-xl border border-slate-800 bg-slate-900/40 shadow-xl">
        <table className="min-w-full text-sm text-slate-300">
          <thead className="bg-slate-900/60 border-b border-slate-800 text-slate-400">
            <tr>
              <th className="px-4 py-3 text-left">User</th>
              <th className="px-4 py-3 text-left">Broker</th>
              <th className="px-4 py-3 text-left">Market</th>
              <th className="px-4 py-3 text-left">Account ID</th>
              <th className="px-4 py-3 text-left">Balance</th>
              <th className="px-4 py-3 text-left">Equity</th>
              <th className="px-4 py-3 text-left">Strategy</th>
              <th className="px-4 py-3 text-left">VPS Node</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map((acc) => (
              <tr
                key={acc.id}
                className="border-b border-slate-800/70 hover:bg-slate-800/40"
              >
                <td className="px-4 py-3 text-slate-100">{acc.user}</td>
                <td className="px-4 py-3">{acc.broker}</td>
                <td className="px-4 py-3 capitalize">{acc.market}</td>
                <td className="px-4 py-3">{acc.accountId}</td>
                <td className="px-4 py-3">${acc.balance.toFixed(2)}</td>
                <td className="px-4 py-3">${acc.equity.toFixed(2)}</td>
                <td className="px-4 py-3">{acc.strategy || "—"}</td>
                <td className="px-4 py-3">{acc.vpsNode}</td>

                <td className="px-4 py-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs ${
                      statusColors[acc.status]
                    }`}
                  >
                    {acc.status}
                  </span>
                </td>

                {/* ACTION MENU */}
                <td className="px-4 py-3 text-center relative">
                  <button
                    onClick={() =>
                      setMenuOpenId(menuOpenId === acc.id ? null : acc.id)
                    }
                    className="p-2 rounded-lg hover:bg-slate-700 text-slate-300"
                  >
                    <MoreVertical size={16} />
                  </button>

                  {/* MENU */}
                  {menuOpenId === acc.id && (
                    <div className="absolute right-6 top-10 w-44 bg-slate-900 border border-slate-700 rounded-xl shadow-xl z-20">
                      <button className="flex items-center gap-2 w-full px-3 py-2 text-xs text-slate-200 hover:bg-slate-800">
                        <Eye size={14} /> View Details
                      </button>

                      <button className="flex items-center gap-2 w-full px-3 py-2 text-xs text-slate-200 hover:bg-slate-800">
                        <Settings size={14} /> Settings
                      </button>

                      <button className="flex items-center gap-2 w-full px-3 py-2 text-xs text-yellow-300 hover:bg-slate-800">
                        <PauseCircle size={14} /> Pause Trading
                      </button>

                      <button className="flex items-center gap-2 w-full px-3 py-2 text-xs text-blue-300 hover:bg-slate-800">
                        <Server size={14} /> Reassign VPS
                      </button>

                      <button
                        onClick={() => deleteAccount(acc.id)}
                        className="flex items-center gap-2 w-full px-3 py-2 text-xs text-rose-400 hover:bg-slate-800"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TradingAccounts;
