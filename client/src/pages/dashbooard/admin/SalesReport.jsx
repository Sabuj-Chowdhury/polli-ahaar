import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import toast from "react-hot-toast";
import {
  FiAlertTriangle,
  FiBarChart2,
  FiCalendar,
  FiCheckCircle,
  FiDownload,
  FiFilter,
  FiImage,
  FiPackage,
  FiRefreshCw,
  FiRotateCcw,
  FiShoppingBag,
  FiTrendingUp,
  FiUsers,
  FiXCircle,
} from "react-icons/fi";
import SectionTitle from "../../../components/sectionTitle/SectionTitle";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import { formatNumber, formatTaka } from "../../../utils/format";
import { CATEGORY_OPTIONS } from "../../../utils/productOptions";
import {
  ORDER_STATUSES,
  STATUS_COLORS,
  STATUS_LABELS,
} from "../../../utils/orderStatus";

const BRAND = {
  forest: "#14532D",
  gold: "#D99A1A",
  leaf: "#16A34A",
  cream: "#FAF6EC",
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const FALLBACK_STATUS_ORDER = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
];

const FALLBACK_STATUS_LABELS = {
  pending: "পেন্ডিং",
  processing: "প্রসেস হচ্ছে",
  shipped: "শিপড",
  delivered: "ডেলিভার্ড",
  completed: "সম্পন্ন",
  cancelled: "বাতিল",
};

const FALLBACK_STATUS_COLORS = {
  pending: "#D99A1A",
  processing: "#0EA5E9",
  shipped: "#6366F1",
  delivered: "#16A34A",
  completed: "#14532D",
  cancelled: "#DC2626",
};

const CATEGORY_LABELS = Object.fromEntries(
  CATEGORY_OPTIONS.map((option) => [
    String(option.value).toLowerCase(),
    option.label,
  ])
);

const getCategoryLabel = (category) => {
  const raw = String(category ?? "").trim();
  if (!raw) return "—";
  return CATEGORY_LABELS[raw.toLowerCase()] || raw;
};

const toNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

const normalizeStatus = (status) => String(status || "").toLowerCase();

const getStatusLabel = (status) => {
  const key = normalizeStatus(status);
  if (!key) return "—";
  const map = STATUS_LABELS || {};
  return (
    map[key] || map[key.toUpperCase()] || FALLBACK_STATUS_LABELS[key] || key
  );
};

const getStatusColor = (status, index = 0) => {
  const key = normalizeStatus(status);
  if (Array.isArray(STATUS_COLORS)) {
    return (
      STATUS_COLORS[index % STATUS_COLORS.length] ||
      FALLBACK_STATUS_COLORS[key] ||
      BRAND.forest
    );
  }
  return (
    STATUS_COLORS?.[key] ||
    STATUS_COLORS?.[key.toUpperCase()] ||
    FALLBACK_STATUS_COLORS[key] ||
    BRAND.forest
  );
};

