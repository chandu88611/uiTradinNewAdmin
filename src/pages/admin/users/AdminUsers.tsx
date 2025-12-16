import React, { useEffect, useState } from "react";
import { Table } from "antd";
import { MoreVertical, Search, UserPlus, Filter } from "lucide-react";
import { ColumnsType } from "antd/es/table";
import { Dropdown, MenuProps } from "antd";
import { useNavigate } from "react-router-dom";

// -----------------------------
// DUMMY DATA
// -----------------------------
const dummyUsers = [
  {
    id: 1,
    name: "Rahul Sharma",
    email: "rahul@example.com",
    role: "admin",
    status: "active",
    createdAt: "2024-04-01T10:15:00Z",
  },
  {
    id: 2,
    name: "Priya Verma",
    email: "priya@example.com",
    role: "user",
    status: "pending",
    createdAt: "2024-04-02T09:50:00Z",
  },
    {
    id: 3,
    name: "Vikram Singh",
    email: "vikram@example.com",
    role: "user",
    status: "disabled",
    createdAt: "2024-04-05T13:22:00Z",
  },
  {
    id: 4,
    name: "Sana Khan",
    email: "sana@example.com",
    role: "user",
    status: "active",
    createdAt: "2024-04-10T11:30:00Z",
  },
  {
    id: 5,
    name: "Aditya Mehta",
    email: "aditya@example.com",
    role: "manager",
    status: "active",
    createdAt: "2024-04-11T15:45:00Z",
  },
];

const AdminUsers: React.FC = () => {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [filteredData, setFilteredData] = useState<any[]>(dummyUsers);

  useEffect(() => {
    const f = dummyUsers.filter(
      (u) =>
        u.email.toLowerCase().includes(search.toLowerCase()) ||
        (u.name || "").toLowerCase().includes(search.toLowerCase())
    );
    setFilteredData(f);
  }, [search]);

  const statusColors: Record<string, string> = {
    active: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
    disabled: "bg-rose-500/20 text-rose-300 border-rose-400/40",
    pending: "bg-yellow-500/20 text-yellow-300 border-yellow-400/40",
  };

  const columns: ColumnsType<any> = [
    {
      title: "User",
      dataIndex: "name",
      render: (_: any, record:any) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center text-emerald-300 font-semibold uppercase">
            {record.name?.charAt(0) || "U"}
          </div>
          <div>
            <div className="font-medium text-slate-100">{record.name}</div>
            <div className="text-xs text-slate-400">{record.email}</div>
          </div>
        </div>
      ),
    },
    {
      title: "Role",
      dataIndex: "role",
      render: (role:any) => (
        <span className="text-slate-300 text-sm capitalize">{role}</span>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (status:any) => (
        <span
          className={`px-2 py-1 rounded-full border text-xs uppercase tracking-wide ${
            statusColors[status] || statusColors["active"]
          }`}
        >
          {status}
        </span>
      ),
    },
    {
      title: "Joined",
      dataIndex: "createdAt",
      render: (date:any) => (
        <span className="text-slate-400 text-xs">
          {new Date(date).toLocaleDateString()}
        </span>
      ),
    },
    {
      title: "Actions",
      render: (_:any, record:any) => {
        const items: MenuProps["items"] = [
          {
            key: "1",
            label: (
              <span onClick={() => navigate(`/admin/users/${record.id}`)}>
                View Details
              </span>
            ),
          },
          {
            key: "2",
            label: <span className="text-yellow-400">Disable User</span>,
          },
          {
            key: "3",
            label: <span className="text-rose-500">Delete User</span>,
          },
        ];

        return (
          <Dropdown menu={{ items }} trigger={["click"]}>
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

        <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-sm font-semibold shadow-[0_0_20px_rgba(16,185,129,0.5)] hover:bg-emerald-400 transition-all">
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
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button className="flex items-center gap-2 px-4 py-2 border border-slate-700 rounded-xl text-slate-300 hover:border-emerald-400 hover:text-emerald-300 transition">
          <Filter size={16} /> Filters
        </button>
      </div>

      {/* Table */}
      <div className="border border-slate-800 rounded-2xl bg-slate-900/60 backdrop-blur-xl p-3 shadow-xl shadow-black/40">
        <Table
          rowKey="id"
          loading={false}
          columns={columns}
          dataSource={filteredData}
          pagination={{ pageSize: 10 }}
          className="custom-dark-table"
        />
      </div>
    </div>
  );
};

export default AdminUsers;
