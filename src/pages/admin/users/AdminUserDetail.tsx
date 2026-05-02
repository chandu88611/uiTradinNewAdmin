import React, { useMemo } from "react";
import {
  Mail,
  Calendar,
  Ban,
  Trash2,
  RefreshCcw,
  Wallet,
  CreditCard,
  Monitor,
  ShieldCheck,
  Users,
  GitBranch,
  Copy,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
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
  status?: string | null;
  isAdmin?: boolean;
  isDisabled?: boolean;
  emailVerified?: boolean;
  createdAt?: string | null;
  joinedAt?: string | null;

  referralCode?: string | null;
  referredByUserId?: number | null;
  level1ReferralCount?: number;
  level2ReferralCount?: number;

  accounts?: any[];
  logs?: any[];

  [key: string]: any;
};

type SubscriptionRow = {
  id: number;
  userId?: number;
  planId?: number;
  status?: string;
  statusV2?: string | null;
  executionEnabled?: boolean;
  isWebhookEnabled?: boolean;
  startDate?: string;
  endDate?: string | null;
  cancelAt?: string | null;
  canceledAt?: string | null;
  liquidateOnlyUntil?: string | null;
  user?: AdminUserRow;
  plan?: {
    id?: number;
    name?: string | null;
    planCode?: string | null;
    planTypeCode?: string | null;
    marketCode?: string | null;
    interval?: string | null;
  };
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

const statusColors: Record<string, string> = {
  active: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
  disabled: "bg-rose-500/20 text-rose-300 border-rose-400/40",
  pending: "bg-yellow-500/20 text-yellow-300 border-yellow-400/40",
  canceled: "bg-rose-500/20 text-rose-300 border-rose-400/40",
  expired: "bg-slate-500/20 text-slate-300 border-slate-400/40",
  paused: "bg-yellow-500/20 text-yellow-300 border-yellow-400/40",
  trialing: "bg-blue-500/20 text-blue-300 border-blue-400/40",
};

const extractRows = <T,>(response: any): T[] => {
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
};

const getPayload = <T,>(response: any): T | null => {
  return (response?.data ?? response ?? null) as T | null;
};

const getUserName = (user?: AdminUserRow | null): string => {
  if (!user) return "-";
  return (
    user.name ||
    user.fullName ||
    user.email?.split("@")[0] ||
    `User #${user.id}`
  );
};

const isUserAdmin = (user?: AdminUserRow | null): boolean => {
  if (!user) return false;

  if (typeof user.isAdmin === "boolean") return user.isAdmin;

  if (Array.isArray(user.roles)) {
    return user.roles.some((role) => String(role).toLowerCase() === "admin");
  }

  return String(user.role || "").toLowerCase() === "admin";
};

const getUserRole = (user?: AdminUserRow | null): string => {
  if (!user) return "-";
  if (isUserAdmin(user)) return "admin";
  if (Array.isArray(user.roles) && user.roles.length > 0) {
    return user.roles.join(", ");
  }
  return user.role || "user";
};

const getUserStatus = (user?: AdminUserRow | null): string => {
  if (!user) return "active";
  if (user.status) return String(user.status).toLowerCase();
  if (user.isDisabled) return "disabled";
  if (user.emailVerified === false) return "pending";
  return "active";
};

const formatDate = (date?: string | null): string => {
  if (!date) return "-";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleDateString();
};

const getSubscriptionStatus = (subscription?: SubscriptionRow): string => {
  if (!subscription) return "-";
  return String(subscription.statusV2 || subscription.status || "-").toLowerCase();
};

const getPlanName = (subscription?: SubscriptionRow): string => {
  if (!subscription) return "-";

  return (
    subscription.plan?.name ||
    subscription.planName ||
    subscription.plan?.planCode ||
    subscription.plan?.planTypeCode ||
    (subscription.planId ? `Plan #${subscription.planId}` : "-")
  );
};

const getReferralChildren = (node?: ReferralNode | null): ReferralNode[] => {
  if (!node) return [];
  if (Array.isArray(node.children)) return node.children;
  if (Array.isArray(node.referrals)) return node.referrals;
  return [];
};

const ReferralTreePreview: React.FC<{ node?: ReferralNode | null }> = ({ node }) => {
  const children = getReferralChildren(node).slice(0, 20);

  if (!node || children.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No referral child users found for this user.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {children.map((child) => (
        <div
          key={String(child.id || child.email)}
          className="border border-slate-800 rounded-xl bg-slate-950/40 p-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-slate-100 font-medium">
                {child.name || child.email || `User #${child.id}`}
              </p>
              <p className="text-xs text-slate-500">{child.email || "-"}</p>
            </div>

            <span className="text-[11px] px-2 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
              L{child.level ?? 1}
            </span>
          </div>

          {child.referralCode && (
            <p className="text-xs text-slate-500 mt-2">
              Referral Code: {child.referralCode}
            </p>
          )}
        </div>
      ))}

      {getReferralChildren(node).length > 20 && (
        <p className="text-xs text-slate-500">
          Showing first 20 referral users only.
        </p>
      )}
    </div>
  );
};

const AdminUserDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const userId = Number(id);
  const hasValidUserId = Number.isFinite(userId) && userId > 0;

  /*
    Provided curl guide has:
    - GET /user?page=1&limit=20&search=
    - GET /user/:id/referral
    - GET /admin/subscription/user/:id

    It does not show a direct GET /user/:id endpoint.
    So for now we load users list and find by id.
  */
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

  const currentSubscription = useMemo(() => {
    return (
      subscriptions.find((sub) =>
        ["active", "trialing"].includes(getSubscriptionStatus(sub))
      ) || subscriptions[0]
    );
  }, [subscriptions]);

  const displayName = getUserName(user);
  const status = getUserStatus(user);
  const role = getUserRole(user);
  const admin = isUserAdmin(user);
  const joinedDate = user?.joinedAt || user?.createdAt;

  const accounts = Array.isArray(user?.accounts) ? user.accounts : [];
  const logs = Array.isArray(user?.logs) ? user.logs : [];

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

  const handleCopyReferral = async () => {
    if (!user?.referralCode) return;

    try {
      await navigator.clipboard.writeText(user.referralCode);
      message.success("Referral code copied");
    } catch {
      message.error("Unable to copy referral code");
    }
  };

  const isLoading =
    isUsersLoading ||
    isUsersFetching ||
    isReferralLoading ||
    isReferralFetching ||
    isSubscriptionsLoading ||
    isSubscriptionsFetching;

  if (!hasValidUserId) {
    return (
      <div className="space-y-4">
        <p className="text-rose-300">Invalid user id.</p>

        <button
          onClick={() => navigate("/admin/users")}
          className="text-sm px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 hover:border-emerald-400 hover:text-emerald-300 transition"
        >
          Back to Users
        </button>
      </div>
    );
  }

  if (isLoading) {
    return <p className="text-slate-400">Loading user details...</p>;
  }

  if (!user) {
    return (
      <div className="space-y-4">
        <div className="border border-slate-800 bg-slate-900/60 rounded-2xl p-6">
          <h1 className="text-xl font-semibold text-slate-100">
            User not found
          </h1>
          <p className="text-sm text-slate-400 mt-2">
            Could not find user #{id}. The current API guide does not provide a
            direct user-by-id endpoint, so this page searches the admin users list
            and subscription/referral payloads.
          </p>
        </div>

        <button
          onClick={() => navigate("/admin/users")}
          className="text-sm px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 hover:border-emerald-400 hover:text-emerald-300 transition"
        >
          Back to Users
        </button>
      </div>
    );
  }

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
            <div className="h-14 w-14 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-300 font-bold text-xl uppercase">
              {displayName.charAt(0)}
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                {displayName}
              </h2>

              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Mail size={14} /> {user.email || "-"}
              </div>

              <div className="flex items-center gap-2 text-slate-400 text-sm mt-1">
                <Calendar size={14} /> Joined {formatDate(joinedDate)}
              </div>
            </div>
          </div>

          {/* RIGHT SIDE */}
          <div className="flex flex-col gap-2 text-sm">
            <span
              className={`px-3 py-1 text-xs rounded-full border uppercase tracking-wide w-fit ${
                statusColors[status] || statusColors.active
              }`}
            >
              {status}
            </span>

            <span className="px-3 py-1 text-xs rounded-full bg-slate-800 border border-slate-700 w-fit capitalize">
              Role: {role}
            </span>
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={handleToggleAdmin}
            disabled={isUpdatingAdmin}
            className="px-4 py-2 bg-slate-800 rounded-xl border border-slate-700 text-sm hover:border-emerald-400 hover:text-emerald-300 transition flex items-center gap-2 disabled:opacity-60"
          >
            <ShieldCheck size={14} />
            {admin ? "Remove Admin" : "Make Admin"}
          </button>

          <button
            disabled
            title="Disable user API is not available in the provided curl guide"
            className="px-4 py-2 bg-slate-800 rounded-xl border border-slate-700 text-sm text-slate-500 cursor-not-allowed flex items-center gap-2"
          >
            <Ban size={14} /> Disable User
          </button>

          <button
            disabled
            title="Delete user API is not available in the provided curl guide"
            className="px-4 py-2 bg-slate-800 rounded-xl border border-slate-700 text-sm text-slate-500 cursor-not-allowed flex items-center gap-2"
          >
            <Trash2 size={14} /> Delete User
          </button>

          <button
            disabled
            title="Reset password API is not available in the provided curl guide"
            className="px-4 py-2 bg-slate-800 rounded-xl border border-slate-700 text-sm text-slate-500 cursor-not-allowed flex items-center gap-2"
          >
            <RefreshCcw size={14} /> Reset Password
          </button>
        </div>
      </div>

      {/* REFERRAL SUMMARY */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-100">
          Referral Summary
        </h3>

        <div className="grid md:grid-cols-4 gap-4">
          <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-4">
            <div className="flex items-center gap-2 text-slate-400 text-xs">
              <Copy size={14} /> Referral Code
            </div>

            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-slate-100 font-semibold">
                {user.referralCode || "-"}
              </p>

              {user.referralCode && (
                <button
                  onClick={handleCopyReferral}
                  className="text-xs text-emerald-300 hover:text-emerald-200"
                >
                  Copy
                </button>
              )}
            </div>
          </div>

          <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-4">
            <div className="flex items-center gap-2 text-slate-400 text-xs">
              <Users size={14} /> Level 1 Users
            </div>
            <p className="text-slate-100 font-semibold text-xl mt-2">
              {user.level1ReferralCount ?? getReferralChildren(referralTree).length ?? 0}
            </p>
          </div>

          <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-4">
            <div className="flex items-center gap-2 text-slate-400 text-xs">
              <GitBranch size={14} /> Level 2 Users
            </div>
            <p className="text-slate-100 font-semibold text-xl mt-2">
              {user.level2ReferralCount ?? 0}
            </p>
          </div>

          <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-4">
            <div className="text-slate-400 text-xs">Referred By User ID</div>
            <p className="text-slate-100 font-semibold text-xl mt-2">
              {user.referredByUserId ?? "-"}
            </p>
          </div>
        </div>
      </section>

      {/* SUBSCRIPTIONS */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-100">Subscription</h3>

        {currentSubscription ? (
          <div className="border border-slate-800 rounded-xl p-5 bg-slate-900/60">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-300 text-sm">Current Plan</p>
                <h4 className="text-slate-100 text-lg">
                  {getPlanName(currentSubscription)}
                </h4>

                <p className="text-xs text-slate-500 mt-1">
                  Valid: {formatDate(currentSubscription.startDate)} to{" "}
                  {formatDate(currentSubscription.endDate)}
                </p>
              </div>

              <CreditCard size={32} className="text-emerald-300" />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span
                className={`px-3 py-1 text-xs rounded-full border uppercase tracking-wide ${
                  statusColors[getSubscriptionStatus(currentSubscription)] ||
                  statusColors.active
                }`}
              >
                {getSubscriptionStatus(currentSubscription)}
              </span>

              <span className="px-3 py-1 text-xs rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                Execution:{" "}
                {currentSubscription.executionEnabled ? "Enabled" : "Disabled"}
              </span>

              <span className="px-3 py-1 text-xs rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                Webhook:{" "}
                {currentSubscription.isWebhookEnabled ? "Enabled" : "Disabled"}
              </span>
            </div>
          </div>
        ) : (
          <div className="border border-slate-800 rounded-xl p-5 bg-slate-900/60">
            <p className="text-sm text-slate-500">
              No subscription found for this user.
            </p>
          </div>
        )}

        {subscriptions.length > 1 && (
          <div className="border border-slate-800 rounded-xl bg-slate-900/60 divide-y divide-slate-800">
            {subscriptions.map((sub) => (
              <div key={sub.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-100">{getPlanName(sub)}</p>
                  <p className="text-xs text-slate-500">
                    {formatDate(sub.startDate)} - {formatDate(sub.endDate)}
                  </p>
                </div>

                <span
                  className={`px-3 py-1 text-xs rounded-full border uppercase tracking-wide ${
                    statusColors[getSubscriptionStatus(sub)] || statusColors.active
                  }`}
                >
                  {getSubscriptionStatus(sub)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* TRADING ACCOUNTS */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-100">
          Trading Accounts
        </h3>

        {accounts.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {accounts.map((acc: any) => (
              <div
                key={acc.id || acc.accountId}
                className="border border-slate-800 bg-slate-900/60 rounded-xl p-4"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-slate-100 font-medium">
                      {acc.broker || acc.brokerName || "-"}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {acc.accountId || acc.accountLabel || "-"}
                    </p>
                  </div>

                  <Wallet size={20} className="text-emerald-300" />
                </div>

                <div className="mt-3 text-sm text-slate-300">
                  Status:{" "}
                  <span className="text-emerald-400">
                    {acc.status || (acc.isEnabled ? "enabled" : "disabled")}
                  </span>
                </div>

                <div className="text-xs text-slate-500 mt-1">
                  Created: {formatDate(acc.createdAt)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-slate-800 rounded-xl p-5 bg-slate-900/60">
            <p className="text-sm text-slate-500">
              No trading-account data returned in the current user payload.
            </p>
          </div>
        )}
      </section>

      {/* REFERRAL TREE */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-100">Referral Tree</h3>

        <div className="border border-slate-800 rounded-xl bg-slate-900/60 p-4">
          <ReferralTreePreview node={referralTree} />
        </div>
      </section>

      {/* LOGIN ACTIVITY */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-100">
          Recent Login Activity
        </h3>

        {logs.length > 0 ? (
          <div className="border border-slate-800 rounded-xl bg-slate-900/60 p-4 divide-y divide-slate-800">
            {logs.map((log: any, idx: number) => (
              <div key={idx} className="py-3 flex justify-between items-center">
                <div>
                  <p className="text-slate-100 text-sm">
                    {log.time || log.createdAt || "-"}
                  </p>
                  <p className="text-slate-500 text-xs">
                    {log.device || log.userAgent || "-"}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-slate-400 text-sm">
                  <Monitor size={14} />
                  {log.ip || log.ipAddress || "-"}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-slate-800 rounded-xl bg-slate-900/60 p-4">
            <p className="text-sm text-slate-500">
              Login activity API is not available in the provided curl guide.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminUserDetail;