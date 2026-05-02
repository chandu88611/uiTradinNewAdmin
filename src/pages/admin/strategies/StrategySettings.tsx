import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Edit2,
  Info,
  Plus,
  Power,
  PowerOff,
  RefreshCcw,
  Save,
  Settings2,
  ShieldAlert,
  ShieldOff,
  Trash2,
  X,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import {
  useAdminGetPlansQuery,
  useAdminGetPlanWebhookTokenQuery,
  useAdminRotatePlanWebhookTokenMutation,
} from "../../../services/subscriptionPlanApi";

import {
  DayOfWeek,
  StrategyTradeScheduleWindow,
  useAdminDisableStrategyMutation,
  useAdminEnableStrategyMutation,
  useAdminGetStrategyTradeScheduleQuery,
  useAdminUpdateStrategyTradeScheduleMutation,
} from "../../../services/strategyApi";

type WebhookSettings = {
  enabled: boolean;
  url: string;
  secret: string;
};

type RiskSettings = {
  maxTradesPerDay: number;
  maxLossPerDay: number;
  defaultSL: number;
  defaultTP: number;
  allowMarketOrders: boolean;
  allowLimitOrders: boolean;
  allowStopOrders: boolean;
};

type SizingSettings = {
  mode: "fixed" | "percent" | "atr";
  fixedLot: number;
  percentOfBalance: number;
  atrMultiplier: number;
};

type DraftSettings = {
  webhook: WebhookSettings;
  risk: RiskSettings;
  sizing: SizingSettings;
};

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

const defaultSettings: DraftSettings = {
  webhook: {
    enabled: true,
    url: "",
    secret: "",
  },
  risk: {
    maxTradesPerDay: 8,
    maxLossPerDay: 2,
    defaultSL: 1,
    defaultTP: 2,
    allowMarketOrders: true,
    allowLimitOrders: true,
    allowStopOrders: false,
  },
  sizing: {
    mode: "fixed",
    fixedLot: 0.01,
    percentOfBalance: 1,
    atrMultiplier: 1.5,
  },
};

const defaultWindowForm: WindowFormState = {
  id: "",
  label: "",
  daysOfWeek: [1, 2, 3, 4, 5],
  startTime: "17:00",
  endTime: "19:00",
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

const isOvernightWindow = (startTime: string, endTime: string): boolean => {
  return startTime > endTime;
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

const normalizeArrayResponse = <T,>(response: any): T[] => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) {
    if (Array.isArray(data[0])) return data[0] as T[];
    return data as T[];
  }

  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.plans)) return data.plans;
  if (Array.isArray(data?.data)) return data.data;

  return [];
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

const getTokenFromResponse = (response: any): string => {
  const data = response?.data ?? response;

  return (
    data?.webhookToken ||
    data?.token ||
    data?.secret ||
    data?.data?.webhookToken ||
    data?.data?.token ||
    ""
  );
};

const getApiBaseUrl = (): string => {
  const envUrl = (import.meta as any)?.env?.VITE_API_BASE_URL;
  return envUrl || "https://backend.tradebro.io";
};

