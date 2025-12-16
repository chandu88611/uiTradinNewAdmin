import React, { useState, useMemo } from "react";
import {
  Plus,
  Search,
  EllipsisVertical,
  Eye,
  Settings,
  Edit2,
  Trash2,
  BarChart3,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

type Strategy = {
  id: string;
  name: string;
  market: "forex" | "indian" | "crypto";
  category: string;
  status: "active" | "paused";
  tags: string[];
  createdAt: string;
};

const dummyStrategies: Strategy[] = [
  {
    id: "str1",
    name: "Golden Scalper",
    market: "forex",
    category: "scalping",
    status: "active",
    tags: ["fast", "high-frequency"],
    createdAt: "2024-12-01",
  },
  {
    id: "str2",
    name: "Bank Nifty Blast",
    market: "indian",
    category: "options",
    status: "paused",
    tags: ["bnf", "options"],
    createdAt: "2024-11-10",
  },
  {
    id: "str3",
    name: "BTC Swing Master",
    market: "crypto",
    category: "swing",
    status: "active",
    tags: ["btc", "mid-risk"],
    createdAt: "2024-10-03",
  },
];

const Strategies: React.FC = () => {
  const [strategies, setStrategies] = useState(dummyStrategies);
  const [search, setSearch] = useState("");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Strategy | null>(null);

  const navigate = useNavigate();

  const filtered = useMemo(() => {
    return strategies.filter((s) =>
      s.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, strategies]);

  const marketBadge = {
    forex: "bg-blue-400/20 text-blue-300",
    indian: "bg-yellow-400/20 text-yellow-300",
    crypto: "bg-purple-400/20 text-purple-300",
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setStrategies((prev) => prev.filter((s) => s.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight text-slate-100 flex items-center gap-2">
          <BarChart3 size={20} className="text-emerald-400" />
          Strategies
        </h2>

        <button
          onClick={() => navigate("/admin/strategies/create")}
          className="flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-emerald-400"
        >
          <Plus size={16} />
          Create Strategy
        </button>
      </div>

      {/* SEARCH */}
      <div className="flex items-center bg-slate-900/40 border border-slate-800 rounded-xl p-4 w-full md:w-80">
        <Search size={16} className="text-slate-500" />
        <input
          placeholder="Search strategy..."
          className="w-full bg-transparent px-2 py-2 text-sm text-slate-200 outline-none"
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* TABLE */}
      <div className=" rounded-xl border border-slate-800 bg-slate-900/40 shadow-xl">

        <table className="min-w-full text-sm text-slate-300">
          <thead className="bg-slate-900/60 text-slate-400 border-b border-slate-800">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Market</th>
              <th className="px-4 py-3 text-left">Category</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map((st) => (
              <tr
                key={st.id}
                className="border-b border-slate-800/70 hover:bg-slate-800/40 transition"
              >
                <td className="px-4 py-3 font-medium text-slate-100">{st.name}</td>

                <td className="px-4 py-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs capitalize ${
                      marketBadge[st.market]
                    }`}
                  >
                    {st.market}
                  </span>
                </td>

                <td className="px-4 py-3 capitalize">{st.category}</td>

                <td className="px-4 py-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs ${
                      st.status === "active"
                        ? "bg-emerald-400/20 text-emerald-300"
                        : "bg-yellow-400/20 text-yellow-300"
                    }`}
                  >
                    {st.status}
                  </span>
                </td>

                {/* ACTION MENU */}
                <td className="relative px-4 py-3 text-center">
                  <button
                    onClick={() => setOpenMenu(openMenu === st.id ? null : st.id)}
                    className="p-2 hover:bg-slate-700/40 rounded-lg"
                  >
                    <EllipsisVertical size={18} />
                  </button>

                  <AnimatePresence>
                    {openMenu === st.id && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="absolute right-4 mt-2 bg-slate-900 border border-slate-700 rounded-xl shadow-xl w-44 z-20"
                      >
                        <button
                          onClick={() => navigate(`/admin/strategies/${st.id}`)}
                          className="flex items-center gap-2 w-full px-4 py-2 text-left hover:bg-slate-800"
                        >
                          <Eye size={16} className="text-blue-300" />
                          View Details
                        </button>

                        <button
                          onClick={() => navigate(`/admin/strategies/${st.id}/settings`)}
                          className="flex items-center gap-2 w-full px-4 py-2 text-left hover:bg-slate-800"
                        >
                          <Settings size={16} className="text-emerald-300" />
                          Settings
                        </button>

                        <button
                          onClick={() => navigate(`/admin/strategies/${st.id}/edit`)}
                          className="flex items-center gap-2 w-full px-4 py-2 text-left hover:bg-slate-800"
                        >
                          <Edit2 size={16} className="text-yellow-300" />
                          Edit Strategy
                        </button>

                        <button
                          onClick={() => {
                            setDeleteTarget(st);
                            setOpenMenu(null);
                          }}
                          className="flex items-center gap-2 w-full px-4 py-2 text-left hover:bg-slate-800"
                        >
                          <Trash2 size={16} className="text-rose-400" />
                          Delete
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </td>
              </tr>
            ))}
          </tbody>

        </table>
      </div>

      {/* DELETE CONFIRMATION */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 p-6 rounded-xl w-full max-w-sm">
            <h3 className="text-lg font-semibold text-slate-100">Delete Strategy?</h3>
            <p className="text-sm text-slate-400 mt-2">
              Are you sure you want to delete{" "}
              <span className="text-slate-200 font-semibold">{deleteTarget.name}</span>?
            </p>

            <div className="flex justify-end gap-3 mt-5">
              <button
                className="px-4 py-2 bg-slate-700 rounded-lg"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 bg-rose-500 text-white rounded-lg"
                onClick={handleDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Strategies;
