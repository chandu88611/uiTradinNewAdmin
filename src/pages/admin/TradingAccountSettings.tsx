import React, { useState } from "react";
import {
  ArrowLeft,
  Settings,
  Server,
  Shield,
  LineChart,
  AlertTriangle,
  RefreshCw,
  Cpu,
  User,
  Activity,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

const dummyAccount = {
  id: "acc1",
  user: "Rahul Sharma",
  broker: "IC Markets",
  accountId: "5023011",
  status: "connected",
  vpsNode: "VPS-1",
  strategy: "Golden Scalper",
  allocationMode: "fixed_lot",
  lotSize: 0.10,
  multiplier: 1,
  maxDD: 20,
  maxLot: 2,
};

const tabs = [
  { key: "general", label: "General", icon: Settings },
  { key: "strategy", label: "Strategy", icon: LineChart },
  { key: "vps", label: "VPS", icon: Server },
  { key: "risk", label: "Risk", icon: Shield },
  { key: "advanced", label: "Advanced", icon: Cpu },
];

const TradingAccountSettings: React.FC = () => {
  const [activeTab, setActiveTab] = useState("general");
  const { id } = useParams();
  const navigate = useNavigate();
  const acc = dummyAccount;

  const Field = ({ label, children }: any) => (
    <div className="space-y-1">
      <label className="text-xs text-slate-400">{label}</label>
      {children}
    </div>
  );

  return (
    <div className="space-y-7">
      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-slate-300 hover:text-white mb-2"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <h1 className="text-xl font-semibold tracking-tight text-slate-100 flex items-center gap-2">
        <Settings size={20} className="text-emerald-400" />
        Account Settings
      </h1>

      {/* TAB HEADER */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm transition ${
              activeTab === t.key
                ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
            }`}
          >
            <t.icon size={16} />
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-6">
        {/* ---------------- GENERAL TAB ---------------- */}
        {activeTab === "general" && (
          <>
            <Field label="User">
              <input
                disabled
                value={acc.user}
                className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300"
              />
            </Field>

            <Field label="Broker">
              <input
                disabled
                value={acc.broker}
                className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300"
              />
            </Field>

            <Field label="Account ID">
              <input
                disabled
                value={acc.accountId}
                className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300"
              />
            </Field>

            <Field label="Status">
              <span
                className={`px-3 py-1 rounded-full text-sm ${
                  acc.status === "connected"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-yellow-500/20 text-yellow-300"
                }`}
              >
                {acc.status}
              </span>
            </Field>

            <button className="mt-4 px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 flex items-center gap-2">
              <RefreshCw size={16} />
              Re-sync MT5 Terminal
            </button>
          </>
        )}

        {/* ---------------- STRATEGY TAB ---------------- */}
        {activeTab === "strategy" && (
          <>
            <Field label="Select Strategy">
              <select className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300">
                <option>Golden Scalper</option>
                <option>BTC Swing</option>
                <option>BankNifty Blast</option>
              </select>
            </Field>

            <Field label="Allocation Mode">
              <select className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300">
                <option value="fixed_lot">Fixed Lot</option>
                <option value="percent_master">% of Master</option>
                <option value="risk_based">Risk % Based</option>
              </select>
            </Field>

            <Field label="Lot Size">
              <input
                type="number"
                step="0.01"
                defaultValue={acc.lotSize}
                className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300"
              />
            </Field>

            <Field label="Multiplier">
              <input
                type="number"
                step="0.1"
                defaultValue={acc.multiplier}
                className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300"
              />
            </Field>

            <button className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400">
              Save Strategy Settings
            </button>
          </>
        )}

        {/* ---------------- VPS TAB ---------------- */}
        {activeTab === "vps" && (
          <>
            <Field label="Assigned VPS">
              <select className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300">
                <option>VPS-1</option>
                <option>VPS-2</option>
                <option>VPS-3</option>
              </select>
            </Field>

            <Field label="MT5 Terminal Status">
              <span className="text-emerald-300 text-sm">Running</span>
            </Field>

            <button className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 flex items-center gap-2">
              <RefreshCw size={16} /> Restart Terminal
            </button>

            <button className="px-4 py-2 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600">
              Move to Another VPS
            </button>
          </>
        )}

        {/* ---------------- RISK TAB ---------------- */}
        {activeTab === "risk" && (
          <>
            <Field label="Max Daily Drawdown (%)">
              <input
                type="number"
                defaultValue={acc.maxDD}
                className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300"
              />
            </Field>

            <Field label="Max Lot Size">
              <input
                type="number"
                defaultValue={acc.maxLot}
                className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300"
              />
            </Field>

            <Field label="Auto-Pause After Consecutive Losses">
              <input
                type="number"
                placeholder="e.g. 3"
                className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-slate-300"
              />
            </Field>

            <button className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400">
              Save Risk Settings
            </button>
          </>
        )}

        {/* ---------------- ADVANCED TAB ---------------- */}
        {activeTab === "advanced" && (
          <>
            <button className="px-4 py-2 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 w-full text-left flex items-center gap-2">
              <RefreshCw size={16} /> Force Broker Re-login
            </button>

            <button className="px-4 py-2 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 w-full text-left flex items-center gap-2">
              <Cpu size={16} /> Reset MT5 Terminal Session
            </button>

            <div className="border-t border-slate-700 my-4" />

            <button className="px-4 py-2 rounded-lg bg-rose-600 text-white hover:bg-rose-500 w-full text-left flex items-center gap-2">
              <AlertTriangle size={16} /> Disconnect & Delete Account
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default TradingAccountSettings;
