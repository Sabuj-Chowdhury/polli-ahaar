import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  LineChart,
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
import {
  FiTrendingUp,
  FiShoppingBag,
  FiUsers,
  FiPackage,
  FiBarChart2,
  FiRefreshCw,
  FiAlertTriangle,
  FiImage,
} from "react-icons/fi";
import SectionTitle from "../../../components/sectionTitle/SectionTitle";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import { formatTaka } from "../../../utils/format";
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
  delivered: "ডেলিভারড",
  completed: "সম্পন্ন",
  cancelled: "বাতিল",
};

const FALLBACK_STATUS_COLORS = {
  pending: "#D99A1A",
  processing: "#2563EB",
  shipped: "#7C3AED",
  delivered: "#16A34A",
  completed: "#14532D",
  cancelled: "#DC2626",
};

const n = (v) => {
  const num = Number(v);
  return Number.isFinite(num) ? num : 0;
};
const int = (v) => n(v).toLocaleString("bn-BD");

const normalizeStatus = (s) => String(s || "").toLowerCase();

const getStatusLabel = (status) => {
  const key = normalizeStatus(status);
  if (!key) return "—";
  const map = STATUS_LABELS || {};
  return (
    map[key] ||
    map[key.toUpperCase()] ||
    FALLBACK_STATUS_LABELS[key] ||
    key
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

// Small formatter for dates returned by API
const formatDate = (iso) => {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso ?? "—");
    return d.toLocaleDateString("bn-BD", { month: "short", day: "numeric" });
  } catch {
    return String(iso ?? "—");
  }
};

const formatMonthLabel = (year, month) => {
  const y = Number(year);
  const m = Number(month);
  if (!Number.isFinite(y) || !Number.isFinite(m)) return "—";
  try {
    const d = new Date(y, m - 1, 1);
    if (Number.isNaN(d.getTime())) return `${m}/${y}`;
    const monthName = d.toLocaleDateString("bn-BD", { month: "short" });
    return `${monthName} ’${String(y).slice(-2)}`;
  } catch {
    return `${m}/${y}`;
  }
};

const STATUS_KEYS = (() => {
  if (Array.isArray(ORDER_STATUSES) && ORDER_STATUSES.length) {
    return ORDER_STATUSES.map((s) =>
      normalizeStatus(typeof s === "string" ? s : s?.value)
    ).filter(Boolean);
  }
  return FALLBACK_STATUS_ORDER;
})();

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid rgba(20, 83, 45, 0.15)",
  backgroundColor: "#ffffff",
  fontSize: 12,
  color: BRAND.forest,
  boxShadow: "0 8px 24px rgba(20, 83, 45, 0.12)",
};

