import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Clock,
  Edit2,
  Plus,
  Power,
  PowerOff,
  RefreshCcw,
  Save,
  Search,
  ShieldOff,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import {
  DayOfWeek,
  StrategyTradeScheduleWindow,
  useAdminGetStrategyTradeScheduleQuery,
  useAdminUpdateStrategyTradeScheduleMutation,
} from "../../../services/strategyApi";

type WindowFormState = {
  id: string;
  label: string;
  daysOfWeek: DayOfWeek[];
  startTime: string;
  endTime: string;
  isEnabled: boolean;
};

const DAYS: { label: string; short: string; value: DayOfWeek }[] = [
  { label: "Sunday", short: "Sun", value: 0 },
  { label: "Monday", short: "Mon", value: 1 },
  { label: "Tuesday", short: "Tue", value: 2 },
  { label: "Wednesday", short: "Wed", value: 3 },
  { label: "Thursday", short: "Thu", value: 4 },
  { label: "Friday", short: "Fri", value: 5 },
  { label: "Saturday", short: "Sat", value: 6 },
];

const WEEKDAYS: DayOfWeek[] = [1, 2, 3, 4, 5];
const ALL_DAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];

const swalDark = {
  background: "#0f172a",
  color: "#e2e8f0",
};

const toast = Swal.mixin({
  toast: true,
  position: "top-end",
  timer: 2300,
  showConfirmButton: false,
  timerProgressBar: true,
});

const defaultForm: WindowFormState = {
  id: "",
  label: "",
  daysOfWeek: [1, 2, 3, 4, 5],
  startTime: "09:00",
  endTime: "09:30",
  isEnabled: true,
};

const sortDays = (days: DayOfWeek[]): DayOfWeek[] => {
  return [...days].sort((a, b) => a - b) as DayOfWeek[];
};

const makeWindowId = (label: string): string => {
  const base =
    label
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "trade_block";

  return `${base}_${Date.now()}`;
};

const isValidHHmm = (value: string): boolean => {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
};

const normalizeWindows = (windows: unknown): StrategyTradeScheduleWindow[] => {
  if (!Array.isArray(windows)) return [];

  return windows.map((item: any, index) => ({
    id: String(item?.id || `window_${index + 1}`),
    label: item?.label || "",
    daysOfWeek: Array.isArray(item?.daysOfWeek)
      ? sortDays(
          item.daysOfWeek.filter(
            (day: unknown): day is DayOfWeek =>
              Number.isInteger(day) && Number(day) >= 0 && Number(day) <= 6
          )
        )
      : [],
    startTime: item?.startTime || "09:00",
    endTime: item?.endTime || "09:30",
    isEnabled: Boolean(item?.isEnabled),
  }));
};

const formatDays = (days: DayOfWeek[]): string => {
  if (!days?.length) return "-";

  const sortedDays = sortDays(days);

  const isWeekdays =
    WEEKDAYS.every((day) => sortedDays.includes(day)) &&
    sortedDays.length === WEEKDAYS.length;

  if (isWeekdays) return "Mon - Fri";

  const isAllDays =
    ALL_DAYS.every((day) => sortedDays.includes(day)) &&
    sortedDays.length === ALL_DAYS.length;

  if (isAllDays) return "All days";

  return sortedDays
    .map((day) => DAYS.find((item) => item.value === day)?.short)
    .filter(Boolean)
    .join(", ");
};

const isOvernightWindow = (startTime: string, endTime: string): boolean => {
  return startTime > endTime;
};

const validateWindowForm = (
  form: WindowFormState,
  windows: StrategyTradeScheduleWindow[],
  editIndex: number | null
): string | null => {
  if (!form.id.trim()) return "Window ID is required.";

  const duplicate = windows.some((item, index) => {
    if (editIndex !== null && index === editIndex) return false;
    return item.id.trim() === form.id.trim();
  });

  if (duplicate) return `Window ID "${form.id}" already exists.`;

  if (!form.daysOfWeek.length) return "Select at least one day.";

  if (!isValidHHmm(form.startTime)) {
    return "No Trades From must be in HH:mm format.";
  }

  if (!isValidHHmm(form.endTime)) {
    return "No Trades Until must be in HH:mm format.";
  }

  return null;
};

