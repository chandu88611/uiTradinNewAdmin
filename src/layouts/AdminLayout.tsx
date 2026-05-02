import React, { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";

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
  LogOut,
  LucideIcon,
} from "lucide-react";

import { useGetProfileQuery, useLogoutMutation } from "../services/userApi";

type MenuItem = {
  label: string;
  icon: LucideIcon;
  to?: string;
  section?: string;
};

const menuItems: MenuItem[] = [
  {
    section: "Main",
    label: "Dashboard",
    icon: LayoutDashboard,
    to: "/admin/dashboard",
  },
  {
    section: "Users",
    label: "Users",
    icon: Users,
    to: "/admin/users",
  },
  {
    label: "Strategies",
    icon: LineChart,
    to: "/admin/strategies",
  },
  {
    section: "Billing",
    label: "Trading Accounts",
    icon: Wallet,
    to: "/admin/trading-accounts",
  },
  {
    label: "Plans",
    icon: BarChart3,
    to: "/admin/plans",
  },
  {
    label: "Subscriptions",
    icon: CreditCard,
    to: "/admin/subscriptions",
  },
  {
    label: "Payments",
    icon: FileText,
    to: "/admin/payments",
  },
  {
    label: "Withdrawals",
    icon: Wallet,
    to: "/admin/withdrawals",
  },
  {
    section: "CRM",
    label: "Customers",
    icon: Users,
    to: "/admin/customers",
  },
  {
    label: "Leads",
    icon: FileText,
    to: "/admin/leads",
  },
  {
    label: "Legal Leads",
    icon: ShieldCheck,
    to: "/admin/legal-leads",
  },
  {
    label: "Support Tickets",
    icon: LifeBuoy,
    to: "/admin/support/tickets",
  },
  {
    section: "Infrastructure",
    label: "Brokers",
    icon: Network,
    to: "/admin/brokers",
  },
  {
    label: "VPS Nodes",
    icon: Server,
    to: "/admin/vps-nodes",
  },
  {
    label: "Live Trade Feed",
    icon: Activity,
    to: "/admin/live-trade-feed",
  },
  {
    label: "Task Queue",
    icon: RadioTower,
    to: "/admin/tasks",
  },
  {
    label: "Errors",
    icon: ShieldCheck,
    to: "/admin/errors",
  },
  {
    section: "Analytics",
    label: "Revenue",
    icon: BarChart3,
    to: "/admin/analytics/revenue",
  },
  {
    label: "Strategy Analytics",
    icon: LineChart,
    to: "/admin/analytics/strategies",
  },
  {
    label: "User Growth",
    icon: Users,
    to: "/admin/analytics/user-growth",
  },
  {
    section: "System",
    label: "Risk Rules",
    icon: ShieldCheck,
    to: "/admin/risk-rules",
  },
  {
    label: "Trade Schedule",
    icon: Activity,
    to: "/admin/trade-schedule",
  },
  {
    label: "Audit Logs",
    icon: FileText,
    to: "/admin/audit-logs",
  },
  {
    section: "Settings",
    label: "General Settings",
    icon: Settings2,
    to: "/admin/settings/general",
  },
  {
    label: "Email Templates",
    icon: Mail,
    to: "/admin/settings/email-templates",
  },
  {
    label: "API Keys",
    icon: RadioTower,
    to: "/admin/settings/api-keys",
  },
];

const getInitials = (name?: string, email?: string) => {
  const value = name || email || "Admin";

  const parts = value
    .replace(/@.*/, "")
    .split(/[.\s_-]+/)
    .filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return value.slice(0, 2).toUpperCase();
};

