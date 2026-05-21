import React, { useMemo } from "react";
import {
  ArrowLeft,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  GitBranch,
  Mail,
  Monitor,
  RefreshCcw,
  ShieldCheck,
  ShieldX,
  Trash2,
  TrendingUp,
  User,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { message } from "antd";

import {
  useAdminGetUsersQuery,
  useAdminGetUserReferralTreeQuery,
  useAdminGetUserSubscriptionsQuery,
  useAdminUpdateUserAdminStatusMutation,
} from "../../../services/adminPanelApi";

type AdminUserRow = {
  id: number | string;
  name?: string | null;
  fullName?: string | null;
  email?: string | null;

  role?: string | null;
  roles?: string[];
  isAdmin?: boolean;

  status?: string | null;
  isActive?: boolean;
  isDisabled?: boolean;

  isEmailVerified?: boolean;
  emailVerified?: boolean;

  allowTrade?: boolean;
  allowCopyTrade?: boolean;

  createdAt?: string | null;
  updatedAt?: string | null;
  joinedAt?: string | null;
  lastLoginAt?: string | null;

  referralCode?: string | null;
  referredByUserId?: number | null;
  level1ReferralCount?: number;
  level2ReferralCount?: number;

  accounts?: any[];
  logs?: any[];

  [key: string]: any;
};

type StrategyRow = {
  id?: number | string;
  strategyCode?: string;
  name?: string;
  description?: string;
  category?: string;
  version?: number;
  defaultParams?: Record<string, any>;
  riskProfile?: string;
  capitalRequirement?: string;
  isActive?: boolean;
  isDeprecated?: boolean;
  isCopyable?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type PlanStrategyRow = {
  id?: number | string;
  planId?: number;
  strategyId?: number | string;
  createdAt?: string;
  strategy?: StrategyRow;
};

type PlanRow = {
  id?: number;
  name?: string | null;
  description?: string | null;
  isActive?: boolean;
  metadata?: {
    tier?: string;
    market?: string;
    [key: string]: any;
  } | null;
  planStrategies?: PlanStrategyRow[];
  pricing?: any;
  market?: any;
  planType?: any;
  [key: string]: any;
};

type SubscriptionRow = {
  id: number;
  userId?: number;
  planId?: number;

  status?: string;
  statusV2?: string | null;

  autoRenew?: boolean;
  webhookToken?: string | null;
  executionEnabled?: boolean;
  isWebhookEnabled?: boolean;
  liquidateOnlyUntil?: string | null;

  startDate?: string;
  endDate?: string | null;
  cancelAt?: string | null;
  canceledAt?: string | null;

  metadata?: any;
  createdAt?: string;
  updatedAt?: string;

  user?: AdminUserRow;
  plan?: PlanRow;

  [key: string]: any;
};

type ReferralNode = {
  id?: number | string;
  name?: string | null;
  email?: string | null;
  referralCode?: string | null;
  level?: number;
  children?: ReferralNode[];
  referrals?: ReferralNode[];
  [key: string]: any;
};

const cardBase =
  "rounded-2xl border border-slate-800 bg-slate-900/50 shadow-xl shadow-black/20";

const sectionBase = `${cardBase} p-5`;

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-emerald-400/60 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-50";

const dangerBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50";

const disabledBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-2 text-sm font-semibold text-slate-500 cursor-not-allowed";

const activeChip =
  "inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-emerald-300";

const inactiveChip =
  "inline-flex items-center rounded-full border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-red-300";

const warningChip =
  "inline-flex items-center rounded-full border border-yellow-400/30 bg-yellow-500/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-yellow-300";

const neutralChip =
  "inline-flex items-center rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-300";

const blueChip =
  "inline-flex items-center rounded-full border border-blue-400/30 bg-blue-500/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-blue-300";

const statusColors: Record<string, string> = {
  active: activeChip,
  inactive: inactiveChip,
  disabled: inactiveChip,
  pending: warningChip,
  canceled: inactiveChip,
  cancelled: inactiveChip,
  expired: neutralChip,
  paused: warningChip,
  trialing: blueChip,
  trial: blueChip,
};

function extractRows<T>(response: any): T[] {
  const data = response?.data ?? response;

  if (Array.isArray(data)) {
    if (Array.isArray(data[0])) return data[0] as T[];
    return data as T[];
  }

  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.result)) return data.result;
  if (Array.isArray(data?.data)) return data.data;

  return [];
}

