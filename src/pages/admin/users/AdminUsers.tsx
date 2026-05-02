import React, { useMemo, useState } from "react";
import { Table, Dropdown, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { MenuProps, TablePaginationConfig } from "antd";
import { MoreVertical, Search, UserPlus, Filter } from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  useAdminGetUsersQuery,
  useAdminUpdateUserAdminStatusMutation,
} from "../../../services/adminPanelApi";

type AdminUserRow = {
  id: number | string;
  name?: string | null;
  email?: string | null;
  role?: string | null;
  roles?: string[];
  status?: string | null;
  isAdmin?: boolean;
  isDisabled?: boolean;
  emailVerified?: boolean;
  createdAt?: string | null;
  referralCode?: string | null;
  referredByUserId?: number | null;
  level1ReferralCount?: number;
  level2ReferralCount?: number;
  [key: string]: any;
};

const statusColors: Record<string, string> = {
  active: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
  disabled: "bg-rose-500/20 text-rose-300 border-rose-400/40",
  pending: "bg-yellow-500/20 text-yellow-300 border-yellow-400/40",
};

const extractRows = (response: any): AdminUserRow[] => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) {
    if (Array.isArray(data[0])) return data[0] as AdminUserRow[];
    return data as AdminUserRow[];
  }

  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.result)) return data.result;
  if (Array.isArray(data?.data)) return data.data;

  return [];
};

const extractTotal = (response: any, fallback: number): number => {
  const data = response?.data ?? response;

  if (Array.isArray(data) && Array.isArray(data[0]) && typeof data[1] === "number") {
    return data[1];
  }

  return (
    data?.total ??
    data?.count ??
    data?.totalCount ??
    data?.pagination?.total ??
    fallback
  );
};

const getUserName = (user: AdminUserRow): string => {
  return user.name || user.fullName || user.email?.split("@")[0] || `User #${user.id}`;
};

const isUserAdmin = (user: AdminUserRow): boolean => {
  if (typeof user.isAdmin === "boolean") return user.isAdmin;
  if (Array.isArray(user.roles)) {
    return user.roles.some((role) => String(role).toLowerCase() === "admin");
  }
  return String(user.role || "").toLowerCase() === "admin";
};

const getUserRole = (user: AdminUserRow): string => {
  if (isUserAdmin(user)) return "admin";
  if (Array.isArray(user.roles) && user.roles.length > 0) {
    return user.roles.join(", ");
  }
  return user.role || "user";
};