const AdminAnalytics = () => {
  const axiosSecure = useAxiosSecure();

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const { data } = await axiosSecure.get("/admin-stats");
      return data;
    },
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 0,
    retry: 1,
  });

  const totals = data?.totals || {};
  const statusBreakdown = useMemo(
    () =>
      Array.isArray(data?.statusBreakdown) ? data.statusBreakdown : [],
    [data?.statusBreakdown]
  );
  const salesByDay = useMemo(
    () =>
      (Array.isArray(data?.salesByDay) ? data.salesByDay : []).map((d) => ({
        ...d,
        dateLabel: formatDate(d.date),
        revenue: n(d.revenue),
        orders: n(d.orders),
      })),
    [data?.salesByDay]
  );
  const salesByMonth = useMemo(
    () =>
      (Array.isArray(data?.salesByMonth) ? data.salesByMonth : []).map(
        (m) => ({
          ...m,
          monthLabel: formatMonthLabel(m.year, m.month),
          revenue: n(m.revenue),
          orders: n(m.orders),
        })
      ),
    [data?.salesByMonth]
  );
  const topProducts = Array.isArray(data?.topProducts)
    ? data.topProducts
    : [];
  const topCustomers = Array.isArray(data?.topCustomers)
    ? data.topCustomers
    : [];

  // Build pie data that shows statuses with positive counts in a consistent order
  const pieData = useMemo(() => {
    const map = Object.fromEntries(
      statusBreakdown.map((s) => [
        normalizeStatus(s.status),
        n(s.count),
      ])
    );
    const keys = [...new Set([...STATUS_KEYS, ...Object.keys(map)])];
    return keys
      .map((k) => ({
        status: k,
        label: getStatusLabel(k),
        count: map[k] || 0,
      }))
      .filter((x) => x.count > 0);
  }, [statusBreakdown]);

  const showInitialLoading = isLoading && !data;
  const isRefreshing = isFetching && !!data;

  const errorMessage =
    error?.response?.data?.message || error?.message || "ত্রুটি";

  return (
    <div className="mx-auto w-full max-w-7xl">
      <SectionTitle heading="অ্যাডমিন অ্যানালিটিক্স" />

      {/* Error (no data yet) */}
      {isError && !data && (
        <div
          role="alert"
          className="mb-6 flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>ডেটা লোড করা যায়নি — {errorMessage}</span>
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
            className="rounded-lg border border-amber-300 px-3 py-1.5 font-medium hover:bg-amber-100"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {/* Initial skeleton */}
      {showInitialLoading && (
        <div aria-busy="true" aria-label="অ্যানালিটিক্স লোড হচ্ছে">
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-28 overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white"
              >
                <div className="h-full animate-pulse bg-[#14532D]/5" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="h-80 overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white"
              >
                <div className="h-full animate-pulse bg-[#14532D]/5" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!!data && (
        <div className="relative">
          {/* Refreshing indicator */}
          {isRefreshing && (
            <div className="pointer-events-none absolute right-3 top-3 z-20 inline-flex items-center gap-2 rounded-full border border-[#14532D]/10 bg-white/95 px-3 py-1.5 text-xs font-medium text-[#14532D] shadow-sm">
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#14532D]/30 border-t-[#14532D]"
              />
              আপডেট হচ্ছে…
            </div>
          )}

          <div
            className={
              isRefreshing
                ? "opacity-60 transition-opacity duration-200"
                : "transition-opacity duration-200"
            }
          >
            {/* KPI Cards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <KpiCard
                title="মোট আয়"
                value={formatTaka(totals.totalRevenue)}
                icon={<FiTrendingUp size={18} />}
                accent={BRAND.forest}
                highlight
              />
              <KpiCard
                title="মোট অর্ডার"
                value={int(totals.totalOrders)}
                icon={<FiShoppingBag size={18} />}
                accent={BRAND.gold}
              />
              <KpiCard
                title="গ্রাহক"
                value={int(totals.totalUsers)}
                icon={<FiUsers size={18} />}
                accent={BRAND.leaf}
              />
              <KpiCard
                title="পণ্য"
                value={int(totals.totalProducts)}
                icon={<FiPackage size={18} />}
                accent="#2563EB"
              />
              <KpiCard
                title="গড় অর্ডার ভ্যালু"
                value={formatTaka(totals.avgOrderValue)}
                icon={<FiBarChart2 size={18} />}
                accent="#7C3AED"
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Line: Revenue by Day (last 30d) */}
              <ChartCard
                title="শেষ ৩০ দিনে দৈনিক আয়"
                empty={salesByDay.length === 0}
                emptyMessage="এই সময়ে কোনো আয়ের তথ্য নেই।"
              >
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart
                    data={salesByDay}
                    margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                  >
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
                      width={56}
                      tick={{ fontSize: 11, fill: BRAND.forest }}
                      stroke="rgba(20, 83, 45, 0.25)"
                      tickFormatter={(v) => int(v)}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v) => [formatTaka(v), "আয়"]}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name="আয়"
                      stroke={BRAND.forest}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 4, fill: BRAND.gold, stroke: "#fff" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* Bar: Revenue by Month (last 12m) */}
              <ChartCard
                title="শেষ ১২ মাসে মাসিক আয়"
                empty={salesByMonth.length === 0}
                emptyMessage="মাসিক আয়ের কোনো তথ্য নেই।"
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
                      width={56}
                      tick={{ fontSize: 11, fill: BRAND.forest }}
                      stroke="rgba(20, 83, 45, 0.25)"
                      tickFormatter={(v) => int(v)}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      cursor={{ fill: "rgba(20, 83, 45, 0.06)" }}
                      formatter={(v) => [formatTaka(v), "আয়"]}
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

              {/* Pie: Order Status Breakdown */}
              <ChartCard
                title="অর্ডার স্ট্যাটাস"
                empty={pieData.length === 0}
                emptyMessage="অর্ডার স্ট্যাটাসের কোনো তথ্য নেই।"
              >
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v, name) => [`${int(v)} টি`, name]}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: 12 }}
                      iconType="circle"
                    />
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

            {/* Tables */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Top Products */}
              <div className="overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-[#14532D]/10 px-4 py-3">
                  <h3 className="hind-siliguri-semibold text-lg text-[#14532D]">
                    টপ পণ্য
                  </h3>
                  <span className="rounded-full bg-[#D99A1A]/15 px-2.5 py-0.5 text-xs font-medium text-[#8a5f0a]">
                    {int(topProducts.length)} টি
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-[480px] w-full table-fixed">
                    <thead className="bg-[#FAF6EC] text-left">
                      <tr>
                        <Th className="w-12">#</Th>
                        <Th className="w-16">ছবি</Th>
                        <Th>নাম</Th>
                        <Th className="w-24 text-right">পরিমাণ</Th>
                        <Th className="w-32 text-right">আয়</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {topProducts.map((p, i) => (
                        <tr
                          key={p.productId || i}
                          className="border-t border-[#14532D]/10"
                        >
                          <Td className="w-12">{int(i + 1)}</Td>
                          <Td className="w-16">
                            <ProductThumb src={p.image} name={p.name} />
                          </Td>
                          <Td className="truncate" title={p.name || "—"}>
                            {p.name || "—"}
                          </Td>
                          <Td className="w-24 text-right">{int(p.qty)}</Td>
                          <Td className="w-32 text-right font-medium text-[#14532D]">
                            {formatTaka(p.revenue)}
                          </Td>
                        </tr>
                      ))}
                      {topProducts.length === 0 && (
                        <tr>
                          <Td
                            className="py-8 text-center text-[#14532D]/50"
                            colSpan={5}
                          >
                            এখনো কোনো পণ্য বিক্রি হয়নি।
                          </Td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Top Customers */}
              <div className="overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-[#14532D]/10 px-4 py-3">
                  <h3 className="hind-siliguri-semibold text-lg text-[#14532D]">
                    টপ গ্রাহক
                  </h3>
                  <span className="rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-medium text-[#14532D]">
                    {int(topCustomers.length)} জন
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-[440px] w-full table-fixed">
                    <thead className="bg-[#FAF6EC] text-left">
                      <tr>
                        <Th className="w-12">#</Th>
                        <Th>ইমেইল</Th>
                        <Th className="w-24 text-right">অর্ডার</Th>
                        <Th className="w-32 text-right">আয়</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {topCustomers.map((c, i) => (
                        <tr
                          key={c._id || i}
                          className="border-t border-[#14532D]/10"
                        >
                          <Td className="w-12">{int(i + 1)}</Td>
                          <Td className="truncate" title={c._id || "—"}>
                            {c._id || "—"}
                          </Td>
                          <Td className="w-24 text-right">{int(c.orders)}</Td>
                          <Td className="w-32 text-right font-medium text-[#14532D]">
                            {formatTaka(c.revenue)}
                          </Td>
                        </tr>
                      ))}
                      {topCustomers.length === 0 && (
                        <tr>
                          <Td
                            className="py-8 text-center text-[#14532D]/50"
                            colSpan={4}
                          >
                            এখনো কোনো গ্রাহকের অর্ডার নেই।
                          </Td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer / Refresh */}
      <div className="mt-6 flex flex-col gap-3 text-sm text-[#14532D]/60 sm:flex-row sm:items-center sm:justify-between">
        <div>
          সর্বশেষ আপডেট:{" "}
          {data?.generatedAt
            ? new Date(data.generatedAt).toLocaleString("bn-BD")
            : "—"}
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#14532D]/20 bg-white px-3.5 py-1.5 font-medium text-[#14532D] transition hover:bg-[#14532D]/5 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
        >
          <FiRefreshCw
            size={15}
            aria-hidden="true"
            className={isFetching ? "animate-spin" : ""}
          />
          {isFetching ? "রিফ্রেশ হচ্ছে…" : "রিফ্রেশ"}
        </button>
      </div>
    </div>
  );
};