function getPayload<T>(response: any): T | null {
  const data = response?.data ?? response ?? null;
  return data as T | null;
}

function getUserName(user?: AdminUserRow | null): string {
  if (!user) return "-";

  return (
    user.name ||
    user.fullName ||
    user.email?.split("@")[0] ||
    `User #${user.id}`
  );
}

function isUserAdmin(user?: AdminUserRow | null): boolean {
  if (!user) return false;

  if (typeof user.isAdmin === "boolean") return user.isAdmin;

  if (Array.isArray(user.roles)) {
    return user.roles.some((role) => String(role).toLowerCase() === "admin");
  }

  return String(user.role || "").toLowerCase() === "admin";
}

function isEmailVerified(user?: AdminUserRow | null): boolean {
  if (!user) return false;

  if (typeof user.isEmailVerified === "boolean") return user.isEmailVerified;
  if (typeof user.emailVerified === "boolean") return user.emailVerified;

  return false;
}

function getUserRole(user?: AdminUserRow | null): string {
  if (!user) return "-";

  if (isUserAdmin(user)) return "admin";

  if (Array.isArray(user.roles) && user.roles.length > 0) {
    return user.roles.join(", ");
  }

  return user.role || "user";
}

function getUserStatus(user?: AdminUserRow | null): string {
  if (!user) return "inactive";

  if (user.status) return String(user.status).toLowerCase();

  if (user.isDisabled) return "disabled";

  if (typeof user.isActive === "boolean") {
    return user.isActive ? "active" : "inactive";
  }

  return "active";
}

function getSubscriptionStatus(subscription?: SubscriptionRow | null): string {
  if (!subscription) return "-";

  return String(
    subscription.statusV2 || subscription.status || "-"
  ).toLowerCase();
}

