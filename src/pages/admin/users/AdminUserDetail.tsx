import React, { useState, useEffect } from "react";
import {
  Mail,
  User,
  Calendar,
  ShieldCheck,
  Smartphone,
  Ban,
  Trash2,
  RefreshCcw,
  Wallet,
  CreditCard,
  ArrowRight,
  Monitor,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";

const dummyUser = {
  id: 1,
  name: "Rahul Sharma",
  email: "rahul@example.com",
  role: "user",
  status: "active",
  joinedAt: "2024-03-21T10:20:00Z",

  accounts: [
    {
      id: "ACC231",
      broker: "Zerodha",
      accountId: "ZX928312",
      createdAt: "2024-04-01",
      status: "connected",
      balance: 12000,
    },
    {
      id: "ACC982",
      broker: "Dhan",
      accountId: "DH73211",
      createdAt: "2024-04-10",
      status: "connected",
      balance: 5600,
    },
  ],

  subscription: {
    plan: "Pro Monthly",
    status: "active",
    renewsOn: "2024-05-21",
    billing: "Auto-debit",
  },

  logs: [
    { time: "2024-04-12 09:22", ip: "192.168.1.22", device: "Chrome / MacOS" },
    { time: "2024-04-09 15:04", ip: "192.168.1.35", device: "Chrome / Windows" },
    { time: "2024-04-05 20:11", ip: "192.168.1.25", device: "Mobile / Safari" },
  ],
};

const statusColors: Record<string, string> = {
  active: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
  disabled: "bg-rose-500/20 text-rose-300 border-rose-400/40",
  pending: "bg-yellow-500/20 text-yellow-300 border-yellow-400/40",
};

const AdminUserDetails: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // Simulate API fetch
    setUser(dummyUser);
  }, [id]);

  if (!user) return <p className="text-slate-400">Loading...</p>;

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">User Details</h1>
          <p className="text-xs text-slate-400">ID: {user.id}</p>
        </div>

        <button
          onClick={() => navigate("/admin/users")}
          className="text-sm px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 hover:border-emerald-400 hover:text-emerald-300 transition"
        >
          Back to Users
        </button>
      </div>

      {/* USER CARD */}
      <div className="border border-slate-800 bg-slate-900/60 rounded-2xl p-6 backdrop-blur shadow-xl">

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* LEFT SIDE */}
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-300 font-bold text-xl">
              {user.name.charAt(0)}
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-100">{user.name}</h2>
              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Mail size={14} /> {user.email}
              </div>

              <div className="flex items-center gap-2 text-slate-400 text-sm mt-1">
                <Calendar size={14} /> Joined{" "}
                {new Date(user.joinedAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          {/* RIGHT SIDE */}
          <div className="flex flex-col gap-2 text-sm">
            <span
              className={`px-3 py-1 text-xs rounded-full border uppercase tracking-wide w-fit ${
                statusColors[user.status]
              }`}
            >
              {user.status}
            </span>

            <span className="px-3 py-1 text-xs rounded-full bg-slate-800 border border-slate-700 w-fit">
              Role: {user.role}
            </span>
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="px-4 py-2 bg-slate-800 rounded-xl border border-slate-700 text-sm hover:border-yellow-400 hover:text-yellow-300 transition flex items-center gap-2">
            <Ban size={14} /> Disable User
          </button>

          <button className="px-4 py-2 bg-slate-800 rounded-xl border border-slate-700 text-sm hover:border-rose-400 hover:text-rose-300 transition flex items-center gap-2">
            <Trash2 size={14} /> Delete User
          </button>

          <button className="px-4 py-2 bg-slate-800 rounded-xl border border-slate-700 text-sm hover:border-emerald-400 hover:text-emerald-300 transition flex items-center gap-2">
            <RefreshCcw size={14} /> Reset Password
          </button>
        </div>
      </div>

      {/* TRADING ACCOUNTS */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-100">Trading Accounts</h3>

        <div className="grid md:grid-cols-2 gap-4">
          {user.accounts.map((acc: any) => (
            <div
              key={acc.id}
              className="border border-slate-800 bg-slate-900/60 rounded-xl p-4"
            >
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-slate-100 font-medium">{acc.broker}</h4>
                  <p className="text-xs text-slate-500">{acc.accountId}</p>
                </div>

                <Wallet size={20} className="text-emerald-300" />
              </div>

              <div className="mt-3 text-sm text-slate-300">
                Balance: <span className="text-emerald-400">₹{acc.balance}</span>
              </div>

              <div className="text-xs text-slate-500 mt-1">
                Joined: {acc.createdAt}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SUBSCRIPTION INFO */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-100">Subscription</h3>

        <div className="border border-slate-800 rounded-xl p-5 bg-slate-900/60">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-300 text-sm">Current Plan</p>
              <h4 className="text-slate-100 text-lg">{user.subscription.plan}</h4>

              <p className="text-xs text-slate-500 mt-1">
                Renews on {user.subscription.renewsOn}
              </p>
            </div>

            <CreditCard size={32} className="text-emerald-300" />
          </div>

          <p className="text-sm text-slate-400 mt-2">
            Billing: {user.subscription.billing}
          </p>
        </div>
      </section>

      {/* LOGIN ACTIVITY */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-100">Recent Login Activity</h3>

        <div className="border border-slate-800 rounded-xl bg-slate-900/60 p-4 divide-y divide-slate-800">
          {user.logs.map((log: any, idx: number) => (
            <div key={idx} className="py-3 flex justify-between items-center">
              <div>
                <p className="text-slate-100 text-sm">{log.time}</p>
                <p className="text-slate-500 text-xs">{log.device}</p>
              </div>

              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Monitor size={14} />
                {log.ip}
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
};

export default AdminUserDetails;