const getUserStatus = (user: AdminUserRow): string => {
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

const AdminUsers: React.FC = () => {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const queryParams = useMemo(
    () => ({
      page,
      limit: pageSize,
      search: search.trim() || undefined,
    }),
    [page, pageSize, search]
  );

  const {
    data: usersResponse,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useAdminGetUsersQuery(queryParams);

  const [updateAdminStatus, { isLoading: isUpdatingAdmin }] =
    useAdminUpdateUserAdminStatusMutation();

  const users = useMemo(() => extractRows(usersResponse), [usersResponse]);
  const total = useMemo(
    () => extractTotal(usersResponse, users.length),
    [usersResponse, users.length]
  );

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleToggleAdmin = async (record: AdminUserRow) => {
    const userId = Number(record.id);

    if (!Number.isFinite(userId)) {
      message.error("Invalid user id");
      return;
    }

    const nextAdminStatus = !isUserAdmin(record);
    const confirmMessage = nextAdminStatus
      ? `Promote ${getUserName(record)} as admin?`
      : `Remove admin access for ${getUserName(record)}?`;

    const confirmed = window.confirm(confirmMessage);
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

      refetch();
    } catch (error: any) {
      message.error(
        error?.data?.message ||
          error?.message ||
          "Failed to update admin status"
      );
    }
  };

  const columns: ColumnsType<AdminUserRow> = [
    {
      title: "User",
      dataIndex: "name",
      render: (_: any, record: AdminUserRow) => {
        const name = getUserName(record);

        return (
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center text-emerald-300 font-semibold uppercase">
              {name.charAt(0)}
            </div>

            <div>
              <div className="font-medium text-slate-100">{name}</div>
              <div className="text-xs text-slate-400">
                {record.email || "-"}
              </div>
              {record.referralCode && (
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Referral: {record.referralCode}
                </div>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: "Role",
      dataIndex: "role",
      render: (_: any, record: AdminUserRow) => (
        <span className="text-slate-300 text-sm capitalize">
          {getUserRole(record)}
        </span>
      ),
    },
    {
      title: "Referrals",
      render: (_: any, record: AdminUserRow) => (
        <div className="text-xs text-slate-400">
          <div>L1: {record.level1ReferralCount ?? 0}</div>
          <div>L2: {record.level2ReferralCount ?? 0}</div>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (_: any, record: AdminUserRow) => {
        const status = getUserStatus(record);

        return (
          <span
            className={`px-2 py-1 rounded-full border text-xs uppercase tracking-wide ${
              statusColors[status] || statusColors.active
            }`}
          >
            {status}
          </span>
        );
      },
    },
    {
      title: "Joined",
      dataIndex: "createdAt",
      render: (date: string) => (
        <span className="text-slate-400 text-xs">{formatDate(date)}</span>
      ),
    },
    {
      title: "Actions",
      render: (_: any, record: AdminUserRow) => {
        const admin = isUserAdmin(record);

        const items: MenuProps["items"] = [
          {
            key: "view",
            label: "View Details",
          },
          {
            type: "divider",
          },
          {
            key: "toggle-admin",
            label: (
              <span className={admin ? "text-yellow-400" : "text-emerald-400"}>
                {admin ? "Remove Admin" : "Make Admin"}
              </span>
            ),
          },
          {
            key: "disable",
            disabled: true,
            label: <span className="text-slate-500">Disable User - API pending</span>,
          },
          {
            key: "delete",
            disabled: true,
            label: <span className="text-slate-500">Delete User - API pending</span>,
          },
        ];

        return (
          <Dropdown
            menu={{
              items,
              onClick: ({ key }) => {
                if (key === "view") {
                  navigate(`/admin/users/${record.id}`);
                  return;
                }

                if (key === "toggle-admin") {
                  handleToggleAdmin(record);
                }
              },
            }}
            trigger={["click"]}
          >
            <button className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700">
              <MoreVertical size={16} className="text-slate-300" />
            </button>
          </Dropdown>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-semibold text-slate-100 tracking-tight">
            Users Management
          </h1>
          <p className="text-xs text-slate-400">
            View, manage, and monitor all users registered on the platform.
          </p>
        </div>

        <button
          disabled
          title="Admin create-user API is not available in the provided curl guide"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-700 text-slate-400 text-sm font-semibold cursor-not-allowed"
        >
          <UserPlus size={16} /> Add User
        </button>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-3 text-slate-500" size={16} />
          <input
            type="text"
            placeholder="Search users..."
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-10 py-2.5 text-sm text-slate-200 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 outline-none"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>

        <button
          disabled
          title="Filter API params can be added once backend supports status/role filters"
          className="flex items-center gap-2 px-4 py-2 border border-slate-700 rounded-xl text-slate-500 cursor-not-allowed"
        >
          <Filter size={16} /> Filters
        </button>
      </div>

      {isError && (
        <div className="border border-rose-500/40 bg-rose-500/10 rounded-xl px-4 py-3 text-sm text-rose-300">
          Failed to load users. Please check admin token or API response.
        </div>
      )}

      {/* Table */}
      <div className="border border-slate-800 rounded-2xl bg-slate-900/60 backdrop-blur-xl p-3 shadow-xl shadow-black/40">
        <Table
          rowKey={(record) => String(record.id)}
          loading={isLoading || isFetching || isUpdatingAdmin}
          columns={columns}
          dataSource={users}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50, 100],
          }}
          onChange={(pagination: TablePaginationConfig) => {
            setPage(pagination.current || 1);
            setPageSize(pagination.pageSize || 10);
          }}
          className="custom-dark-table"
        />
      </div>
    </div>
  );
};

export default AdminUsers;