function formatDate(date?: string | null): string {
  if (!date) return "-";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatShortDate(date?: string | null): string {
  if (!date) return "-";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function maskToken(token?: string | null): string {
  if (!token) return "-";

  if (token.length <= 18) return token;

  return `${token.slice(0, 12)}...${token.slice(-10)}`;
}

function getPlanName(subscription?: SubscriptionRow | null): string {
  if (!subscription) return "-";

  return (
    subscription.plan?.name ||
    subscription.planName ||
    (subscription.planId ? `Plan #${subscription.planId}` : "-")
  );
}

function getPlanMarket(subscription?: SubscriptionRow | null): string {
  if (!subscription) return "-";

  return (
    subscription.plan?.metadata?.market ||
    subscription.plan?.market?.code ||
    subscription.marketCode ||
    "-"
  );
}

function getPlanTier(subscription?: SubscriptionRow | null): string {
  if (!subscription) return "-";

  return (
    subscription.plan?.metadata?.tier ||
    subscription.tier ||
    "-"
  );
}

function getPlanStrategies(subscription?: SubscriptionRow | null): PlanStrategyRow[] {
  if (!subscription?.plan?.planStrategies) return [];

  return Array.isArray(subscription.plan.planStrategies)
    ? subscription.plan.planStrategies
    : [];
}

function getReferralChildren(node?: ReferralNode | null): ReferralNode[] {
  if (!node) return [];

  if (Array.isArray(node.children)) return node.children;
  if (Array.isArray(node.referrals)) return node.referrals;

  return [];
}

function countLevel2(children: ReferralNode[]) {
  return children.reduce((sum, child) => {
    return sum + getReferralChildren(child).length;
  }, 0);
}

async function copyText(text?: string | null, success = "Copied") {
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    message.success(success);
  } catch {
    message.error("Unable to copy");
  }
}

function StatusChip({ status }: { status: string }) {
  return (
    <span className={statusColors[status] || neutralChip}>
      {status}
    </span>
  );
}

function BooleanBadge({
  value,
  trueText,
  falseText,
}: {
  value?: boolean | null;
  trueText: string;
  falseText: string;
}) {
  return (
    <span className={value ? activeChip : inactiveChip}>
      {value ? trueText : falseText}
    </span>
  );
}

function InfoCard({
  icon,
  label,
  value,
  helper,
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  helper?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {icon}
        {label}
      </div>

      <div className="mt-2 text-lg font-bold text-slate-100">{value}</div>

      {helper ? <div className="mt-1 text-xs text-slate-500">{helper}</div> : null}
    </div>
  );
}

function KeyValue({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-800/70 py-2 last:border-b-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-right text-sm font-semibold text-slate-200">
        {value}
      </span>
    </div>
  );
}

function ReferralTreePreview({ node }: { node?: ReferralNode | null }) {
  const children = getReferralChildren(node);

  if (!node || children.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 p-5 text-center text-sm text-slate-500">
        No referral child users found for this user.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {children.slice(0, 20).map((child) => {
        const grandChildren = getReferralChildren(child);

        return (
          <div
            key={String(child.id || child.email)}
            className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-100">
                  {child.name || child.email || `User #${child.id}`}
                </p>

                <p className="mt-0.5 text-xs text-slate-500">
                  {child.email || "-"}
                </p>
              </div>

              <span className={neutralChip}>L{child.level ?? 1}</span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {child.referralCode ? (
                <span className={neutralChip}>
                  Code: {child.referralCode}
                </span>
              ) : null}

              <span className={neutralChip}>
                Child referrals: {grandChildren.length}
              </span>
            </div>
          </div>
        );
      })}

      {children.length > 20 ? (
        <p className="text-xs text-slate-500">
          Showing first 20 referral users only.
        </p>
      ) : null}
    </div>
  );
}

function StrategyCard({ item }: { item: PlanStrategyRow }) {
  const strategy = item.strategy;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="font-bold text-slate-100">
            {strategy?.name || `Strategy #${item.strategyId || "-"}`}
          </h4>

          <p className="mt-1 text-xs text-slate-500">
            {strategy?.strategyCode || "-"}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          {strategy?.riskProfile ? (
            <span
              className={
                strategy.riskProfile === "HIGH"
                  ? inactiveChip
                  : strategy.riskProfile === "MEDIUM"
                  ? warningChip
                  : activeChip
              }
            >
              {strategy.riskProfile}
            </span>
          ) : null}

          {strategy?.isActive !== undefined ? (
            <span className={strategy.isActive ? activeChip : inactiveChip}>
              {strategy.isActive ? "ACTIVE" : "INACTIVE"}
            </span>
          ) : null}
        </div>
      </div>

      {strategy?.description ? (
        <p className="mt-3 text-sm leading-6 text-slate-400">
          {strategy.description}
        </p>
      ) : null}

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <KeyValue label="Category" value={strategy?.category || "-"} />
        <KeyValue label="Version" value={strategy?.version ?? "-"} />
        <KeyValue
          label="Capital"
          value={
            strategy?.capitalRequirement
              ? `₹${Number(strategy.capitalRequirement).toLocaleString("en-IN")}`
              : "-"
          }
        />
        <KeyValue
          label="Copyable"
          value={strategy?.isCopyable ? "Yes" : "No"}
        />
      </div>

      {strategy?.defaultParams ? (
        <div className="mt-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            Default Params
          </div>

          <pre className="max-h-40 overflow-auto rounded-xl border border-slate-800 bg-black/30 p-3 text-xs leading-5 text-slate-300">
            {JSON.stringify(strategy.defaultParams, null, 2)}
          </pre>
        </div>
      ) : null}
    </div>
  );
}

function SubscriptionCard({
  subscription,
  current,
}: {
  subscription: SubscriptionRow;
  current?: boolean;
}) {
  const status = getSubscriptionStatus(subscription);
  const strategies = getPlanStrategies(subscription);

  return (
    <div
      className={`rounded-2xl border p-5 ${
        current
          ? "border-emerald-400/30 bg-emerald-500/[0.04]"
          : "border-slate-800 bg-slate-950/30"
      }`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-lg font-bold text-slate-100">
              {getPlanName(subscription)}
            </h4>

            {current ? <span className={activeChip}>Current</span> : null}

            <StatusChip status={status} />
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Subscription #{subscription.id} · Plan #{subscription.planId ?? "-"}
          </p>

          {subscription.plan?.description ? (
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
              {subscription.plan.description}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <BooleanBadge
            value={subscription.executionEnabled}
            trueText="Execution ON"
            falseText="Execution OFF"
          />

          <BooleanBadge
            value={subscription.isWebhookEnabled}
            trueText="Webhook ON"
            falseText="Webhook OFF"
          />

          <BooleanBadge
            value={subscription.autoRenew}
            trueText="Auto Renew"
            falseText="No Auto Renew"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <InfoCard
          icon={<Calendar size={14} />}
          label="Start Date"
          value={formatShortDate(subscription.startDate)}
          helper={formatDate(subscription.startDate)}
        />

        <InfoCard
          icon={<Clock size={14} />}
          label="End Date"
          value={formatShortDate(subscription.endDate)}
          helper={formatDate(subscription.endDate)}
        />

        <InfoCard
          icon={<TrendingUp size={14} />}
          label="Market"
          value={getPlanMarket(subscription)}
          helper={`Tier: ${getPlanTier(subscription)}`}
        />

        <InfoCard
          icon={<Zap size={14} />}
          label="Strategies"
          value={strategies.length}
          helper="Attached to this plan"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
          <div className="mb-3 text-sm font-bold text-slate-100">
            Subscription Details
          </div>

          <KeyValue label="Status" value={status} />
          <KeyValue label="Status V2" value={subscription.statusV2 || "-"} />
          <KeyValue label="Cancel At" value={formatDate(subscription.cancelAt)} />
          <KeyValue
            label="Canceled At"
            value={formatDate(subscription.canceledAt)}
          />
          <KeyValue
            label="Liquidate Only Until"
            value={formatDate(subscription.liquidateOnlyUntil)}
          />
          <KeyValue label="Created" value={formatDate(subscription.createdAt)} />
          <KeyValue label="Updated" value={formatDate(subscription.updatedAt)} />
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
          <div className="mb-3 text-sm font-bold text-slate-100">
            Webhook Token
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-black/30 px-3 py-2">
            <span className="max-w-[380px] truncate text-xs text-slate-400">
              {maskToken(subscription.webhookToken)}
            </span>

            {subscription.webhookToken ? (
              <button
                type="button"
                onClick={() =>
                  copyText(subscription.webhookToken, "Webhook token copied")
                }
                className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs font-semibold text-slate-300 hover:text-emerald-300"
              >
                Copy
              </button>
            ) : null}
          </div>

          <div className="mt-3 text-xs leading-5 text-slate-500">
            Token is masked in UI. Copy only when you really need to debug webhook
            configuration.
          </div>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-3 text-sm font-bold text-slate-100">
          Plan Strategies
        </div>

        {strategies.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-5 text-center text-sm text-slate-500">
            No strategies attached to this plan.
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {strategies.map((item) => (
              <StrategyCard
                key={String(item.id || item.strategyId)}
                item={item}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const AdminUserDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const userId = Number(id);
  const hasValidUserId = Number.isFinite(userId) && userId > 0;

  const {
    data: usersResponse,
    isLoading: isUsersLoading,
    isFetching: isUsersFetching,
    refetch: refetchUsers,
  } = useAdminGetUsersQuery(
    {
      page: 1,
      limit: 1000,
    },
    {
      skip: !hasValidUserId,
    }
  );

  const {
    data: referralResponse,
    isLoading: isReferralLoading,
    isFetching: isReferralFetching,
  } = useAdminGetUserReferralTreeQuery(userId, {
    skip: !hasValidUserId,
  });

  const {
    data: subscriptionsResponse,
    isLoading: isSubscriptionsLoading,
    isFetching: isSubscriptionsFetching,
  } = useAdminGetUserSubscriptionsQuery(userId, {
    skip: !hasValidUserId,
  });

  const [updateAdminStatus, { isLoading: isUpdatingAdmin }] =
    useAdminUpdateUserAdminStatusMutation();

  const users = useMemo(
    () => extractRows<AdminUserRow>(usersResponse),
    [usersResponse]
  );

  const subscriptions = useMemo(
    () => extractRows<SubscriptionRow>(subscriptionsResponse),
    [subscriptionsResponse]
  );

  const referralTree = useMemo(
    () => getPayload<ReferralNode>(referralResponse),
    [referralResponse]
  );

  const userFromList = useMemo(() => {
    return users.find((u) => String(u.id) === String(id)) || null;
  }, [users, id]);

  const userFromSubscription = useMemo(() => {
    return subscriptions.find((sub) => sub.user)?.user || null;
  }, [subscriptions]);

  const userFromReferral = useMemo(() => {
    if (referralTree && String(referralTree.id) === String(id)) {
      return referralTree as AdminUserRow;
    }

    return null;
  }, [referralTree, id]);

  const user = userFromList || userFromSubscription || userFromReferral;

  const activeSubscriptions = useMemo(() => {
    return subscriptions.filter((sub) =>
      ["active", "trialing", "trial"].includes(getSubscriptionStatus(sub))
    );
  }, [subscriptions]);

  const expiredSubscriptions = useMemo(() => {
    return subscriptions.filter(
      (sub) => getSubscriptionStatus(sub) === "expired"
    );
  }, [subscriptions]);

  const currentSubscription = useMemo(() => {
    return activeSubscriptions[0] || subscriptions[0] || null;
  }, [activeSubscriptions, subscriptions]);

  const referralChildren = getReferralChildren(referralTree);
  const level1Count =
    user?.level1ReferralCount ?? referralChildren.length ?? 0;
  const level2Count =
    user?.level2ReferralCount ?? countLevel2(referralChildren) ?? 0;

  const displayName = getUserName(user);
  const status = getUserStatus(user);
  const role = getUserRole(user);
  const admin = isUserAdmin(user);
  const verified = isEmailVerified(user);
  const joinedDate = user?.joinedAt || user?.createdAt;

  const accounts = Array.isArray(user?.accounts) ? user.accounts : [];
  const logs = Array.isArray(user?.logs) ? user.logs : [];

  const isLoading =
    isUsersLoading ||
    isUsersFetching ||
    isReferralLoading ||
    isReferralFetching ||
    isSubscriptionsLoading ||
    isSubscriptionsFetching;

  const handleToggleAdmin = async () => {
    if (!hasValidUserId || !user) {
      message.error("Invalid user");
      return;
    }

    const nextAdminStatus = !admin;

    const confirmed = window.confirm(
      nextAdminStatus
        ? `Promote ${displayName} as admin?`
        : `Remove admin access for ${displayName}?`
    );

    if (!confirmed) return;

    try {
      await updateAdminStatus({
        userId,
        body: {
          isAdmin: nextAdminStatus,
        },
      }).unwrap();

      message.success(
        nextAdminStatus
          ? "User promoted as admin"
          : "Admin access removed"
      );

      refetchUsers();
    } catch (error: any) {
      message.error(
        error?.data?.message ||
          error?.message ||
          "Failed to update admin status"
      );
    }
  };

  if (!hasValidUserId) {
    return (
      <div className="space-y-4 text-slate-100">
        <div className={sectionBase}>
          <h1 className="text-xl font-bold text-red-300">Invalid user id</h1>
          <p className="mt-2 text-sm text-slate-400">
            The user id from route is not valid.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/admin/users")}
          className={btnBase}
        >
          <ArrowLeft size={16} />
          Back to Users
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6 text-slate-100">
        <div className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50"
            />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-4 text-slate-100">
        <div className={sectionBase}>
          <h1 className="text-xl font-bold text-slate-100">User not found</h1>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Could not find user #{id}. This screen loads the user from the admin
            users list and enriches it with subscription/referral APIs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/admin/users")}
          className={btnBase}
        >
          <ArrowLeft size={16} />
          Back to Users
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-slate-100">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <button
            type="button"
            onClick={() => navigate("/admin/users")}
            className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-slate-200"
          >
            <ArrowLeft size={16} />
            Back to Users
          </button>

          <h1 className="text-2xl font-bold tracking-tight">User Details</h1>

          <p className="mt-1 text-sm text-slate-400">
            Complete user profile, permissions, referrals and subscription history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleToggleAdmin}
            disabled={isUpdatingAdmin}
            className={btnBase}
          >
            <ShieldCheck size={16} />
            {admin ? "Remove Admin" : "Make Admin"}
          </button>

          <button
            type="button"
            disabled
            title="Disable user API is not available yet"
            className={disabledBtn}
          >
            <Ban size={16} />
            Disable
          </button>

          <button
            type="button"
            disabled
            title="Reset password API is not available yet"
            className={disabledBtn}
          >
            <RefreshCcw size={16} />
            Reset Password
          </button>

          <button
            type="button"
            disabled
            title="Delete user API is not available yet"
            className={dangerBtn}
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>

      <section className={`${cardBase} overflow-hidden`}>
        <div className="border-b border-slate-800 bg-slate-950/50 p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-500/10 text-2xl font-black uppercase text-emerald-300">
                {displayName.charAt(0)}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-black text-slate-100">
                    {displayName}
                  </h2>

                  <span className={statusColors[status] || neutralChip}>
                    {status}
                  </span>

                  <span className={admin ? blueChip : neutralChip}>
                    {role}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-400">
                  <span className="inline-flex items-center gap-2">
                    <Mail size={14} />
                    {user.email || "-"}
                  </span>

                  <span className="inline-flex items-center gap-2">
                    <Calendar size={14} />
                    Joined {formatDate(joinedDate)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <BooleanBadge
                value={verified}
                trueText="Email Verified"
                falseText="Email Not Verified"
              />

              <BooleanBadge
                value={user.allowTrade}
                trueText="Trade Allowed"
                falseText="Trade Blocked"
              />

              <BooleanBadge
                value={user.allowCopyTrade}
                trueText="Copy Trade Allowed"
                falseText="Copy Trade Blocked"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-6 md:grid-cols-4">
          <InfoCard
            icon={<User size={14} />}
            label="User ID"
            value={user.id}
            helper="Internal user id"
          />

          <InfoCard
            icon={<Users size={14} />}
            label="Level 1 Referrals"
            value={level1Count}
            helper="Direct referrals"
          />

          <InfoCard
            icon={<GitBranch size={14} />}
            label="Level 2 Referrals"
            value={level2Count}
            helper="Second-level referrals"
          />

          <InfoCard
            icon={<CreditCard size={14} />}
            label="Active Plans"
            value={activeSubscriptions.length}
            helper={`Expired: ${expiredSubscriptions.length}`}
          />
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className={sectionBase}>
          <h3 className="text-lg font-bold text-slate-100">User Information</h3>

          <div className="mt-4">
            <KeyValue label="Name" value={displayName} />
            <KeyValue label="Email" value={user.email || "-"} />
            <KeyValue label="Role" value={role} />
            <KeyValue label="Active" value={user.isActive ? "Yes" : "No"} />
            <KeyValue label="Admin" value={admin ? "Yes" : "No"} />
            <KeyValue
              label="Email Verified"
              value={verified ? "Yes" : "No"}
            />
            <KeyValue
              label="Allow Trade"
              value={user.allowTrade ? "Yes" : "No"}
            />
            <KeyValue
              label="Allow Copy Trade"
              value={user.allowCopyTrade ? "Yes" : "No"}
            />
            <KeyValue label="Created" value={formatDate(user.createdAt)} />
            <KeyValue label="Updated" value={formatDate(user.updatedAt)} />
            <KeyValue
              label="Last Login"
              value={formatDate(user.lastLoginAt)}
            />
          </div>
        </div>

        <div className={sectionBase}>
          <h3 className="text-lg font-bold text-slate-100">Referral Summary</h3>

          <div className="mt-4">
            <KeyValue
              label="Referral Code"
              value={
                <span className="inline-flex items-center gap-2">
                  {user.referralCode || "-"}

                  {user.referralCode ? (
                    <button
                      type="button"
                      onClick={() =>
                        copyText(user.referralCode, "Referral code copied")
                      }
                      className="text-emerald-300 hover:text-emerald-200"
                    >
                      <Copy size={14} />
                    </button>
                  ) : null}
                </span>
              }
            />

            <KeyValue
              label="Referred By User ID"
              value={user.referredByUserId ?? "-"}
            />

            <KeyValue label="Level 1 Count" value={level1Count} />
            <KeyValue label="Level 2 Count" value={level2Count} />
          </div>
        </div>
      </section>

      <section className={sectionBase}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-100">
              Subscription History
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Shows active and expired plans, webhook/execution settings and
              attached strategies.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className={activeChip}>Active: {activeSubscriptions.length}</span>
            <span className={neutralChip}>Total: {subscriptions.length}</span>
            <span className={neutralChip}>Expired: {expiredSubscriptions.length}</span>
          </div>
        </div>

        <div className="mt-5 space-y-5">
          {subscriptions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-500">
              No subscription found for this user.
            </div>
          ) : (
            subscriptions.map((subscription) => (
              <SubscriptionCard
                key={subscription.id}
                subscription={subscription}
                current={currentSubscription?.id === subscription.id}
              />
            ))
          )}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className={sectionBase}>
          <h3 className="text-lg font-bold text-slate-100">Trading Accounts</h3>

          <div className="mt-4">
            {accounts.length > 0 ? (
              <div className="grid gap-4">
                {accounts.map((acc: any) => (
                  <div
                    key={String(acc.id || acc.accountId)}
                    className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="font-bold text-slate-100">
                          {acc.broker || acc.brokerName || acc.type || "-"}
                        </h4>

                        <p className="mt-1 text-xs text-slate-500">
                          {acc.accountId || acc.accountLabel || acc.id || "-"}
                        </p>
                      </div>

                      <Wallet size={20} className="text-emerald-300" />
                    </div>

                    <div className="mt-3">
                      <KeyValue
                        label="Status"
                        value={
                          acc.status || (acc.isEnabled ? "enabled" : "disabled")
                        }
                      />

                      <KeyValue
                        label="Created"
                        value={formatDate(acc.createdAt)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-500">
                No trading account data returned in current user payload.
              </div>
            )}
          </div>
        </div>

        <div className={sectionBase}>
          <h3 className="text-lg font-bold text-slate-100">Referral Tree</h3>

          <div className="mt-4">
            <ReferralTreePreview node={referralTree} />
          </div>
        </div>
      </section>

      <section className={sectionBase}>
        <h3 className="text-lg font-bold text-slate-100">
          Recent Login Activity
        </h3>

        <div className="mt-4">
          {logs.length > 0 ? (
            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/40">
              {logs.map((log: any, idx: number) => (
                <div
                  key={idx}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-100">
                      {formatDate(log.time || log.createdAt)}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {log.device || log.userAgent || "-"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Monitor size={14} />
                    {log.ip || log.ipAddress || "-"}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-500">
              Login activity API is not available in current response.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default AdminUserDetail;