export default AdminAnalytics;

/* ---------- tiny subcomponents ---------- */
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
      <div
        className="grid h-10 w-10 place-items-center rounded-lg border border-[#14532D]/10 bg-[#FAF6EC] text-[#14532D]/40"
        aria-label={`${name || "পণ্য"} এর ছবি নেই`}
      >
        <FiImage size={16} aria-hidden="true" />
      </div>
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

const KpiCard = ({ title, value, icon, accent = BRAND.forest, highlight }) => (
  <div
    className={`relative overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white p-4 shadow-sm ${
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
        <div className="mb-1 text-xs font-medium text-[#14532D]/55">
          {title}
        </div>
        <div className="hind-siliguri-semibold truncate text-xl text-[#14532D] xl:text-2xl">
          {value}
        </div>
      </div>
      <span
        aria-hidden="true"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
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

const ChartCard = ({ title, children, empty, emptyMessage }) => (
  <div className="overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white shadow-sm">
    <div className="border-b border-[#14532D]/10 px-4 py-3">
      <h3 className="hind-siliguri-semibold text-lg text-[#14532D]">
        {title}
      </h3>
    </div>
    <div className="p-3">
      {empty ? (
        <div className="flex h-[280px] items-center justify-center rounded-xl border border-dashed border-[#14532D]/15 bg-[#FAF6EC]/60 px-4 text-center text-sm text-[#14532D]/50">
          {emptyMessage || "তথ্য নেই"}
        </div>
      ) : (
        children
      )}
    </div>
  </div>
);