const parseDateSafe = (value) => {
  if (!value) return null;
  const raw = String(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (match) {
    const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatDateBn = (value, options = { month: "short", day: "numeric" }) => {
  const d = parseDateSafe(value);
  if (!d) return String(value ?? "—");
  try {
    return d.toLocaleDateString("bn-BD", options);
  } catch {
    return String(value ?? "—");
  }
};

const formatFullDateBn = (value) => {
  const d = parseDateSafe(value);
  if (!d) return String(value ?? "—");
  try {
    return d.toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return String(value ?? "—");
  }
};

const formatMonthLabel = (entry) => {
  const ym = String(entry?.ym ?? "");
  const match = /^(\d{4})-(\d{1,2})/.exec(ym);
  let year = match ? Number(match[1]) : Number(entry?.year);
  let month = match ? Number(match[2]) : Number(entry?.month);

  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return ym || "—";
  }
  try {
    const d = new Date(year, month - 1, 1);
    if (Number.isNaN(d.getTime())) return `${month}/${year}`;
    const monthName = d.toLocaleDateString("bn-BD", { month: "short" });
    return `${monthName} ’${String(year).slice(-2)}`;
  } catch {
    return `${month}/${year}`;
  }
};

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid rgba(20, 83, 45, 0.15)",
  backgroundColor: "#ffffff",
  fontSize: 12,
  color: BRAND.forest,
  boxShadow: "0 8px 24px rgba(20, 83, 45, 0.12)",
};

const inputClass =
  "w-full rounded-xl border border-[#14532D]/15 bg-white px-3 py-2 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25";
const labelClass = "mb-1 block text-xs font-medium text-[#14532D]/60";

/* ---------- CSV export helpers ---------- */

const csvEscape = (value) => {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const buildCsv = (report) => {
  const summary = report?.summary || {};
  const range = report?.range || {};
  const statusBreakdown = Array.isArray(report?.statusBreakdown)
    ? report.statusBreakdown
    : [];
  const salesByDay = Array.isArray(report?.salesByDay)
    ? report.salesByDay
    : [];
  const salesByMonth = Array.isArray(report?.salesByMonth)
    ? report.salesByMonth
    : [];
  const topProducts = Array.isArray(report?.topProducts)
    ? report.topProducts
    : [];
  const topCategories = Array.isArray(report?.topCategories)
    ? report.topCategories
    : [];
  const topCustomers = Array.isArray(report?.topCustomers)
    ? report.topCustomers
    : [];

  const rows = [];
  rows.push(["আদি স্বাদ — সেলস রিপোর্ট"]);
  rows.push([
    "সময়কাল",
    range.from ? `${range.from}${range.to ? ` — ${range.to}` : ""}` : "সব সময়",
  ]);
  rows.push([]);

  rows.push(["সারসংক্ষেপ"]);
  rows.push(["নির্দেশক", "মান"]);
  rows.push(["মোট বিক্রয় (৳)", toNumber(summary.totalRevenue)]);
  rows.push(["নিশ্চিত/কার্যকর অর্ডার", toNumber(summary.paidOrders)]);
  rows.push(["মোট অর্ডার", toNumber(summary.totalOrders)]);
  rows.push(["বিক্রীত পণ্য (ইউনিট)", toNumber(summary.totalItemsSold)]);
  rows.push(["গড় অর্ডার মূল্য (৳)", toNumber(summary.avgOrderValue)]);
  rows.push(["বাতিল অর্ডার", toNumber(summary.cancelledOrders)]);
  rows.push(["মোট গ্রাহক", toNumber(summary.totalCustomers)]);
  rows.push([]);

  if (statusBreakdown.length) {
    rows.push(["অর্ডার স্ট্যাটাস"]);
    rows.push(["স্ট্যাটাস", "সংখ্যা"]);
    statusBreakdown.forEach((item) => {
      rows.push([
        getStatusLabel(item?.status),
        toNumber(item?.count),
      ]);
    });
    rows.push([]);
  }

  rows.push(["দৈনিক বিক্রয়"]);
  rows.push(["তারিখ", "অর্ডার", "আয় (৳)"]);
  salesByDay.forEach((item) => {
    rows.push([
      item?.date || "",
      toNumber(item?.orders),
      toNumber(item?.revenue),
    ]);
  });
  rows.push([]);

  rows.push(["মাসিক বিক্রয়"]);
  rows.push(["মাস", "অর্ডার", "আয় (৳)"]);
  salesByMonth.forEach((item) => {
    rows.push([
      item?.ym || `${item?.year ?? ""}-${item?.month ?? ""}`,
      toNumber(item?.orders),
      toNumber(item?.revenue),
    ]);
  });
  rows.push([]);

  rows.push(["শীর্ষ পণ্য"]);
  rows.push(["নাম", "ক্যাটাগরি", "পরিমাণ", "আয় (৳)"]);
  topProducts.forEach((item) => {
    rows.push([
      item?.name || "",
      getCategoryLabel(item?.category),
      toNumber(item?.qty),
      toNumber(item?.revenue),
    ]);
  });
  rows.push([]);

  rows.push(["শীর্ষ ক্যাটাগরি"]);
  rows.push(["ক্যাটাগরি", "পরিমাণ", "আয় (৳)"]);
  topCategories.forEach((item) => {
    rows.push([
      getCategoryLabel(item?.category),
      toNumber(item?.qty),
      toNumber(item?.revenue),
    ]);
  });
  rows.push([]);

  rows.push(["শীর্ষ গ্রাহক"]);
  rows.push(["গ্রাহক", "অর্ডার", "আয় (৳)"]);
  topCustomers.forEach((item) => {
    rows.push([
      item?._id || "",
      toNumber(item?.orders),
      toNumber(item?.revenue),
    ]);
  });

  return rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
};

/* ---------- Page ---------- */

const SalesReport = () => {
  const axiosSecure = useAxiosSecure();

  const [draft, setDraft] = useState({ from: "", to: "" });
  const [applied, setApplied] = useState({ from: "", to: "" });
  const [dateError, setDateError] = useState("");

  const params = useMemo(() => {
    const p = {};
    if (applied.from) p.from = applied.from;
    if (applied.to) p.to = applied.to;
    return p;
  }, [applied]);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ["admin-sales-report", params],
    queryFn: async () => {
      const { data: res } = await axiosSecure.get("/admin/sales-report", {
        params,
      });
      return res;
    },
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 0,
    retry: 1,
  });

  const summary = data?.summary || {};

  const salesByDay = useMemo(
    () =>
      (Array.isArray(data?.salesByDay) ? data.salesByDay : []).map((d) => ({
        ...d,
        dateLabel: formatDateBn(d?.date),
        fullDateLabel: formatFullDateBn(d?.date),
        revenue: toNumber(d?.revenue),
        orders: toNumber(d?.orders),
      })),
    [data?.salesByDay]
  );

  const salesByMonth = useMemo(
    () =>
      (Array.isArray(data?.salesByMonth) ? data.salesByMonth : []).map((m) => ({
        ...m,
        monthLabel: formatMonthLabel(m),
        revenue: toNumber(m?.revenue),
        orders: toNumber(m?.orders),
      })),
    [data?.salesByMonth]
  );

  const statusBreakdown = useMemo(
    () =>
      Array.isArray(data?.statusBreakdown) ? data.statusBreakdown : [],
    [data?.statusBreakdown]
  );

  const pieData = useMemo(() => {
    const map = {};
    statusBreakdown.forEach((item) => {
      const key = normalizeStatus(item?.status);
      if (!key) return;
      map[key] = (map[key] || 0) + toNumber(item?.count);
    });
    const knownOrder =
      Array.isArray(ORDER_STATUSES) && ORDER_STATUSES.length
        ? ORDER_STATUSES.map((s) => normalizeStatus(s))
        : FALLBACK_STATUS_ORDER;
    const keys = [...new Set([...knownOrder, ...Object.keys(map)])];
    return keys
      .map((key) => ({
        status: key,
        label: getStatusLabel(key),
        count: map[key] || 0,
      }))
      .filter((entry) => entry.count > 0);
  }, [statusBreakdown]);

  const topProducts = Array.isArray(data?.topProducts) ? data.topProducts : [];
  const topCategories = Array.isArray(data?.topCategories)
    ? data.topCategories
    : [];
  const topCustomers = Array.isArray(data?.topCustomers)
    ? data.topCustomers
    : [];

  const hasDailyData =
    salesByDay.length > 0 &&
    salesByDay.some((d) => d.revenue > 0 || d.orders > 0);
  const hasMonthlyData =
    salesByMonth.length > 0 &&
    salesByMonth.some((m) => m.revenue > 0 || m.orders > 0);

  const showInitialLoading = isLoading && !data;
  const isRefreshing = isFetching && !!data;
  const errorMessage =
    error?.response?.data?.message || error?.message || "ত্রুটি";

  const activeFrom = data?.range?.from || applied.from;
  const activeTo = data?.range?.to || applied.to;
  const rangeText =
    activeFrom || activeTo
      ? `নির্বাচিত সময়কাল: ${
          activeFrom ? formatFullDateBn(activeFrom) : "শুরু"
        } — ${activeTo ? formatFullDateBn(activeTo) : "আজ"}`
      : "সব সময়ের সারসংক্ষেপ • দৈনিক চার্ট: শেষ ৩০ দিন • মাসিক চার্ট: শেষ ১২ মাস";

  const handleApply = (e) => {
    e?.preventDefault?.();
    const from = draft.from;
    const to = draft.to;

    if (from && !DATE_RE.test(from)) {
      const msg = "শুরুর তারিখ সঠিকভাবে নির্বাচন করুন।";
      setDateError(msg);
      toast.error(msg);
      return;
    }
    if (to && !DATE_RE.test(to)) {
      const msg = "শেষ তারিখ সঠিকভাবে নির্বাচন করুন।";
      setDateError(msg);
      toast.error(msg);
      return;
    }
    if (from && to && from > to) {
      const msg = "শুরুর তারিখ শেষ তারিখের পরে হতে পারবে না।";
      setDateError(msg);
      toast.error(msg);
      return;
    }

    setDateError("");
    if (from === applied.from && to === applied.to) {
      refetch();
    } else {
      setApplied({ from, to });
    }
  };

  const handleReset = () => {
    setDateError("");
    setDraft({ from: "", to: "" });
    if (applied.from || applied.to) {
      setApplied({ from: "", to: "" });
    } else {
      refetch();
    }
  };

  const handleDownloadCsv = () => {
    if (!data) {
      toast.error("ডাউনলোড করার জন্য কোনো রিপোর্ট নেই।");
      return;
    }
    try {
      const csv = buildCsv(data);
      const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const fromPart = data?.range?.from || applied.from || "all";
      const toPart = data?.range?.to || applied.to || "all";
      const link = document.createElement("a");
      link.href = url;
      link.download = `sales-report_${fromPart}_${toPart}.csv`;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("CSV রিপোর্ট ডাউনলোড হচ্ছে।");
    } catch {
      toast.error("CSV রিপোর্ট তৈরি করা যায়নি।");
    }
  };

  const kpiCards = [
    {
      title: "মোট বিক্রয়",
      value: formatTaka(summary.totalRevenue),
      icon: <FiTrendingUp size={18} />,
      accent: BRAND.forest,
      highlight: true,
    },
    {
      title: "নিশ্চিত অর্ডার",
      value: formatNumber(summary.paidOrders),
      icon: <FiCheckCircle size={18} />,
      accent: BRAND.leaf,
    },
    {
      title: "মোট অর্ডার",
      value: formatNumber(summary.totalOrders),
      icon: <FiShoppingBag size={18} />,
      accent: BRAND.gold,
    },
    {
      title: "বিক্রীত পণ্য (ইউনিট)",
      value: formatNumber(summary.totalItemsSold),
      icon: <FiPackage size={18} />,
      accent: "#2563EB",
    },
    {
      title: "গড় অর্ডার মূল্য",
      value: formatTaka(summary.avgOrderValue),
      icon: <FiBarChart2 size={18} />,
      accent: "#7C3AED",
    },
    {
      title: "বাতিল অর্ডার",
      value: formatNumber(summary.cancelledOrders),
      icon: <FiXCircle size={18} />,
      accent: "#DC2626",
    },
    {
      title: "মোট গ্রাহক",
      value: formatNumber(summary.totalCustomers),
      icon: <FiUsers size={18} />,
      accent: "#0F766E",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl">
      <SectionTitle
        heading="সেলস রিপোর্ট"
        subtitle="নির্বাচিত সময়ের বিক্রয়, আয়, অর্ডার স্ট্যাটাস ও শীর্ষ পণ্য-গ্রাহকের বিশ্লেষণ দেখুন এবং CSV-তে ডাউনলোড করুন।"
      />

      {/* Filter bar */}
      <div className="mb-4 rounded-2xl border border-[#14532D]/10 bg-white p-4 shadow-sm">
        <form
          onSubmit={handleApply}
          className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end"
          noValidate
        >
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-md">
            <div>
              <label htmlFor="sales-from" className={labelClass}>
                শুরুর তারিখ
              </label>
              <input
                id="sales-from"
                type="date"
                value={draft.from}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, from: e.target.value }));
                  if (dateError) setDateError("");
                }}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="sales-to" className={labelClass}>
                শেষ তারিখ
              </label>
              <input
                id="sales-to"
                type="date"
                value={draft.to}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, to: e.target.value }));
                  if (dateError) setDateError("");
                }}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] focus-visible:ring-offset-1 sm:flex-none"
            >
              <FiFilter size={15} aria-hidden="true" />
              রিপোর্ট দেখুন
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] sm:flex-none"
            >
              <FiRotateCcw size={15} aria-hidden="true" />
              রিসেট
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-2 lg:ml-auto">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              aria-busy={isFetching}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#14532D]/20 bg-white px-3.5 py-2 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] sm:flex-none"
            >
              <FiRefreshCw
                size={15}
                aria-hidden="true"
                className={isFetching ? "animate-spin" : ""}
              />
              {isFetching ? "রিফ্রেশ হচ্ছে…" : "রিফ্রেশ"}
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={!data}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D99A1A]/50 bg-[#D99A1A]/10 px-3.5 py-2 text-sm font-medium text-[#7a5608] transition hover:bg-[#D99A1A]/20 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] sm:flex-none"
            >
              <FiDownload size={15} aria-hidden="true" />
              CSV ডাউনলোড
            </button>
          </div>
        </form>

        {dateError && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {dateError}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#14532D]/10 pt-3 text-xs text-[#14532D]/65">
          <span className="inline-flex items-start gap-1.5">
            <FiCalendar
              size={14}
              aria-hidden="true"
              className="mt-0.5 shrink-0"
            />
            <span>{rangeText}</span>
          </span>
          {isRefreshing && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14532D]/5 px-2.5 py-1 font-medium text-[#14532D]">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-[#14532D]/30 border-t-[#14532D]"
              />
              আপডেট হচ্ছে…
            </span>
          )}
        </div>
      </div>

      {/* Error (no data yet) */}
      {isError && !data && (
        <div
          role="alert"
          className="mb-6 flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>সেলস রিপোর্ট লোড করা যায়নি — {errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
          >
            <FiRefreshCw size={15} aria-hidden="true" />
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {/* Stale error banner while keeping previous data visible */}
      {isError && data && (
        <div
          role="alert"
          className="mb-4 flex flex-col items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>সর্বশেষ ডেটা দেখানো হচ্ছে — রিফ্রেশ ব্যর্থ হয়েছে।</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-lg border border-amber-300 px-3 py-1.5 font-medium hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {/* Initial skeleton */}
      {showInitialLoading && (
        <div aria-busy="true" aria-label="সেলস রিপোর্ট লোড হচ্ছে">
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-7">
            {[...Array(7)].map((_, i) => (
              <div
                key={i}
                className="h-24 overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white"
              >
                <div className="h-full animate-pulse bg-[#14532D]/5" />
              </div>
            ))}
          </div>
          <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-80 overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white lg:col-span-2">
              <div className="h-full animate-pulse bg-[#14532D]/5" />
            </div>
            {[...Array(2)].map((_, i) => (
              <div
                key={i}
                className="h-80 overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white"
              >
                <div className="h-full animate-pulse bg-[#14532D]/5" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {[...Array(2)].map((_, i) => (
              <div
                key={i}
                className="h-64 overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white"
              >
                <div className="h-full animate-pulse bg-[#14532D]/5" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!!data && (
        <div
          className={
            isRefreshing
              ? "opacity-70 transition-opacity duration-200"
              : "transition-opacity duration-200"
          }
        >
          {/* KPI Cards */}
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-7">
            {kpiCards.map((card) => (
              <KpiCard key={card.title} {...card} />
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Daily revenue + orders */}
            <div className="lg:col-span-2">
              <ChartCard
                title="দৈনিক বিক্রয়"
                subtitle="দৈনিক আয় (৳) ও অর্ডার সংখ্যা"
                empty={!hasDailyData}
                emptyMessage="এই সময়ে কোনো ডেটা নেই"
              >
                <ResponsiveContainer width="100%" height={300}>
                  <ComposedChart
                    data={salesByDay}
                    margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient
                        id="salesRevenueFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor={BRAND.leaf}
                          stopOpacity={0.35}
                        />
                        <stop
                          offset="100%"
                          stopColor={BRAND.leaf}
                          stopOpacity={0.03}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(20, 83, 45, 0.12)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="dateLabel"
                      minTickGap={24}
                      interval="preserveStartEnd"
                      tickMargin={8}
                      tick={{ fontSize: 11, fill: BRAND.forest }}
                      stroke="rgba(20, 83, 45, 0.25)"
                    />
                    <YAxis
                      yAxisId="revenue"
                      width={64}
                      tick={{ fontSize: 11, fill: BRAND.forest }}
                      stroke="rgba(20, 83, 45, 0.25)"
                      tickFormatter={(v) => formatNumber(v)}
                    />
                    <YAxis
                      yAxisId="orders"
                      orientation="right"
                      width={40}
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: BRAND.forest }}
                      stroke="rgba(20, 83, 45, 0.25)"
                      tickFormatter={(v) => formatNumber(v)}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelFormatter={(label, payload) =>
                        payload?.[0]?.payload?.fullDateLabel || label
                      }
                      formatter={(value, name) => [
                        name === "আয়"
                          ? formatTaka(value)
                          : `${formatNumber(value)} টি`,
                        name,
                      ]}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      yAxisId="revenue"
                      type="monotone"
                      dataKey="revenue"
                      name="আয়"
                      stroke={BRAND.forest}
                      strokeWidth={2.5}
                      fill="url(#salesRevenueFill)"
                      activeDot={{ r: 4, fill: BRAND.gold, stroke: "#fff" }}
                    />
                    <Line
                      yAxisId="orders"
                      type="monotone"
                      dataKey="orders"
                      name="অর্ডার"
                      stroke={BRAND.gold}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, fill: BRAND.gold, stroke: "#fff" }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            {/* Monthly revenue */}
            <ChartCard
              title="মাসিক বিক্রয়"
              subtitle="মাসভিত্তিক মোট আয়"
              empty={!hasMonthlyData}
              emptyMessage="এই সময়ে কোনো ডেটা নেই"
            >
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={salesByMonth}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(20, 83, 45, 0.12)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="monthLabel"
                    minTickGap={16}
                    interval="preserveStartEnd"
                    tickMargin={8}
                    tick={{ fontSize: 11, fill: BRAND.forest }}
                    stroke="rgba(20, 83, 45, 0.25)"
                  />
                  <YAxis
                    width={64}
                    tick={{ fontSize: 11, fill: BRAND.forest }}
                    stroke="rgba(20, 83, 45, 0.25)"
                    tickFormatter={(v) => formatNumber(v)}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ fill: "rgba(20, 83, 45, 0.06)" }}
                    formatter={(value) => [formatTaka(value), "আয়"]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="revenue"
                    name="আয়"
                    fill={BRAND.gold}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={34}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Order status donut */}
            <ChartCard
              title="অর্ডার স্ট্যাটাস"
              subtitle="স্ট্যাটাস অনুযায়ী অর্ডার সংখ্যা"
              empty={pieData.length === 0}
              emptyMessage="এই সময়ে কোনো ডেটা নেই"
            >
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value, name) => [
                      `${formatNumber(value)} টি`,
                      name,
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
                  <Pie
                    data={pieData}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="45%"
                    innerRadius="46%"
                    outerRadius="72%"
                    paddingAngle={2}
                  >
                    {pieData.map((entry, i) => (
                      <Cell
                        key={entry.status}
                        fill={getStatusColor(entry.status, i)}
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Top products */}
          <div className="mt-6 overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-[#14532D]/10 px-4 py-3">
              <h3 className="hind-siliguri-semibold text-lg text-[#14532D]">
                শীর্ষ পণ্য
              </h3>
              <span className="rounded-full bg-[#D99A1A]/15 px-2.5 py-0.5 text-xs font-medium text-[#8a5f0a]">
                {formatNumber(topProducts.length)} টি
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] table-fixed text-left">
                <thead className="bg-[#FAF6EC]">
                  <tr>
                    <Th className="w-12">#</Th>
                    <Th className="w-16">ছবি</Th>
                    <Th>নাম</Th>
                    <Th className="w-32">ক্যাটাগরি</Th>
                    <Th className="w-24 text-right">পরিমাণ</Th>
                    <Th className="w-32 text-right">আয়</Th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((product, i) => (
                    <tr
                      key={product?.productId || `${product?.name}-${i}`}
                      className="border-t border-[#14532D]/10"
                    >
                      <Td className="w-12">{formatNumber(i + 1)}</Td>
                      <Td className="w-16">
                        <ProductThumb
                          src={product?.image}
                          name={product?.name}
                        />
                      </Td>
                      <Td
                        className="truncate font-medium text-[#14532D]"
                        title={product?.name || "—"}
                      >
                        {product?.name || "—"}
                      </Td>
                      <Td className="w-32 truncate">
                        <span title={getCategoryLabel(product?.category)}>
                          {getCategoryLabel(product?.category)}
                        </span>
                      </Td>
                      <Td className="w-24 text-right">
                        {formatNumber(product?.qty)}
                      </Td>
                      <Td className="w-32 text-right font-medium text-[#14532D]">
                        {formatTaka(product?.revenue)}
                      </Td>
                    </tr>
                  ))}
                  {topProducts.length === 0 && (
                    <tr>
                      <Td
                        className="py-8 text-center text-[#14532D]/50"
                        colSpan={6}
                      >
                        এই সময়ে কোনো পণ্য বিক্রি হয়নি।
                      </Td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top categories + Top customers */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Top Categories */}
            <div className="overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-[#14532D]/10 px-4 py-3">
                <h3 className="hind-siliguri-semibold text-lg text-[#14532D]">
                  শীর্ষ ক্যাটাগরি
                </h3>
                <span className="rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-medium text-[#14532D]">
                  {formatNumber(topCategories.length)} টি
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] table-fixed text-left">
                  <thead className="bg-[#FAF6EC]">
                    <tr>
                      <Th className="w-12">#</Th>
                      <Th>ক্যাটাগরি</Th>
                      <Th className="w-24 text-right">পরিমাণ</Th>
                      <Th className="w-32 text-right">আয়</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {topCategories.map((category, i) => (
                      <tr
                        key={category?.category || `${category?.category}-${i}`}
                        className="border-t border-[#14532D]/10"
                      >
                        <Td className="w-12">{formatNumber(i + 1)}</Td>
                        <Td
                          className="truncate font-medium text-[#14532D]"
                          title={getCategoryLabel(category?.category)}
                        >
                          {getCategoryLabel(category?.category)}
                        </Td>
                        <Td className="w-24 text-right">
                          {formatNumber(category?.qty)}
                        </Td>
                        <Td className="w-32 text-right font-medium text-[#14532D]">
                          {formatTaka(category?.revenue)}
                        </Td>
                      </tr>
                    ))}
                    {topCategories.length === 0 && (
                      <tr>
                        <Td
                          className="py-8 text-center text-[#14532D]/50"
                          colSpan={4}
                        >
                          এই সময়ে কোনো ক্যাটাগরির বিক্রি নেই।
                        </Td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Customers */}
            <div className="overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-[#14532D]/10 px-4 py-3">
                <h3 className="hind-siliguri-semibold text-lg text-[#14532D]">
                  শীর্ষ গ্রাহক
                </h3>
                <span className="rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-medium text-[#14532D]">
                  {formatNumber(topCustomers.length)} জন
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] table-fixed text-left">
                  <thead className="bg-[#FAF6EC]">
                    <tr>
                      <Th className="w-12">#</Th>
                      <Th>গ্রাহক</Th>
                      <Th className="w-24 text-right">অর্ডার</Th>
                      <Th className="w-32 text-right">আয়</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {topCustomers.map((customer, i) => (
                      <tr
                        key={customer?._id || `customer-${i}`}
                        className="border-t border-[#14532D]/10"
                      >
                        <Td className="w-12">{formatNumber(i + 1)}</Td>
                        <Td
                          className="truncate font-medium text-[#14532D]"
                          title={customer?._id || "—"}
                        >
                          {customer?._id || "—"}
                        </Td>
                        <Td className="w-24 text-right">
                          {formatNumber(customer?.orders)}
                        </Td>
                        <Td className="w-32 text-right font-medium text-[#14532D]">
                          {formatTaka(customer?.revenue)}
                        </Td>
                      </tr>
                    ))}
                    {topCustomers.length === 0 && (
                      <tr>
                        <Td
                          className="py-8 text-center text-[#14532D]/50"
                          colSpan={4}
                        >
                          এই সময়ে কোনো গ্রাহকের অর্ডার নেই।
                        </Td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Meta footer */}
      <div className="mt-6 flex flex-col gap-2 text-xs text-[#14532D]/60 sm:flex-row sm:items-center sm:justify-between sm:text-sm">
        <span>
          সর্বশেষ রিপোর্ট তৈরি:{" "}
          {data?.generatedAt
            ? new Date(data.generatedAt).toLocaleString("bn-BD")
            : "—"}
        </span>
        <span>{rangeText}</span>
      </div>
    </div>
  );
};

export default SalesReport;

/* ---------- subcomponents ---------- */

const Th = ({ children, className = "" }) => (
  <th
    className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-[#14532D]/70 ${className}`}
  >
    {children}
  </th>
);

const Td = ({ children, className = "" }) => (
  <td className={`px-4 py-2.5 text-sm text-[#14532D]/80 ${className}`}>
    {children}
  </td>
);

const ProductThumb = ({ src, name }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        role="img"
        aria-label={`${name || "পণ্য"} এর ছবি নেই`}
        className="grid h-10 w-10 place-items-center rounded-lg border border-[#14532D]/10 bg-[#FAF6EC] text-[#14532D]/40"
      >
        <FiImage size={16} aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name || "পণ্য"}
      loading="lazy"
      onError={() => setFailed(true)}
      referrerPolicy="no-referrer"
      className="h-10 w-10 rounded-lg border border-[#14532D]/10 object-cover"
    />
  );
};

const KpiCard = ({
  title,
  value,
  icon,
  accent = BRAND.forest,
  highlight = false,
}) => (
  <div
    className={`relative overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white p-3.5 shadow-sm sm:p-4 ${
      highlight ? "ring-1 ring-[#14532D]/10" : ""
    }`}
  >
    <span
      aria-hidden="true"
      className="absolute inset-y-0 left-0 w-1"
      style={{ backgroundColor: accent }}
    />
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <div className="mb-1 text-[11px] font-medium leading-tight text-[#14532D]/55 sm:text-xs">
          {title}
        </div>
        <div
          className="hind-siliguri-semibold truncate text-lg text-[#14532D] sm:text-xl"
          title={value}
        >
          {value}
        </div>
      </div>
      <span
        aria-hidden="true"
        className="hidden h-9 w-9 shrink-0 place-items-center rounded-xl sm:grid"
        style={{
          backgroundColor: `${accent}18`,
          color: accent,
        }}
      >
        {icon}
      </span>
    </div>
  </div>
);

const ChartCard = ({ title, subtitle, children, empty, emptyMessage }) => (
  <div className="overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white shadow-sm">
    <div className="border-b border-[#14532D]/10 px-4 py-3">
      <h3 className="hind-siliguri-semibold text-lg text-[#14532D]">
        {title}
      </h3>
      {subtitle && (
        <p className="mt-0.5 text-xs text-[#14532D]/55">{subtitle}</p>
      )}
    </div>
    <div className="p-3">
      {empty ? (
        <div className="flex h-[280px] items-center justify-center rounded-xl border border-dashed border-[#14532D]/15 bg-[#FAF6EC]/60 px-4 text-center text-sm text-[#14532D]/50">
          {emptyMessage || "এই সময়ে কোনো ডেটা নেই"}
        </div>
      ) : (
        children
      )}
    </div>
  </div>
);
