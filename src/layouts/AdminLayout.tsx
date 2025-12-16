import React, { useState } from "react";
import { Outlet, NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import {
  LayoutDashboard,
  Users,
  LineChart,
  Wallet,
  CreditCard,
  Server,
  Network,
  Activity,
  RadioTower,
  ShieldCheck,
  FileText,
  Settings2,
  Mail,
  BarChart3,
  LifeBuoy,
  ChevronLeft,
  Menu,
  LucideIcon,
} from "lucide-react";

type MenuItem = {
  label: string;
  icon: LucideIcon;
  to?: string;
  section?: string;
};

const menuItems: MenuItem[] = [
  { section: "Main", label: "Dashboard", icon: LayoutDashboard, to: "/admin/dashboard" },

  { section: "Users", label: "Users", icon: Users, to: "/admin/users" },
  { label: "Strategies", icon: LineChart, to: "/admin/strategies" },

  { section: "Billing", label: "Trading Accounts", icon: Wallet, to: "/admin/trading-accounts" },
  { label: "Plans", icon: BarChart3, to: "/admin/plans" },
  { label: "Subscriptions", icon: CreditCard, to: "/admin/subscriptions" },
  { label: "Payments", icon: FileText, to: "/admin/payments" },

  { section: "Infrastructure", label: "Brokers", icon: Network, to: "/admin/brokers" },
  { label: "VPS Nodes", icon: Server, to: "/admin/vps-nodes" },
  { label: "Live Trade Feed", icon: Activity, to: "/admin/live-trade-feed" },
  { label: "Task Queue", icon: RadioTower, to: "/admin/tasks" },
  { label: "Errors", icon: ShieldCheck, to: "/admin/errors" },

  { section: "Analytics", label: "Revenue", icon: BarChart3, to: "/admin/analytics/revenue" },
  { label: "Strategies", icon: LineChart, to: "/admin/analytics/strategies" },
  { label: "User Growth", icon: Users, to: "/admin/analytics/user-growth" },

  { section: "System", label: "Risk Rules", icon: ShieldCheck, to: "/admin/risk-rules" },
  { label: "Audit Logs", icon: FileText, to: "/admin/audit-logs" },

  { section: "Settings", label: "General Settings", icon: Settings2, to: "/admin/settings/general" },
  { label: "Email Templates", icon: Mail, to: "/admin/settings/email-templates" },
  { label: "API Keys", icon: RadioTower, to: "/admin/settings/api-keys" },
  { label: "Support Tickets", icon: LifeBuoy, to: "/admin/support/tickets" },
];

const AdminLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSidebar = () => setCollapsed((c) => !c);

  const renderMenu = (isMobile = false) => {
    let currentSection: string | null = null;

    return (
      <nav className="mt-4 space-y-2">
        {menuItems.map((item, idx) => {
          const showSectionHeader =
            item.section && item.section !== currentSection;

          currentSection = item.section || currentSection;

          return (
            <div key={item.label + idx}>
              {showSectionHeader && (
                <div
                  className={`mt-4 mb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500 ${
                    collapsed ? "px-2 text-center" : "px-4"
                  }`}
                >
                  {item.section}
                </div>
              )}

              <NavLink
                to={item.to || "#"}
                className={({ isActive }) =>
                  [
                    "group flex items-center rounded-xl px-3 py-2 text-sm transition-all duration-150",
                    "border border-transparent",
                    isActive
                      ? "bg-emerald-500/15 border-emerald-400/60 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.45)]"
                      : "text-slate-300 hover:text-white hover:bg-slate-900 hover:border-slate-700",
                  ].join(" ")
                }
                onClick={() => {
                  if (isMobile) setMobileOpen(false);
                }}
              >
                <item.icon
                  size={18}
                  className="mr-2 text-emerald-400 group-hover:text-emerald-300"
                />

                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            </div>
          );
        })}
      </nav>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex overflow-hidden">

      {/* ---------------------- SIDEBAR (FIXED) ---------------------- */}
      <aside
        className={`hidden md:flex flex-col fixed left-0 top-0 h-full border-r border-slate-800/80 bg-slate-950/90 backdrop-blur-xl z-40 transition-all duration-300 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Logo + Collapse Button */}
        <div className="flex items-center justify-between px-3 py-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <img src="/assets/images/resources/logo-1.png" alt="Logo" className="h-8" />
            {!collapsed && (
              <div>
                <div className="text-sm font-semibold">TradebroX Admin</div>
                <div className="text-[11px] text-slate-400">Control Center</div>
              </div>
            )}
          </div>

          <button
            onClick={toggleSidebar}
            className="h-8 w-8 flex items-center justify-center rounded-full border border-slate-700 bg-slate-900 hover:border-emerald-400"
          >
            <ChevronLeft
              size={16}
              className={`${collapsed ? "rotate-180" : ""} transition-transform`}
            />
          </button>
        </div>

        {/* SCROLLABLE MENU */}
        <div className="flex-1 overflow-y-auto px-2 pb-6 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
          {renderMenu()}
        </div>
      </aside>

      {/* MOBILE SIDEBAR BUTTON */}
      <div className="md:hidden fixed top-3 left-3 z-50">
        <button
          onClick={() => setMobileOpen(true)}
          className="h-9 w-9 flex items-center justify-center rounded-full border border-slate-700 bg-slate-950 text-slate-100 shadow-xl"
        >
          <Menu size={18} />
        </button>
      </div>

      {/* ---------------------- MOBILE DRAWER ---------------------- */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "spring", stiffness: 270, damping: 28 }}
              className="fixed inset-y-0 left-0 w-64 bg-slate-950/95 backdrop-blur-xl border-r border-slate-800/80 z-50 md:hidden"
            >
              <div className="px-3 py-4 border-b border-slate-800/80 flex justify-between">
                <img src="/assets/images/resources/logo-1.png" className="h-8" />
                <button
                  onClick={() => setMobileOpen(false)}
                  className="h-8 w-8 flex items-center justify-center rounded-full border border-slate-700 bg-slate-900"
                >
                  <ChevronLeft size={16} />
                </button>
              </div>

              <div className="overflow-y-auto px-2 pb-6">
                {renderMenu(true)}
              </div>
            </motion.div>

            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 bg-black/60 z-40 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
          </>
        )}
      </AnimatePresence>

      {/* ---------------------- MAIN AREA ---------------------- */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          collapsed ? "md:ml-20" : "md:ml-64"
        }`}
      >
        {/* FIXED TOP BAR */}
        <div className="sticky top-0 z-20 bg-slate-950/85 backdrop-blur border-b border-slate-800 px-4 py-3 flex justify-between">
          <div>
            <h1 className="text-sm font-semibold">TradebroX Admin Console</h1>
            <p className="text-[11px] text-slate-400">
              Manage strategies, clients, and infrastructure.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80 text-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Live
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80">
              <span className="h-6 w-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
                AD
              </span>
              <span className="hidden sm:inline text-xs">Admin</span>
            </div>
          </div>
        </div>

        {/* PAGE CONTENT – SCROLLABLE */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
