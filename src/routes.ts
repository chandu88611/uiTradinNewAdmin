import { lazy } from "react";
type AnyCmp = React.ComponentType<any>;
type LazyAnyCmp = React.LazyExoticComponent<AnyCmp>;
export type AppRoute = { path: string; element: AnyCmp | LazyAnyCmp };

// ------------------------
// PUBLIC / AUTH (ADMIN APP)
// // ------------------------
// const Home = lazy(() => import("./pages/public/Landing"));
// const About = lazy(() => import("./pages/public/Contact"));
const SignIn = lazy(() => import("./pages/auth/SignIn"));
const SignUp = lazy(() => import("./pages/auth/SignUp"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassowrd = lazy(() => import("./pages/auth/ResetPassowrd"));

// ------------------------
// EXISTING ADMIN PAGES
// ------------------------
const TradingAccounts = lazy(() => import("./pages/admin/Accounts"));
const TradingAccountsDetails = lazy(() => import("./pages/admin/TradingAccountDetails"));
const TradingAccountSettings = lazy(() => import("./pages/admin/TradingAccountSettings"));

// STRATEGY MODULE (3 pages)
const AdminStrategies = lazy(() => import("./pages/admin/strategies/Strategies"));
const AdminStrategyDetails = lazy(() => import("./pages/admin/strategies/StrategyDetails"));
const AdminStrategySettings = lazy(() => import("./pages/admin/strategies/StrategySettings"));

const TradingViewIndicators = lazy(() => import("./pages/admin/Tradingview"));

const Subscribers = lazy(
  () => import("./pages/admin/copy-trading/Subscribers"),
);
const CopySettings = lazy(
  () => import("./pages/admin/copy-trading/CopySettings"),
);
const StrategyLinking = lazy(
  () => import("./pages/admin/copy-trading/StrategyLinking"),
);
const FanoutSettings = lazy(
  () => import("./pages/admin/copy-trading/FanoutSettings"),
);
const LiveTradingPage = lazy(
  () => import("./pages/admin/copy-trading/LiveTrading"),
);
const CopyTradingStatus = lazy(
  () => import("./pages/admin/copy-trading/CopyTradingStatus"),
);

const BillingDashboard = lazy(
  () => import("./pages/admin/dashboard/BillingDashboard"),
);

// ------------------------
// NEW ADMIN PAGES (PLACEHOLDERS TO BUILD)
// ------------------------

// Dashboard (we'll use BillingDashboard as the main admin dashboard route)
const AdminDashboard = BillingDashboard;

// Users & roles
const AdminUsers = lazy(() => import("./pages/admin/users/AdminUsers"));
const AdminUserDetail = lazy(
  () => import("./pages/admin/users/AdminUserDetail"),
);
// const AdminRoles = lazy(() => import("./pages/admin/users/AdminRoles")); // (later if needed)

// Plans & platform subscriptions
const AdminPlans = lazy(() => import("./pages/admin/plans/AdminPlans"));
const AdminPlanForm = lazy(
  () => import("./pages/admin/plans/AdminPlanForm"),
);

const AdminSubscriptions = lazy(
  () => import("./pages/admin/billing/AdminSubscriptions"),
);
const AdminPayments = lazy(
  () => import("./pages/admin/billing/AdminPayments"),
);

// Broker & trading infra
const AdminBrokers = lazy(
  () => import("./pages/admin/brokers/AdminBrokers"),
);
const AdminBrokerForm = lazy(
  () => import("./pages/admin/brokers/AdminBrokerForm"),
);

const VpsNodes = lazy(() => import("./pages/admin/infrastructure/VpsNodes"));
const VpsNodeDetail = lazy(
  () => import("./pages/admin/infrastructure/VpsNodeDetail"),
);

// Monitoring & replication
const LiveTradeFeed = lazy(
  () => import("./pages/admin/monitoring/LiveTradeFeed"),
);
const TaskQueueMonitor = lazy(
  () => import("./pages/admin/monitoring/TaskQueueMonitor"),
);
const ErrorMonitor = lazy(
  () => import("./pages/admin/monitoring/ErrorMonitor"),
);

// Risk, audit, settings
const RiskRules = lazy(() => import("./pages/admin/risk/RiskRules"));
const AuditLogs = lazy(() => import("./pages/admin/audit/AuditLogs"));

const GeneralSettings = lazy(
  () => import("./pages/admin/settings/GeneralSettings"),
);
const EmailTemplates = lazy(
  () => import("./pages/admin/settings/EmailTemplates"),
);
const ApiKeys = lazy(() => import("./pages/admin/settings/ApiKeys"));

// Analytics
const RevenueAnalytics = lazy(
  () => import("./pages/admin/analytics/RevenueAnalytics"),
);
const StrategyAnalytics = lazy(
  () => import("./pages/admin/analytics/StrategyAnalytics"),
);
const UserGrowthAnalytics = lazy(
  () => import("./pages/admin/analytics/UserGrowthAnalytics"),
);

// Support
const SupportTickets = lazy(
  () => import("./pages/admin/support/SupportTickets"),
);

// ------------------------
// PUBLIC ROUTES (ADMIN APP)
// ------------------------
export const publicRoutes: AppRoute[] = [
  // { path: "/", element: Home },
  // { path: "/about", element: About },

  // auth
  { path: "/sign-in", element: SignIn },
  { path: "/sign-up", element: SignUp },
  { path: "/forgot-password", element: ForgotPassword },
  { path: "/reset-password", element: ResetPassowrd },
];

// ------------------------
// ADMIN PROTECTED ROUTES
// ------------------------
export const adminProtectedRoutes: AppRoute[] = [
  // Dashboard
  { path: "/admin/dashboard", element: AdminDashboard },

  // Users
  { path: "/admin/users", element: AdminUsers },
  { path: "/admin/users/:id", element: AdminUserDetail },
  // { path: "/admin/roles", element: AdminRoles },

  // Strategies (existing page)
{ path: "/admin/strategies", element: AdminStrategies },
{ path: "/admin/strategies/:id", element: AdminStrategyDetails },
{ path: "/admin/strategies/:id/settings", element: AdminStrategySettings },


  // Trading accounts (existing page)
  { path: "/admin/trading-accounts", element: TradingAccounts },
  { path: "/admin/trading-accounts/details", element: TradingAccountsDetails },
  { path: "/admin/trading-accounts/settings", element: TradingAccountSettings
 },
  // TradingView indicators (existing page)
  { path: "/admin/tradingview-indicators", element: TradingViewIndicators },

  // Copy-trading control (existing pages)
  { path: "/admin/subscribers", element: Subscribers },
  { path: "/admin/master-control", element: CopySettings },
  { path: "/admin/strategy-linking", element: StrategyLinking },
  { path: "/admin/fanout-settings", element: FanoutSettings },
  { path: "/admin/live-trading", element: LiveTradingPage },
  { path: "/admin/live-trading-status", element: CopyTradingStatus },

  // Plans & billing (new admin pages)
  { path: "/admin/plans", element: AdminPlans },
  { path: "/admin/plans/new", element: AdminPlanForm },
  { path: "/admin/plans/:id", element: AdminPlanForm },

  { path: "/admin/subscriptions", element: AdminSubscriptions },
  { path: "/admin/payments", element: AdminPayments },

  // Brokers & trading infra
  { path: "/admin/brokers", element: AdminBrokers },
  { path: "/admin/brokers/new", element: AdminBrokerForm },
  { path: "/admin/brokers/:id", element: AdminBrokerForm },

  { path: "/admin/vps-nodes", element: VpsNodes },
  { path: "/admin/vps-nodes/:id", element: VpsNodeDetail },

  // Monitoring & system health
  { path: "/admin/live-trade-feed", element: LiveTradeFeed },
  { path: "/admin/tasks", element: TaskQueueMonitor },
  { path: "/admin/errors", element: ErrorMonitor },

  // Risk & audit
  { path: "/admin/risk-rules", element: RiskRules },
  { path: "/admin/audit-logs", element: AuditLogs },

  // Settings
  { path: "/admin/settings/general", element: GeneralSettings },
  { path: "/admin/settings/email-templates", element: EmailTemplates },
  { path: "/admin/settings/api-keys", element: ApiKeys },

  // Analytics
  { path: "/admin/analytics/revenue", element: RevenueAnalytics },
  { path: "/admin/analytics/strategies", element: StrategyAnalytics },
  { path: "/admin/analytics/users", element: UserGrowthAnalytics },

  // Support
  { path: "/admin/support/tickets", element: SupportTickets },

  // Old billing dashboard alias -> main admin dashboard
  { path: "/billing-dashboard", element: BillingDashboard },
];

// NOTE: No userProtectedRoutes here anymore – user panel is in a separate app.