const AdminLayout: React.FC = () => {
  const navigate = useNavigate();

  const { data: adminUser } = useGetProfileQuery();
  const [logout, { isLoading: isLogoutLoading }] = useLogoutMutation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSidebar = () => {
    setCollapsed((current) => !current);
  };

  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } catch {
      // even if API fails, still move user out of admin UI
    }

    toast.success("Logged out successfully");
    navigate("/sign-in", { replace: true });
  };

  const renderMenu = (isMobile = false) => {
    let currentSection: string | null = null;

    return (
      <nav className="mt-4 space-y-2">
        {menuItems.map((item, idx) => {
          const showSectionHeader =
            item.section && item.section !== currentSection;

          currentSection = item.section || currentSection;

          return (
            <div key={`${item.label}-${idx}`}>
              {showSectionHeader && (
                <div
                  className={`mb-1 mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500 ${
                    collapsed && !isMobile ? "px-2 text-center" : "px-4"
                  }`}
                >
                  {(!collapsed || isMobile) && item.section}
                </div>
              )}

              <NavLink
                to={item.to || "#"}
                className={({ isActive }) =>
                  [
                    "group flex items-center rounded-xl px-3 py-2 text-sm transition-all duration-150",
                    "border border-transparent",
                    isActive
                      ? "bg-emerald-500/15 border-emerald-400/60 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.35)]"
                      : "text-slate-300 hover:border-slate-700 hover:bg-slate-900 hover:text-white",
                  ].join(" ")
                }
                onClick={() => {
                  if (isMobile) {
                    setMobileOpen(false);
                  }
                }}
              >
                <item.icon
                  size={18}
                  className={`text-emerald-400 group-hover:text-emerald-300 ${
                    collapsed && !isMobile ? "mx-auto" : "mr-2"
                  }`}
                />

                {(!collapsed || isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </NavLink>
            </div>
          );
        })}
      </nav>
    );
  };

  return (
    <div className="flex min-h-screen overflow-hidden bg-slate-950 text-slate-50">
      <aside
        className={`fixed left-0 top-0 z-40 hidden h-full flex-col border-r border-slate-800/80 bg-slate-950/95 backdrop-blur-xl transition-all duration-300 md:flex ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800/80 px-3 py-4">
          <div className="flex items-center gap-2 overflow-hidden">
            <img
              src="/assets/images/resources/logo-1.png"
              alt="TradebroX"
              className="h-8 shrink-0"
            />

            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">
                  TradebroX Admin
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  Control Center
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleSidebar}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-900 hover:border-emerald-400"
          >
            <ChevronLeft
              size={16}
              className={`${collapsed ? "rotate-180" : ""} transition-transform`}
            />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-6 scrollbar-thin scrollbar-track-slate-900 scrollbar-thumb-slate-700">
          {renderMenu(false)}
        </div>

        <div className="border-t border-slate-800/80 p-3">
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLogoutLoading}
            className="flex w-full items-center rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-300 transition hover:border-rose-400/70 hover:bg-rose-500/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut
              size={18}
              className={`${collapsed ? "mx-auto" : "mr-2"} text-rose-400`}
            />

            {!collapsed && (
              <span>{isLogoutLoading ? "Logging out..." : "Logout"}</span>
            )}
          </button>
        </div>
      </aside>

      <div className="fixed left-3 top-3 z-50 md:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-950 text-slate-100 shadow-xl"
        >
          <Menu size={18} />
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "spring", stiffness: 270, damping: 28 }}
              className="fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-800/80 bg-slate-950/95 backdrop-blur-xl md:hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-800/80 px-3 py-4">
                <div className="flex items-center gap-2">
                  <img
                    src="/assets/images/resources/logo-1.png"
                    alt="TradebroX"
                    className="h-8"
                  />

                  <div>
                    <div className="text-sm font-semibold">
                      TradebroX Admin
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Control Center
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-900"
                >
                  <ChevronLeft size={16} />
                </button>
              </div>

              <div className="h-[calc(100%-130px)] overflow-y-auto px-2 pb-6">
                {renderMenu(true)}
              </div>

              <div className="border-t border-slate-800/80 p-3">
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLogoutLoading}
                  className="flex w-full items-center rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-300 transition hover:border-rose-400/70 hover:bg-rose-500/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogOut size={18} className="mr-2 text-rose-400" />
                  {isLogoutLoading ? "Logging out..." : "Logout"}
                </button>
              </div>
            </motion.div>

            <motion.div
              className="fixed inset-0 z-40 bg-black/60 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
          </>
        )}
      </AnimatePresence>

      <div
        className={`flex flex-1 flex-col transition-all duration-300 ${
          collapsed ? "md:ml-20" : "md:ml-64"
        }`}
      >
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-800 bg-slate-950/85 px-4 py-3 backdrop-blur">
          <div className="pl-10 md:pl-0">
            <h1 className="text-sm font-semibold">TradebroX Admin Console</h1>
            <p className="text-[11px] text-slate-400">
              Manage users, plans, billing, support, and trading operations.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs sm:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Live
            </div>

            <div className="flex items-center gap-2 rounded-full bg-slate-900/80 px-3 py-1.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-semibold text-emerald-300">
                {getInitials(adminUser?.name, adminUser?.email)}
              </span>

              <div className="hidden text-left sm:block">
                <div className="max-w-[140px] truncate text-xs font-medium text-slate-100">
                  {adminUser?.name || "Admin"}
                </div>
                <div className="max-w-[140px] truncate text-[10px] text-slate-400">
                  {adminUser?.email}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;