const toApiWindow = (form: WindowFormState): StrategyTradeScheduleWindow => ({
  id: form.id.trim(),
  label: form.label.trim() || form.id.trim(),
  daysOfWeek: sortDays(form.daysOfWeek),
  startTime: form.startTime,
  endTime: form.endTime,
  isEnabled: form.isEnabled,
});

const StrategyTradeScheduleSettings: React.FC = () => {
  const {
    data,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useAdminGetStrategyTradeScheduleQuery();

  const [updateSchedule, { isLoading: isSaving }] =
    useAdminUpdateStrategyTradeScheduleMutation();

  const [isEnabled, setIsEnabled] = useState(false);
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [windows, setWindows] = useState<StrategyTradeScheduleWindow[]>([]);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [form, setForm] = useState<WindowFormState>(defaultForm);

  const schedule = data?.data;

  useEffect(() => {
    if (!schedule) return;

    setIsEnabled(Boolean(schedule.isEnabled));
    setTimezone(schedule.timezone || "Asia/Kolkata");
    setWindows(normalizeWindows(schedule.windows));
  }, [schedule]);

  const filteredWindows = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return windows;

    return windows.filter((item) => {
      return (
        item.id.toLowerCase().includes(query) ||
        String(item.label || "").toLowerCase().includes(query) ||
        item.startTime.includes(query) ||
        item.endTime.includes(query) ||
        formatDays(item.daysOfWeek).toLowerCase().includes(query)
      );
    });
  }, [search, windows]);

  const enabledWindowCount = useMemo(() => {
    return windows.filter((item) => item.isEnabled).length;
  }, [windows]);

  const submitSchedule = async (
    nextWindows: StrategyTradeScheduleWindow[],
    nextIsEnabled = isEnabled,
    nextTimezone = timezone,
    successText = "Schedule updated successfully."
  ): Promise<boolean> => {
    if (!nextTimezone.trim()) {
      await Swal.fire({
        ...swalDark,
        title: "Invalid timezone",
        text: "Timezone is required. Example: Asia/Kolkata",
        icon: "error",
        confirmButtonColor: "#ef4444",
      });

      return false;
    }

    try {
      await updateSchedule({
        isEnabled: nextIsEnabled,
        timezone: nextTimezone.trim(),
        windows: nextWindows,
      }).unwrap();

      setIsEnabled(nextIsEnabled);
      setTimezone(nextTimezone.trim());
      setWindows(nextWindows);

      toast.fire({
        icon: "success",
        title: successText,
      });

      refetch();
      return true;
    } catch (error: any) {
      await Swal.fire({
        ...swalDark,
        title: "Failed",
        text:
          error?.data?.message ||
          error?.message ||
          "Unable to update trade schedule.",
        icon: "error",
        confirmButtonColor: "#ef4444",
      });

      return false;
    }
  };

  const openAddModal = () => {
    setForm({
      ...defaultForm,
      id: makeWindowId("no_trade_window"),
      label: "No-trade window",
      daysOfWeek: sortDays([1, 2, 3, 4, 5]),
      startTime: "17:00",
      endTime: "19:00",
      isEnabled: true,
    });

    setEditIndex(null);
    setModalOpen(true);
  };

  const openEditModal = (item: StrategyTradeScheduleWindow) => {
    const index = windows.findIndex((windowItem) => windowItem.id === item.id);

    setForm({
      id: item.id,
      label: item.label || "",
      daysOfWeek: sortDays(item.daysOfWeek),
      startTime: item.startTime,
      endTime: item.endTime,
      isEnabled: item.isEnabled,
    });

    setEditIndex(index >= 0 ? index : null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (isSaving) return;

    setModalOpen(false);
    setEditIndex(null);
    setForm(defaultForm);
  };

  const updateForm = <K extends keyof WindowFormState>(
    field: K,
    value: WindowFormState[K]
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const toggleFormDay = (day: DayOfWeek) => {
    setForm((prev) => {
      const exists = prev.daysOfWeek.includes(day);

      return {
        ...prev,
        daysOfWeek: exists
          ? sortDays(prev.daysOfWeek.filter((item) => item !== day))
          : sortDays([...prev.daysOfWeek, day]),
      };
    });
  };

  const saveWindow = async () => {
    const validationError = validateWindowForm(form, windows, editIndex);

    if (validationError) {
      await Swal.fire({
        ...swalDark,
        title: "Invalid no-trade time",
        text: validationError,
        icon: "error",
        confirmButtonColor: "#ef4444",
      });

      return;
    }

    const apiWindow = toApiWindow(form);

    const nextWindows =
      editIndex === null
        ? [...windows, apiWindow]
        : windows.map((item, index) =>
            index === editIndex ? apiWindow : item
          );

    const result = await Swal.fire({
      ...swalDark,
      title:
        editIndex === null
          ? "Add no-trade time window?"
          : "Update no-trade time window?",
      html: `
        <div style="text-align:left">
          <p><b>Label:</b> ${apiWindow.label}</p>
          <p><b>Days:</b> ${formatDays(apiWindow.daysOfWeek)}</p>
          <p><b>No Trades From:</b> ${apiWindow.startTime}</p>
          <p><b>No Trades Until:</b> ${apiWindow.endTime}</p>
          ${
            isOvernightWindow(apiWindow.startTime, apiWindow.endTime)
              ? "<p><b>Type:</b> Overnight window</p>"
              : "<p><b>Type:</b> Same-day window</p>"
          }
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonText:
        editIndex === null ? "Add Time Window" : "Update Time Window",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#10b981",
    });

    if (!result.isConfirmed) return;

    const saved = await submitSchedule(
      nextWindows,
      true,
      timezone,
      editIndex === null
        ? "No-trade time window added."
        : "No-trade time window updated."
    );

    if (saved) closeModal();
  };

  const toggleWindowStatus = async (item: StrategyTradeScheduleWindow) => {
    const nextEnabled = !item.isEnabled;

    const result = await Swal.fire({
      ...swalDark,
      title: nextEnabled
        ? "Enable this no-trade window?"
        : "Disable this no-trade window?",
      text: item.label || item.id,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: nextEnabled ? "Enable" : "Disable",
      cancelButtonText: "Cancel",
      confirmButtonColor: nextEnabled ? "#10b981" : "#f59e0b",
    });

    if (!result.isConfirmed) return;

    const nextWindows = windows.map((windowItem) =>
      windowItem.id === item.id
        ? { ...windowItem, isEnabled: nextEnabled }
        : windowItem
    );

    await submitSchedule(
      nextWindows,
      isEnabled,
      timezone,
      nextEnabled
        ? "No-trade window enabled."
        : "No-trade window disabled."
    );
  };

  const deleteWindow = async (item: StrategyTradeScheduleWindow) => {
    const result = await Swal.fire({
      ...swalDark,
      title: "Remove no-trade time window?",
      text: item.label || item.id,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Remove",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ef4444",
    });

    if (!result.isConfirmed) return;

    const nextWindows = windows.filter(
      (windowItem) => windowItem.id !== item.id
    );

    await submitSchedule(
      nextWindows,
      isEnabled,
      timezone,
      "No-trade window removed."
    );
  };

  const saveGlobalSettings = async () => {
    const result = await Swal.fire({
      ...swalDark,
      title: "Save global trade blocking settings?",
      html: `
        <div style="text-align:left">
          <p><b>Schedule:</b> ${isEnabled ? "Enabled" : "Disabled"}</p>
          <p><b>Timezone:</b> ${timezone}</p>
          <p><b>Total windows:</b> ${windows.length}</p>
          <p><b>Enabled windows:</b> ${enabledWindowCount}</p>
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Save Settings",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#10b981",
    });

    if (!result.isConfirmed) return;

    await submitSchedule(
      windows,
      isEnabled,
      timezone,
      "Global trade blocking settings saved."
    );
  };

  const disableAll = async () => {
    const result = await Swal.fire({
      ...swalDark,
      title: "Disable all trade blocking?",
      text: "This will turn off no-trade schedule and remove all configured time windows.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Disable All",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ef4444",
    });

    if (!result.isConfirmed) return;

    await submitSchedule(
      [],
      false,
      timezone || "Asia/Kolkata",
      "All trade blocking disabled."
    );
  };

  return (
    <div className="space-y-6">
      <Link
        to="/admin/strategies"
        className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-200 text-sm"
      >
        <ArrowLeft size={16} />
        Back to Strategies
      </Link>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100 flex items-center gap-2">
            <ShieldOff size={21} className="text-emerald-400" />
            Global No-Trade Time Settings
          </h2>

          <p className="text-sm text-slate-400 mt-1">
            Add time windows where strategy trades must not execute.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => refetch()}
            disabled={isFetching || isSaving}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:border-emerald-400 hover:text-emerald-300 disabled:opacity-60"
          >
            <RefreshCcw
              size={16}
              className={isFetching ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={openAddModal}
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            <Plus size={16} />
            Add No-Trade Time
          </button>
        </div>
      </div>

      {/* Global settings */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <label className="text-xs text-slate-400">Schedule Status</label>

          <button
            onClick={() => setIsEnabled((prev) => !prev)}
            className={`mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold border ${
              isEnabled
                ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                : "bg-slate-800 border-slate-700 text-slate-400"
            }`}
          >
            {isEnabled ? <Power size={16} /> : <PowerOff size={16} />}
            {isEnabled ? "Enabled" : "Disabled"}
          </button>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <label className="text-xs text-slate-400">Timezone</label>

          <input
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="Asia/Kolkata"
            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400"
          />
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <label className="text-xs text-slate-400">No-Trade Summary</label>

          <div className="mt-2 text-sm text-slate-300">
            <p>
              Total Windows:{" "}
              <span className="font-semibold text-slate-100">
                {windows.length}
              </span>
            </p>

            <p>
              Active Windows:{" "}
              <span className="font-semibold text-emerald-300">
                {enabledWindowCount}
              </span>
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 flex flex-col gap-2">
          <button
            onClick={saveGlobalSettings}
            disabled={isSaving || isFetching}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            <Save size={16} />
            Save Settings
          </button>

          <button
            onClick={disableAll}
            disabled={isSaving || isFetching}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/20 disabled:opacity-60"
          >
            <PowerOff size={16} />
            Disable All
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-3 text-sm text-slate-400">
          Loading no-trade time settings...
        </div>
      )}

      {isError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          Failed to load no-trade time settings.
        </div>
      )}

      {/* Existing list first */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 shadow-xl overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-4 border-b border-slate-800">
          <div>
            <h3 className="text-slate-100 font-semibold flex items-center gap-2">
              <Clock size={18} className="text-emerald-400" />
              Existing No-Trade Time Windows
            </h3>

            <p className="text-xs text-slate-500 mt-1">
              During these times, signals are stored but trade execution is skipped.
            </p>
          </div>

          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 w-full md:w-80">
            <Search size={16} className="text-slate-500" />

            <input
              value={search}
              placeholder="Search no-trade windows..."
              className="w-full bg-transparent px-2 text-sm text-slate-200 outline-none"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-slate-300">
            <thead className="bg-slate-900/60 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 text-left">Window</th>
                <th className="px-4 py-3 text-left">Days</th>
                <th className="px-4 py-3 text-left">No Trades From</th>
                <th className="px-4 py-3 text-left">No Trades Until</th>
                <th className="px-4 py-3 text-left">Window Type</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredWindows.length === 0 && !isLoading && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <div className="text-slate-500">
                      No no-trade time windows found.
                    </div>

                    <button
                      onClick={openAddModal}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
                    >
                      <Plus size={16} />
                      Add First No-Trade Time
                    </button>
                  </td>
                </tr>
              )}

              {filteredWindows.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-slate-800/70 hover:bg-slate-800/40 transition"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-100">
                      {item.label || item.id}
                    </div>

                    <div className="text-xs text-slate-500">ID: {item.id}</div>
                  </td>

                  <td className="px-4 py-3">{formatDays(item.daysOfWeek)}</td>

                  <td className="px-4 py-3 text-slate-100">
                    {item.startTime}
                  </td>

                  <td className="px-4 py-3 text-slate-100">
                    {item.endTime}
                  </td>

                  <td className="px-4 py-3">
                    {isOvernightWindow(item.startTime, item.endTime) ? (
                      <span className="px-3 py-1 rounded-full text-xs bg-purple-400/20 text-purple-300">
                        Overnight
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-xs bg-slate-700/60 text-slate-300">
                        Same day
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs ${
                        item.isEnabled
                          ? "bg-emerald-400/20 text-emerald-300"
                          : "bg-yellow-400/20 text-yellow-300"
                      }`}
                    >
                      {item.isEnabled ? "enabled" : "disabled"}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => openEditModal(item)}
                        disabled={isSaving}
                        className="p-2 rounded-lg bg-slate-800 border border-slate-700 hover:border-yellow-400 hover:text-yellow-300 disabled:opacity-60"
                        title="Edit no-trade time"
                      >
                        <Edit2 size={16} />
                      </button>

                      <button
                        onClick={() => toggleWindowStatus(item)}
                        disabled={isSaving}
                        className="p-2 rounded-lg bg-slate-800 border border-slate-700 hover:border-emerald-400 hover:text-emerald-300 disabled:opacity-60"
                        title={item.isEnabled ? "Disable" : "Enable"}
                      >
                        {item.isEnabled ? (
                          <PowerOff size={16} />
                        ) : (
                          <Power size={16} />
                        )}
                      </button>

                      <button
                        onClick={() => deleteWindow(item)}
                        disabled={isSaving}
                        className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 disabled:opacity-60"
                        title="Remove no-trade time"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {schedule?.updatedAt && (
          <div className="px-4 py-3 border-t border-slate-800 text-xs text-slate-500">
            Last updated: {new Date(schedule.updatedAt).toLocaleString()}
          </div>
        )}
      </div>

      {/* Add/Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <h3 className="text-lg font-semibold text-slate-100">
                {editIndex === null
                  ? "Add No-Trade Time Window"
                  : "Edit No-Trade Time Window"}
              </h3>

              <button
                onClick={closeModal}
                disabled={isSaving}
                className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 disabled:opacity-60"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400">Window ID</label>

                  <input
                    value={form.id}
                    onChange={(e) => updateForm("id", e.target.value)}
                    placeholder="evening_block"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400">Label</label>

                  <input
                    value={form.label}
                    onChange={(e) => updateForm("label", e.target.value)}
                    placeholder="Evening pause"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400">
                    No Trades From
                  </label>

                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => updateForm("startTime", e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400">
                    No Trades Until
                  </label>

                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) => updateForm("endTime", e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400">
                  Apply No-Trade Rule On Days
                </label>

                <div className="mt-2 flex flex-wrap gap-2">
                  {DAYS.map((day) => {
                    const selected = form.daysOfWeek.includes(day.value);

                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleFormDay(day.value)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                          selected
                            ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-300"
                            : "border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-500"
                        }`}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="inline-flex items-center gap-3 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isEnabled}
                  onChange={(e) => updateForm("isEnabled", e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900"
                />
                Enable this no-trade time window
              </label>

              <div className="rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-300">
                Trades will be prevented from{" "}
                <span className="text-emerald-300 font-semibold">
                  {form.startTime}
                </span>{" "}
                until{" "}
                <span className="text-emerald-300 font-semibold">
                  {form.endTime}
                </span>{" "}
                on selected days.
              </div>

              {isOvernightWindow(form.startTime, form.endTime) && (
                <div className="rounded-xl border border-purple-500/30 bg-purple-500/10 px-4 py-3 text-sm text-purple-300">
                  Overnight window detected. Example: {form.startTime} today to{" "}
                  {form.endTime} next day.
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-800 px-5 py-4">
              <button
                onClick={closeModal}
                disabled={isSaving}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                onClick={saveWindow}
                disabled={isSaving}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {isSaving
                  ? "Saving..."
                  : editIndex === null
                  ? "Add No-Trade Time"
                  : "Update No-Trade Time"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StrategyTradeScheduleSettings;