const getStrategyEnabledFromPlans = (plans: any[]): boolean => {
  const explicitStrategyState = plans.find((plan) => {
    return (
      typeof plan?.strategy?.isEnabled === "boolean" ||
      typeof plan?.strategy?.enabled === "boolean" ||
      typeof plan?.isStrategyEnabled === "boolean" ||
      typeof plan?.strategyEnabled === "boolean"
    );
  });

  if (explicitStrategyState) {
    return Boolean(
      explicitStrategyState?.strategy?.isEnabled ??
        explicitStrategyState?.strategy?.enabled ??
        explicitStrategyState?.isStrategyEnabled ??
        explicitStrategyState?.strategyEnabled
    );
  }

  return plans.some((plan) => plan?.isActive !== false);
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

const StrategySettings: React.FC = () => {
  const { id } = useParams();

  const strategyId = Number(id);
  const hasValidStrategyId = Number.isFinite(strategyId) && strategyId > 0;

  const [copied, setCopied] = useState<"url" | "secret" | null>(null);
  const [settings, setSettings] = useState<DraftSettings>(defaultSettings);

  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [windows, setWindows] = useState<StrategyTradeScheduleWindow[]>([]);
  const [windowModalOpen, setWindowModalOpen] = useState(false);
  const [editWindowIndex, setEditWindowIndex] = useState<number | null>(null);
  const [windowForm, setWindowForm] =
    useState<WindowFormState>(defaultWindowForm);

  const {
    data: plansResponse,
    isLoading: isPlansLoading,
    isFetching: isPlansFetching,
    refetch: refetchPlans,
  } = useAdminGetPlansQuery(
    {
      chunkSize: 500,
      initialOffset: 0,
    },
    {
      skip: !hasValidStrategyId,
    }
  );

  const plans = useMemo(() => {
    return normalizeArrayResponse<any>(plansResponse);
  }, [plansResponse]);

  const relatedPlans = useMemo(() => {
    return plans.filter((plan) => {
      const planStrategyId = Number(plan?.strategyId ?? plan?.strategy?.id);
      return planStrategyId === strategyId;
    });
  }, [plans, strategyId]);

  const primaryPlan = relatedPlans[0] || null;
  const primaryPlanId = primaryPlan?.id ? Number(primaryPlan.id) : null;

  const {
    data: webhookTokenResponse,
    isLoading: isWebhookTokenLoading,
    isFetching: isWebhookTokenFetching,
    refetch: refetchWebhookToken,
  } = useAdminGetPlanWebhookTokenQuery(primaryPlanId as number, {
    skip: !primaryPlanId,
  });

  const {
    data: scheduleResponse,
    isLoading: isScheduleLoading,
    isFetching: isScheduleFetching,
    isError: isScheduleError,
    refetch: refetchSchedule,
  } = useAdminGetStrategyTradeScheduleQuery();

  const [updateSchedule, { isLoading: isScheduleSaving }] =
    useAdminUpdateStrategyTradeScheduleMutation();

  const [rotateWebhookToken, { isLoading: isRotatingToken }] =
    useAdminRotatePlanWebhookTokenMutation();

  const [enableStrategy, { isLoading: isEnabling }] =
    useAdminEnableStrategyMutation();

  const [disableStrategy, { isLoading: isDisabling }] =
    useAdminDisableStrategyMutation();

  const strategyName =
    primaryPlan?.strategy?.name ||
    primaryPlan?.metadata?.strategyName ||
    primaryPlan?.metadata?.strategy_name ||
    primaryPlan?.features?.STRATEGY_NAME ||
    primaryPlan?.features?.strategyName ||
    primaryPlan?.name ||
    `Strategy #${strategyId}`;

  const isStrategyEnabled = getStrategyEnabledFromPlans(relatedPlans);

  useEffect(() => {
    if (!hasValidStrategyId) return;

    const token = getTokenFromResponse(webhookTokenResponse);

    setSettings((prev) => ({
      ...prev,
      webhook: {
        ...prev.webhook,
        url:
          prev.webhook.url ||
          `${getApiBaseUrl()}/strategy/${strategyId}/webhook`,
        secret: token || prev.webhook.secret,
      },
      risk: {
        ...prev.risk,
        maxTradesPerDay:
          primaryPlan?.limits?.maxDailyTrades ??
          primaryPlan?.maxDailyTrades ??
          prev.risk.maxTradesPerDay,
      },
      sizing: {
        ...prev.sizing,
        fixedLot: Number(
          primaryPlan?.limits?.maxLotPerTrade ??
            primaryPlan?.maxLotPerTrade ??
            prev.sizing.fixedLot
        ),
      },
    }));
  }, [hasValidStrategyId, strategyId, webhookTokenResponse, primaryPlan]);

  useEffect(() => {
    const schedule = scheduleResponse?.data;
    if (!schedule) return;

    setScheduleEnabled(Boolean(schedule.isEnabled));
    setTimezone(schedule.timezone || "Asia/Kolkata");
    setWindows(normalizeWindows(schedule.windows));
  }, [scheduleResponse]);

  const enabledWindowCount = useMemo(() => {
    return windows.filter((item) => item.isEnabled).length;
  }, [windows]);

  const isPageLoading =
    isPlansLoading ||
    isPlansFetching ||
    isWebhookTokenLoading ||
    isWebhookTokenFetching ||
    isScheduleLoading ||
    isScheduleFetching;

  const isMutating = isEnabling || isDisabling || isRotatingToken;

  const updateWebhookField = <K extends keyof WebhookSettings>(
    field: K,
    value: WebhookSettings[K]
  ) => {
    setSettings((prev) => ({
      ...prev,
      webhook: {
        ...prev.webhook,
        [field]: value,
      },
    }));
  };

  const updateRiskField = <K extends keyof RiskSettings>(
    field: K,
    value: RiskSettings[K]
  ) => {
    setSettings((prev) => ({
      ...prev,
      risk: {
        ...prev.risk,
        [field]: value,
      },
    }));
  };

  const updateSizingField = <K extends keyof SizingSettings>(
    field: K,
    value: SizingSettings[K]
  ) => {
    setSettings((prev) => ({
      ...prev,
      sizing: {
        ...prev.sizing,
        [field]: value,
      },
    }));
  };

  const copyText = async (type: "url" | "secret", text: string) => {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(null), 1200);

      toast.fire({
        icon: "success",
        title: type === "url" ? "Webhook URL copied" : "Secret copied",
      });
    } catch {
      Swal.fire({
        ...swalDark,
        title: "Unable to copy",
        icon: "error",
        confirmButtonColor: "#ef4444",
      });
    }
  };

  const handleRotateSecret = async () => {
    if (!primaryPlanId) {
      Swal.fire({
        ...swalDark,
        title: "No plan found",
        text: "No linked plan found for this strategy.",
        icon: "warning",
        confirmButtonColor: "#f59e0b",
      });
      return;
    }

    const result = await Swal.fire({
      ...swalDark,
      title: "Rotate webhook token?",
      text: "Existing webhook integrations using the old token may stop working.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Rotate",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#10b981",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await rotateWebhookToken(primaryPlanId).unwrap();
      const token = getTokenFromResponse(response);

      if (token) {
        updateWebhookField("secret", token);
      }

      await refetchWebhookToken();

      toast.fire({
        icon: "success",
        title: "Webhook token rotated",
      });
    } catch (error: any) {
      Swal.fire({
        ...swalDark,
        title: "Failed",
        text:
          error?.data?.message ||
          error?.message ||
          "Failed to rotate webhook token.",
        icon: "error",
        confirmButtonColor: "#ef4444",
      });
    }
  };

  const handleToggleStrategy = async () => {
    if (!hasValidStrategyId) {
      Swal.fire({
        ...swalDark,
        title: "Invalid strategy id",
        icon: "error",
        confirmButtonColor: "#ef4444",
      });
      return;
    }

    const nextAction = isStrategyEnabled ? "disable" : "enable";

    const result = await Swal.fire({
      ...swalDark,
      title:
        nextAction === "enable"
          ? `Enable ${strategyName}?`
          : `Disable ${strategyName}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText:
        nextAction === "enable" ? "Enable Strategy" : "Disable Strategy",
      cancelButtonText: "Cancel",
      confirmButtonColor: nextAction === "enable" ? "#10b981" : "#f59e0b",
    });

    if (!result.isConfirmed) return;

    try {
      if (nextAction === "enable") {
        await enableStrategy(strategyId).unwrap();
      } else {
        await disableStrategy(strategyId).unwrap();
      }

      toast.fire({
        icon: "success",
        title:
          nextAction === "enable"
            ? "Strategy enabled"
            : "Strategy disabled",
      });

      refetchPlans();
    } catch (error: any) {
      Swal.fire({
        ...swalDark,
        title: "Failed",
        text:
          error?.data?.message ||
          error?.message ||
          `Failed to ${nextAction} strategy.`,
        icon: "error",
        confirmButtonColor: "#ef4444",
      });
    }
  };

  const openAddWindowModal = () => {
    setWindowForm({
      ...defaultWindowForm,
      id: makeWindowId("no_trade_window"),
      label: "No-trade window",
      startTime: "17:00",
      endTime: "19:00",
      daysOfWeek: sortDays([1, 2, 3, 4, 5]),
      isEnabled: true,
    });

    setEditWindowIndex(null);
    setWindowModalOpen(true);
  };

  const openEditWindowModal = (item: StrategyTradeScheduleWindow) => {
    const index = windows.findIndex((windowItem) => windowItem.id === item.id);

    setWindowForm({
      id: item.id,
      label: item.label || "",
      daysOfWeek: sortDays(item.daysOfWeek),
      startTime: item.startTime,
      endTime: item.endTime,
      isEnabled: item.isEnabled,
    });

    setEditWindowIndex(index >= 0 ? index : null);
    setWindowModalOpen(true);
  };

  const closeWindowModal = () => {
    if (isScheduleSaving) return;

    setWindowModalOpen(false);
    setEditWindowIndex(null);
    setWindowForm(defaultWindowForm);
  };

  const updateWindowForm = <K extends keyof WindowFormState>(
    field: K,
    value: WindowFormState[K]
  ) => {
    setWindowForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const toggleWindowDay = (day: DayOfWeek) => {
    setWindowForm((prev) => {
      const exists = prev.daysOfWeek.includes(day);

      return {
        ...prev,
        daysOfWeek: exists
          ? sortDays(prev.daysOfWeek.filter((item) => item !== day))
          : sortDays([...prev.daysOfWeek, day]),
      };
    });
  };

  const submitSchedule = async (
    nextWindows: StrategyTradeScheduleWindow[],
    nextScheduleEnabled = scheduleEnabled,
    nextTimezone = timezone,
    successText = "No-trade time updated."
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
        isEnabled: nextScheduleEnabled,
        timezone: nextTimezone.trim(),
        windows: nextWindows,
      }).unwrap();

      setScheduleEnabled(nextScheduleEnabled);
      setTimezone(nextTimezone.trim());
      setWindows(nextWindows);

      toast.fire({
        icon: "success",
        title: successText,
      });

      refetchSchedule();
      return true;
    } catch (error: any) {
      await Swal.fire({
        ...swalDark,
        title: "Failed",
        text:
          error?.data?.message ||
          error?.message ||
          "Unable to update no-trade time.",
        icon: "error",
        confirmButtonColor: "#ef4444",
      });

      return false;
    }
  };

  const saveWindow = async () => {
    const validationError = validateWindowForm(
      windowForm,
      windows,
      editWindowIndex
    );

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

    const apiWindow = toApiWindow(windowForm);

    const nextWindows =
      editWindowIndex === null
        ? [...windows, apiWindow]
        : windows.map((item, index) =>
            index === editWindowIndex ? apiWindow : item
          );

    const result = await Swal.fire({
      ...swalDark,
      title:
        editWindowIndex === null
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
        editWindowIndex === null ? "Add Time Window" : "Update Time Window",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#10b981",
    });

    if (!result.isConfirmed) return;

    const saved = await submitSchedule(
      nextWindows,
      true,
      timezone,
      editWindowIndex === null
        ? "No-trade time added."
        : "No-trade time updated."
    );

    if (saved) closeWindowModal();
  };

  const toggleWindowStatus = async (item: StrategyTradeScheduleWindow) => {
    const nextEnabled = !item.isEnabled;

    const result = await Swal.fire({
      ...swalDark,
      title: nextEnabled
        ? "Enable this no-trade time?"
        : "Disable this no-trade time?",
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
      scheduleEnabled,
      timezone,
      nextEnabled ? "No-trade time enabled." : "No-trade time disabled."
    );
  };

  const deleteWindow = async (item: StrategyTradeScheduleWindow) => {
    const result = await Swal.fire({
      ...swalDark,
      title: "Remove no-trade time?",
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

    await submitSchedule(nextWindows, scheduleEnabled, timezone, "No-trade time removed.");
  };

  const saveGlobalScheduleSettings = async () => {
    const result = await Swal.fire({
      ...swalDark,
      title: "Save no-trade settings?",
      html: `
        <div style="text-align:left">
          <p><b>Schedule:</b> ${scheduleEnabled ? "Enabled" : "Disabled"}</p>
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
      scheduleEnabled,
      timezone,
      "No-trade settings saved."
    );
  };

  const saveDraftOnly = () => {
    localStorage.setItem(
      `strategy-settings-draft:${strategyId}`,
      JSON.stringify(settings)
    );

    toast.fire({
      icon: "info",
      title: "Draft saved locally",
    });
  };

  const resetAll = () => {
    setSettings(defaultSettings);

    toast.fire({
      icon: "info",
      title: "Draft settings reset",
    });
  };

  if (!hasValidStrategyId) {
    return (
      <div className="space-y-4">
        <p className="text-rose-300">Invalid strategy id.</p>

        <Link
          to="/admin/strategies"
          className="inline-flex items-center gap-2 text-sm px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 hover:border-emerald-400 hover:text-emerald-300 transition"
        >
          <ArrowLeft size={16} />
          Back to Strategies
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to={`/admin/strategies/${strategyId}`}
        className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-200 text-sm"
      >
        <ArrowLeft size={16} />
        Back to Strategy
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100 flex items-center gap-2">
            <Settings2 size={20} className="text-emerald-400" />
            Strategy Settings
          </h2>

          <p className="text-slate-400 text-sm mt-1">
            {strategyName} • Strategy ID: {strategyId}
          </p>

          {primaryPlanId && (
            <p className="text-xs text-slate-500 mt-1">
              Primary Plan ID: {primaryPlanId}
            </p>
          )}
        </div>

        <button
          onClick={handleToggleStrategy}
          disabled={isMutating || isPageLoading}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
            isStrategyEnabled
              ? "bg-yellow-500/20 border border-yellow-400/30 text-yellow-300 hover:bg-yellow-500/30"
              : "bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/30"
          }`}
        >
          {isStrategyEnabled ? (
            <>
              <PowerOff size={16} />
              Disable Strategy
            </>
          ) : (
            <>
              <Power size={16} />
              Enable Strategy
            </>
          )}
        </button>
      </div>

      {isPageLoading && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-3 text-sm text-slate-400">
          Loading strategy settings...
        </div>
      )}

      {!isPageLoading && relatedPlans.length === 0 && (
        <div className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-300 flex items-start gap-2">
          <Info size={16} className="mt-0.5" />
          <span>No subscription plan found for this strategy ID.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* WEBHOOK */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 space-y-5">
          <h3 className="text-lg font-semibold text-slate-200">
            TradingView Webhook
          </h3>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.webhook.enabled}
              onChange={(e) => updateWebhookField("enabled", e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-900"
            />
            <span className="text-slate-300 text-sm">Enable Webhooks</span>
          </label>

          <div>
            <label className="text-xs text-slate-400">Webhook URL</label>

            <div className="flex items-center gap-2 mt-1">
              <input
                value={settings.webhook.url}
                onChange={(e) => updateWebhookField("url", e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm"
              />

              <button
                onClick={() => copyText("url", settings.webhook.url)}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
              >
                {copied === "url" ? (
                  <Check size={16} className="text-emerald-400" />
                ) : (
                  <Copy size={16} className="text-slate-300" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400">Webhook Token / Secret</label>

            <div className="flex items-center gap-2 mt-1">
              <input
                value={settings.webhook.secret}
                onChange={(e) => updateWebhookField("secret", e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 outline-none text-sm"
              />

              <button
                onClick={() => copyText("secret", settings.webhook.secret)}
                disabled={!settings.webhook.secret}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50"
              >
                {copied === "secret" ? (
                  <Check size={16} className="text-emerald-400" />
                ) : (
                  <Copy size={16} className="text-slate-300" />
                )}
              </button>

              <button
                onClick={handleRotateSecret}
                disabled={!primaryPlanId || isRotatingToken}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50"
              >
                <RefreshCcw
                  size={16}
                  className={`text-slate-300 ${
                    isRotatingToken ? "animate-spin" : ""
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* RISK */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-start gap-2">
            <ShieldAlert size={18} className="text-yellow-300 mt-1" />

            <div>
              <h3 className="text-lg font-semibold text-slate-200">
                Risk Management
              </h3>

              <p className="text-xs text-yellow-300/80 mt-1">
                Draft-only until backend save API is available.
              </p>
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400">Max Trades Per Day</label>

            <input
              type="number"
              value={settings.risk.maxTradesPerDay}
              onChange={(e) =>
                updateRiskField("maxTradesPerDay", Number(e.target.value))
              }
              className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 mt-1 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">Max Loss Per Day (%)</label>

            <input
              type="number"
              value={settings.risk.maxLossPerDay}
              onChange={(e) =>
                updateRiskField("maxLossPerDay", Number(e.target.value))
              }
              className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 mt-1 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400">Default SL (%)</label>

              <input
                type="number"
                value={settings.risk.defaultSL}
                onChange={(e) =>
                  updateRiskField("defaultSL", Number(e.target.value))
                }
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 mt-1 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400">Default TP (%)</label>

              <input
                type="number"
                value={settings.risk.defaultTP}
                onChange={(e) =>
                  updateRiskField("defaultTP", Number(e.target.value))
                }
                className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 mt-1 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* NO-TRADE TIME SETTINGS INSIDE STRATEGY SETTINGS */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 shadow-xl overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
              <ShieldOff size={20} className="text-emerald-400" />
              No-Trade Time Settings
            </h3>

            <p className="text-xs text-slate-400 mt-1">
              Add time windows where this strategy should not execute trades.
            </p>
          </div>

          <button
            onClick={openAddWindowModal}
            disabled={isScheduleSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            <Plus size={16} />
            Add No-Trade Time
          </button>
        </div>

        <div className="p-5 space-y-5">
          {isScheduleError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
              Failed to load no-trade time settings.
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
              <label className="text-xs text-slate-400">Schedule Status</label>

              <button
                onClick={() => setScheduleEnabled((prev) => !prev)}
                className={`mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold border ${
                  scheduleEnabled
                    ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                    : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                {scheduleEnabled ? <Power size={16} /> : <PowerOff size={16} />}
                {scheduleEnabled ? "Enabled" : "Disabled"}
              </button>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
              <label className="text-xs text-slate-400">Timezone</label>

              <input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="Asia/Kolkata"
                className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400"
              />
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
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

            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
              <button
                onClick={saveGlobalScheduleSettings}
                disabled={isScheduleSaving}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                <Save size={16} />
                Save No-Trade Settings
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="min-w-full text-sm text-slate-300">
              <thead className="bg-slate-900/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3 text-left">Window</th>
                  <th className="px-4 py-3 text-left">Days</th>
                  <th className="px-4 py-3 text-left">No Trades From</th>
                  <th className="px-4 py-3 text-left">No Trades Until</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>

              <tbody>
                {windows.length === 0 && !isScheduleLoading && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center">
                      <div className="text-slate-500">
                        No no-trade time windows found.
                      </div>

                      <button
                        onClick={openAddWindowModal}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
                      >
                        <Plus size={16} />
                        Add First No-Trade Time
                      </button>
                    </td>
                  </tr>
                )}

                {windows.map((item) => (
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
                          onClick={() => openEditWindowModal(item)}
                          disabled={isScheduleSaving}
                          className="p-2 rounded-lg bg-slate-800 border border-slate-700 hover:border-yellow-400 hover:text-yellow-300 disabled:opacity-60"
                          title="Edit no-trade time"
                        >
                          <Edit2 size={16} />
                        </button>

                        <button
                          onClick={() => toggleWindowStatus(item)}
                          disabled={isScheduleSaving}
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
                          disabled={isScheduleSaving}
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

          {scheduleResponse?.data?.updatedAt && (
            <p className="text-xs text-slate-500">
              Last updated:{" "}
              {new Date(scheduleResponse.data.updatedAt).toLocaleString()}
            </p>
          )}
        </div>
      </div>

      {/* POSITION SIZING */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 space-y-5">
        <h3 className="text-lg font-semibold text-slate-200">
          Position Sizing
        </h3>

        <p className="text-xs text-yellow-300/80">
          Draft-only until backend save API is available.
        </p>

        <div>
          <label className="text-xs text-slate-400">Mode</label>

          <select
            value={settings.sizing.mode}
            onChange={(e) =>
              updateSizingField("mode", e.target.value as SizingSettings["mode"])
            }
            className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 text-sm mt-1"
          >
            <option value="fixed">Fixed Lot</option>
            <option value="percent">Percent of Balance</option>
            <option value="atr">ATR Based</option>
          </select>
        </div>

        {settings.sizing.mode === "fixed" && (
          <div>
            <label className="text-xs text-slate-400">Fixed Lot Size</label>

            <input
              type="number"
              value={settings.sizing.fixedLot}
              onChange={(e) =>
                updateSizingField("fixedLot", Number(e.target.value))
              }
              className="w-full bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg text-slate-200 text-sm mt-1"
            />
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <button
          onClick={resetAll}
          className="px-4 py-2 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600"
        >
          Reset Draft
        </button>

        <button
          onClick={saveDraftOnly}
          className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400"
        >
          Save Draft
        </button>
      </div>

      {/* ADD / EDIT NO-TRADE TIME MODAL */}
      {windowModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <h3 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Clock size={18} className="text-emerald-400" />
                {editWindowIndex === null
                  ? "Add No-Trade Time Window"
                  : "Edit No-Trade Time Window"}
              </h3>

              <button
                onClick={closeWindowModal}
                disabled={isScheduleSaving}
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
                    value={windowForm.id}
                    onChange={(e) => updateWindowForm("id", e.target.value)}
                    placeholder="evening_block"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400">Label</label>

                  <input
                    value={windowForm.label}
                    onChange={(e) => updateWindowForm("label", e.target.value)}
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
                    value={windowForm.startTime}
                    onChange={(e) =>
                      updateWindowForm("startTime", e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400">
                    No Trades Until
                  </label>

                  <input
                    type="time"
                    value={windowForm.endTime}
                    onChange={(e) =>
                      updateWindowForm("endTime", e.target.value)
                    }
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
                    const selected = windowForm.daysOfWeek.includes(day.value);

                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleWindowDay(day.value)}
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
                  checked={windowForm.isEnabled}
                  onChange={(e) =>
                    updateWindowForm("isEnabled", e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900"
                />
                Enable this no-trade time window
              </label>

              <div className="rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-300">
                Trades will be prevented from{" "}
                <span className="text-emerald-300 font-semibold">
                  {windowForm.startTime}
                </span>{" "}
                until{" "}
                <span className="text-emerald-300 font-semibold">
                  {windowForm.endTime}
                </span>{" "}
                on selected days.
              </div>

              {isOvernightWindow(windowForm.startTime, windowForm.endTime) && (
                <div className="rounded-xl border border-purple-500/30 bg-purple-500/10 px-4 py-3 text-sm text-purple-300">
                  Overnight window detected. Example: {windowForm.startTime} today
                  to {windowForm.endTime} next day.
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-800 px-5 py-4">
              <button
                onClick={closeWindowModal}
                disabled={isScheduleSaving}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                onClick={saveWindow}
                disabled={isScheduleSaving}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {isScheduleSaving
                  ? "Saving..."
                  : editWindowIndex === null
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

export default StrategySettings;