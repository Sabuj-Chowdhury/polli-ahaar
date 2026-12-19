import { useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FiAlertCircle,
  FiAlertTriangle,
  FiBox,
  FiCheck,
  FiLayers,
  FiPackage,
  FiRefreshCw,
  FiSearch,
  FiTrendingUp,
} from "react-icons/fi";
import SectionTitle from "../../../components/sectionTitle/SectionTitle";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import { formatNumber, formatTaka } from "../../../utils/format";
import { CATEGORY_OPTIONS } from "../../../utils/productOptions";
import logoMark from "../../../assets/logo-mark.svg";

const BRAND = {
  forest: "#14532D",
  gold: "#D99A1A",
  leaf: "#16A34A",
  cream: "#FAF6EC",
};

const LOW_STOCK_THRESHOLD = 5;

const toNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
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

const PRODUCT_STATUS_LABELS = {
  active: "সক্রিয়",
  draft: "খসড়া",
};

const getStockState = (totalStock) => {
  const stock = toNumber(totalStock);
  if (stock <= 0) return "out";
  if (stock <= LOW_STOCK_THRESHOLD) return "low";
  return "in";
};

const STOCK_BADGES = {
  out: {
    label: "স্টক শেষ",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  low: {
    label: "লো স্টক",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  in: {
    label: "স্টক আছে",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
};

const STOCK_FILTERS = [
  { value: "all", label: "সব" },
  { value: "low", label: "লো স্টক" },
  { value: "out", label: "স্টক শেষ" },
];

const rowKeyFor = (productId, label) => `${productId}::${label}`;

const normalizeItem = (item) => {
  const variants = Array.isArray(item?.variants) ? item.variants : [];
  const computedStock = variants.reduce(
    (sum, v) => sum + Math.max(0, toNumber(v?.stock)),
    0
  );
  const computedValue = variants.reduce(
    (sum, v) => sum + toNumber(v?.price) * Math.max(0, toNumber(v?.stock)),
    0
  );
  const totalStock =
    item?.totalStock !== undefined && item?.totalStock !== null
      ? toNumber(item.totalStock)
      : computedStock;
  const stockValue =
    item?.stockValue !== undefined && item?.stockValue !== null
      ? toNumber(item.stockValue)
      : computedValue;
  return { ...item, variants, totalStock, stockValue };
};

const computeSummary = (items = []) => {
  let totalVariants = 0;
  let totalUnits = 0;
  let outOfStock = 0;
  let lowStock = 0;
  let stockValue = 0;

  items.forEach((item) => {
    totalVariants += item.variants.length;
    totalUnits += item.totalStock;
    stockValue += item.stockValue;
    const state = getStockState(item.totalStock);
    if (state === "out") outOfStock += 1;
    else if (state === "low") lowStock += 1;
  });

  return {
    totalProducts: items.length,
    totalVariants,
    totalUnits,
    outOfStock,
    lowStock,
    stockValue,
  };
};

const inputClass =
  "w-full rounded-xl border border-[#14532D]/15 bg-white px-3 py-2 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25";
const labelClass = "mb-1 block text-xs font-medium text-[#14532D]/60";

const Inventory = () => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [drafts, setDrafts] = useState({});
  const [rowErrors, setRowErrors] = useState({});

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ["admin-inventory"],
    queryFn: async () => {
      const { data: res } = await axiosSecure.get("/admin/inventory");
      return res;
    },
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 0,
    retry: 1,
  });

  const items = useMemo(
    () => (Array.isArray(data?.items) ? data.items.map(normalizeItem) : []),
    [data?.items]
  );

  // Prefer the server's global summary; fall back to client-side aggregation
  // only when a summary field is missing.
  const summary = useMemo(() => {
    const computed = computeSummary(items);
    const s = data?.summary;
    if (!s || typeof s !== "object") return computed;
    return {
      totalProducts:
        s.totalProducts !== undefined
          ? toNumber(s.totalProducts)
          : computed.totalProducts,
      totalVariants:
        s.totalVariants !== undefined
          ? toNumber(s.totalVariants)
          : computed.totalVariants,
      totalUnits:
        s.totalUnits !== undefined
          ? toNumber(s.totalUnits)
          : computed.totalUnits,
      outOfStock:
        s.outOfStock !== undefined
          ? toNumber(s.outOfStock)
          : computed.outOfStock,
      lowStock:
        s.lowStock !== undefined ? toNumber(s.lowStock) : computed.lowStock,
      stockValue:
        s.stockValue !== undefined
          ? toNumber(s.stockValue)
          : computed.stockValue,
    };
  }, [data?.summary, items]);

  // Shared categories plus any unknown category values returned by the server.
  const categoryOptions = useMemo(() => {
    const base = CATEGORY_OPTIONS.map((option) => ({
      value: option.value,
      label: option.label,
    }));
    const known = new Set(base.map((o) => String(o.value).toLowerCase()));
    items.forEach((item) => {
      const raw = String(item?.category ?? "").trim();
      const key = raw.toLowerCase();
      if (raw && !known.has(key)) {
        known.add(key);
        base.push({ value: raw, label: raw });
      }
    });
    return base;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const selectedCategory = category.trim().toLowerCase();

    return items.filter((item) => {
      if (
        selectedCategory &&
        String(item.category ?? "").toLowerCase() !== selectedCategory
      ) {
        return false;
      }

      const state = getStockState(item.totalStock);
      if (stockFilter === "low" && state !== "low") return false;
      if (stockFilter === "out" && state !== "out") return false;

      if (!q) return true;

      const haystack = [
        item.name,
        item.category,
        getCategoryLabel(item.category),
        ...item.variants.flatMap((v) => [v?.label, v?.unit]),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [items, search, category, stockFilter]);

  const saveStockMutation = useMutation({
    mutationFn: async ({ productId, label, stock }) => {
      const { data: res } = await axiosSecure.patch(
        `/product/${productId}/stock`,
        { label, stock }
      );
      return res;
    },
    onSuccess: (res, vars) => {
      toast.success("স্টক সফলভাবে আপডেট হয়েছে।");

      setRowErrors((prev) => {
        if (!(vars.key in prev)) return prev;
        const next = { ...prev };
        delete next[vars.key];
        return next;
      });

      // Update the cached inventory immediately from the PATCH response, then
      // invalidate related queries so everything stays in sync with the server.
      queryClient.setQueryData(["admin-inventory"], (old) => {
        if (!old || !Array.isArray(old.items)) return old;

        const candidate = res?.product ?? res;
        const hasUpdatedProduct =
          candidate &&
          typeof candidate === "object" &&
          Array.isArray(candidate.variants);

        const nextItems = old.items.map((rawItem) => {
          if (rawItem?._id !== vars.productId) return rawItem;

          const baseItem = normalizeItem(rawItem);
          const nextVariants = hasUpdatedProduct
            ? candidate.variants.map((v) => ({ ...v }))
            : baseItem.variants.map((v) =>
                String(v?.label) === String(vars.label)
                  ? { ...v, stock: vars.stock }
                  : v
              );

          return normalizeItem({
            ...baseItem,
            ...(hasUpdatedProduct ? candidate : {}),
            variants: nextVariants,
            // Force recomputation from the latest variants.
            totalStock: undefined,
            stockValue: undefined,
          });
        });

        return {
          ...old,
          items: nextItems,
          summary: computeSummary(nextItems),
        };
      });

      queryClient.invalidateQueries({ queryKey: ["admin-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["products-admin"] });
      queryClient.invalidateQueries({ queryKey: ["public-products"] });
      queryClient.invalidateQueries({ queryKey: ["weekly-picks"] });
    },
    onError: (e) => {
      toast.error(
        e?.response?.data?.message ||
          "স্টক আপডেট করা যায়নি। আবার চেষ্টা করুন।"
      );
    },
  });

  const handleDraftChange = (key, value) => {
    setDrafts((prev) => ({ ...prev, [key]: value }));
    setRowErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSaveStock = (item, variant, key) => {
    if (saveStockMutation.isPending) return;

    const raw =
      drafts[key] !== undefined ? drafts[key] : String(variant?.stock ?? 0);
    const trimmed = String(raw).trim();

    if (!/^\d+$/.test(trimmed)) {
      const message = "স্টক ০ বা তার বেশি একটি পূর্ণসংখ্যা হতে হবে।";
      setRowErrors((prev) => ({ ...prev, [key]: message }));
      toast.error(message);
      return;
    }

    const stock = Number(trimmed);
    if (!Number.isSafeInteger(stock) || stock < 0) {
      const message = "স্টক ০ বা তার বেশি একটি পূর্ণসংখ্যা হতে হবে।";
      setRowErrors((prev) => ({ ...prev, [key]: message }));
      toast.error(message);
      return;
    }

    saveStockMutation.mutate({
      productId: item._id,
      label: variant?.label,
      stock,
      key,
    });
  };

  const showInitialLoading = isLoading && !data;
  const isRefreshing = isFetching && !!data;
  const errorMessage =
    error?.response?.data?.message || error?.message || "ত্রুটি";

  const hasActiveFilters =
    search.trim() !== "" || category !== "" || stockFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setStockFilter("all");
  };

  const kpiCards = [
    {
      title: "মোট পণ্য",
      value: formatNumber(summary.totalProducts),
      icon: <FiPackage size={18} />,
      accent: BRAND.forest,
    },
    {
      title: "মোট ভ্যারিয়েন্ট",
      value: formatNumber(summary.totalVariants),
      icon: <FiLayers size={18} />,
      accent: "#2563EB",
    },
    {
      title: "মোট স্টক (ইউনিট)",
      value: formatNumber(summary.totalUnits),
      icon: <FiBox size={18} />,
      accent: BRAND.leaf,
    },
    {
      title: "স্টক মূল্য",
      value: formatTaka(summary.stockValue),
      icon: <FiTrendingUp size={18} />,
      accent: BRAND.gold,
    },
    {
      title: "লো স্টক",
      value: formatNumber(summary.lowStock),
      icon: <FiAlertTriangle size={18} />,
      accent: "#D97706",
    },
    {
      title: "স্টক শেষ",
      value: formatNumber(summary.outOfStock),
      icon: <FiAlertCircle size={18} />,
      accent: "#DC2626",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl">
      <SectionTitle
        heading="ইনভেন্টরি ম্যানেজমেন্ট"
        subtitle="প্রতিটি পণ্যের স্টক, ভ্যারিয়েন্ট ও স্টক মূল্যের পূর্ণাঙ্গ ওভারভিউ দেখুন এবং দ্রুত স্টক আপডেট করুন।"
      />

      {/* Toolbar */}
      <div className="mb-4 rounded-2xl border border-[#14532D]/10 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
          {/* Search */}
          <div className="lg:col-span-4">
            <label htmlFor="inventory-search" className={labelClass}>
              সার্চ
            </label>
            <div className="relative">
              <FiSearch
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#14532D]/40"
              />
              <input
                id="inventory-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`${inputClass} pl-9`}
                placeholder="পণ্য, ক্যাটাগরি বা ভ্যারিয়েন্ট খুঁজুন…"
              />
            </div>
          </div>

          {/* Category */}
          <div className="lg:col-span-3">
            <label htmlFor="inventory-category" className={labelClass}>
              ক্যাটাগরি
            </label>
            <select
              id="inventory-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            >
              <option value="">সব ক্যাটাগরি</option>
              {categoryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Stock state filter */}
          <div className="lg:col-span-3">
            <span id="inventory-stock-filter-label" className={labelClass}>
              স্টক অবস্থা
            </span>
            <div
              role="group"
              aria-labelledby="inventory-stock-filter-label"
              className="grid grid-cols-3 gap-1 rounded-xl border border-[#14532D]/15 bg-[#FAF6EC] p-1"
            >
              {STOCK_FILTERS.map((option) => {
                const active = stockFilter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setStockFilter(option.value)}
                    aria-pressed={active}
                    className={`rounded-lg px-2 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] ${
                      active
                        ? "bg-[#14532D] text-white shadow-sm"
                        : "text-[#14532D]/75 hover:bg-white"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Refresh */}
          <div className="flex lg:col-span-2 lg:justify-end">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              aria-busy={isFetching}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#14532D]/20 bg-white px-3.5 py-2 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] lg:w-auto"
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
      </div>

      {/* Error (no data yet) */}
      {isError && !data && (
        <div
          role="alert"
          className="mb-6 flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>ইনভেন্টরি ডেটা লোড করা যায়নি — {errorMessage}</span>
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

      {/* Meta / refreshing indicator */}
      {!showInitialLoading && data && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#14532D]/65">
          <span>
            দেখানো হচ্ছে {formatNumber(filteredItems.length)} /{" "}
            {formatNumber(items.length)} টি পণ্য
          </span>
          {isRefreshing && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14532D]/5 px-2.5 py-1 text-xs font-medium text-[#14532D]">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-[#14532D]/30 border-t-[#14532D]"
              />
              আপডেট হচ্ছে…
            </span>
          )}
        </div>
      )}

      {/* Initial skeleton */}
      {showInitialLoading && (
        <div aria-busy="true" aria-label="ইনভেন্টরি লোড হচ্ছে">
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-24 overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white"
              >
                <div className="h-full animate-pulse bg-[#14532D]/5" />
              </div>
            ))}
          </div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="h-44 overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white"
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
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
            {kpiCards.map((card) => (
              <KpiCard key={card.title} {...card} />
            ))}
          </div>

          {/* Inventory list */}
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#14532D]/15 bg-white px-4 py-12 text-center">
              <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#14532D]/5 text-[#14532D]/50">
                <FiBox size={22} aria-hidden="true" />
              </span>
              <p className="hind-siliguri-semibold text-base text-[#14532D]">
                কোনো পণ্য পাওয়া যায়নি।
              </p>
              <p className="mt-1 text-sm text-[#14532D]/55">
                ইনভেন্টরিতে এখনো কোনো পণ্য যুক্ত হয়নি।
              </p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#14532D]/15 bg-white px-4 py-12 text-center">
              <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#14532D]/5 text-[#14532D]/50">
                <FiSearch size={22} aria-hidden="true" />
              </span>
              <p className="hind-siliguri-semibold text-base text-[#14532D]">
                এই ফিল্টারে কোনো পণ্য পাওয়া যায়নি।
              </p>
              <p className="mt-1 text-sm text-[#14532D]/55">
                সার্চ বা ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
                >
                  ফিল্টার রিসেট করুন
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map((item) => {
                const stateKey = getStockState(item.totalStock);
                const stockBadge = STOCK_BADGES[stateKey];
                const statusKey = String(item.status || "").toLowerCase();
                const statusLabel =
                  PRODUCT_STATUS_LABELS[statusKey] || item.status || "—";
                const variants = item.variants;
                const anySaving = saveStockMutation.isPending;

                return (
                  <article
                    key={item._id || item.name}
                    className="overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white shadow-sm"
                  >
                    {/* Product header */}
                    <header className="flex flex-col gap-3 border-b border-[#14532D]/10 bg-[#FAF6EC]/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <ProductThumb src={item.image} name={item.name} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3
                              className="hind-siliguri-semibold truncate text-base text-[#14532D]"
                              title={item.name || "—"}
                            >
                              {item.name || "—"}
                            </h3>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                statusKey === "active"
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : statusKey === "draft"
                                  ? "border-amber-200 bg-amber-50 text-amber-800"
                                  : "border-[#14532D]/15 bg-white text-[#14532D]/60"
                              }`}
                            >
                              {statusLabel}
                            </span>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${stockBadge.className}`}
                            >
                              {stockBadge.label}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#14532D]/65">
                            <span>
                              ক্যাটাগরি:{" "}
                              <span className="font-medium text-[#14532D]/85">
                                {getCategoryLabel(item.category)}
                              </span>
                            </span>
                            <span>
                              মোট স্টক:{" "}
                              <span className="font-medium text-[#14532D]/85">
                                {formatNumber(item.totalStock)} টি
                              </span>
                            </span>
                            <span>
                              স্টক মূল্য:{" "}
                              <span className="font-medium text-[#14532D]/85">
                                {formatTaka(item.stockValue)}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </header>

                    {variants.length === 0 ? (
                      <p className="px-4 py-5 text-sm text-[#14532D]/55">
                        এই পণ্যে কোনো ভ্যারিয়েন্ট নেই।
                      </p>
                    ) : (
                      <>
                        {/* Desktop / tablet table */}
                        <div className="hidden overflow-x-auto md:block">
                          <table className="w-full min-w-[680px] text-left">
                            <thead className="bg-[#FAF6EC]">
                              <tr>
                                <Th>ভ্যারিয়েন্ট</Th>
                                <Th>ইউনিট</Th>
                                <Th className="text-right">দাম</Th>
                                <Th className="text-right">বর্তমান স্টক</Th>
                                <Th>স্টক আপডেট</Th>
                              </tr>
                            </thead>
                            <tbody>
                              {variants.map((variant, idx) => {
                                const key = rowKeyFor(item._id, variant?.label);
                                const draft =
                                  drafts[key] !== undefined
                                    ? drafts[key]
                                    : String(variant?.stock ?? 0);
                                const saving =
                                  anySaving &&
                                  saveStockMutation.variables?.key === key;

                                return (
                                  <tr
                                    key={`${variant?.label ?? "variant"}-${idx}`}
                                    className="border-t border-[#14532D]/10 align-middle"
                                  >
                                    <Td>
                                      <span className="hind-siliguri-medium text-[#14532D]">
                                        {variant?.label || "—"}
                                      </span>
                                    </Td>
                                    <Td>{variant?.unit || "—"}</Td>
                                    <Td className="text-right">
                                      {formatTaka(variant?.price)}
                                    </Td>
                                    <Td className="text-right font-medium text-[#14532D]">
                                      {formatNumber(variant?.stock)} টি
                                    </Td>
                                    <Td>
                                      <StockEditor
                                        id={`stock-${item._id}-${idx}`}
                                        productName={item.name}
                                        variantLabel={variant?.label}
                                        value={draft}
                                        onChange={(value) =>
                                          handleDraftChange(key, value)
                                        }
                                        onSave={() =>
                                          handleSaveStock(item, variant, key)
                                        }
                                        saving={saving}
                                        disabled={anySaving}
                                        error={rowErrors[key]}
                                      />
                                    </Td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* Mobile cards */}
                        <ul className="divide-y divide-[#14532D]/10 md:hidden">
                          {variants.map((variant, idx) => {
                            const key = rowKeyFor(item._id, variant?.label);
                            const draft =
                              drafts[key] !== undefined
                                ? drafts[key]
                                : String(variant?.stock ?? 0);
                            const saving =
                              anySaving && saveStockMutation.variables?.key === key;
                            const inputId = `m-stock-${item._id}-${idx}`;

                            return (
                              <li
                                key={`${variant?.label ?? "variant"}-m-${idx}`}
                                className="p-4"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="hind-siliguri-medium text-sm text-[#14532D]">
                                      {variant?.label || "—"}
                                    </div>
                                    <div className="mt-0.5 text-xs text-[#14532D]/60">
                                      {variant?.unit || "—"} •{" "}
                                      {formatTaka(variant?.price)}
                                    </div>
                                  </div>
                                  <div className="shrink-0 text-right">
                                    <div className="text-[11px] text-[#14532D]/55">
                                      বর্তমান স্টক
                                    </div>
                                    <div className="hind-siliguri-semibold text-sm text-[#14532D]">
                                      {formatNumber(variant?.stock)} টি
                                    </div>
                                  </div>
                                </div>
                                <div className="mt-3">
                                  <label
                                    htmlFor={inputId}
                                    className="mb-1 block text-xs font-medium text-[#14532D]/60"
                                  >
                                    নতুন স্টক
                                  </label>
                                  <StockEditor
                                    id={inputId}
                                    productName={item.name}
                                    variantLabel={variant?.label}
                                    value={draft}
                                    onChange={(value) =>
                                      handleDraftChange(key, value)
                                    }
                                    onSave={() =>
                                      handleSaveStock(item, variant, key)
                                    }
                                    saving={saving}
                                    disabled={anySaving}
                                    error={rowErrors[key]}
                                    inputClassName="w-full max-w-[160px]"
                                  />
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Inventory;

/* ---------- subcomponents ---------- */

const Th = ({ children, className = "" }) => (
  <th
    className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-[#14532D]/70 ${className}`}
  >
    {children}
  </th>
);

const Td = ({ children, className = "" }) => (
  <td className={`px-4 py-3 text-sm text-[#14532D]/80 ${className}`}>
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
        className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#14532D]/10 bg-[#FAF6EC] p-1.5"
      >
        <img
          src={logoMark}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain opacity-70"
        />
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
      className="h-12 w-12 shrink-0 rounded-xl border border-[#14532D]/10 object-cover"
    />
  );
};

const StockEditor = ({
  id,
  productName,
  variantLabel,
  value,
  onChange,
  onSave,
  saving,
  disabled,
  error,
  inputClassName = "",
}) => {
  const errorId = `${id}-error`;
  const ariaLabel = `${productName || "পণ্য"} — ${
    variantLabel || "ভ্যারিয়েন্ট"
  } এর নতুন স্টক`;

  return (
    <div className="w-full">
      <div className="flex items-center gap-2">
        <label htmlFor={id} className="sr-only">
          {ariaLabel}
        </label>
        <input
          id={id}
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSave();
            }
          }}
          disabled={saving}
          aria-label={ariaLabel}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-24 rounded-lg border bg-white px-2.5 py-1.5 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25 disabled:cursor-not-allowed disabled:bg-[#FAF6EC] disabled:text-[#14532D]/50 ${
            error ? "border-red-400" : "border-[#14532D]/20"
          } ${inputClassName}`}
        />
        <button
          type="button"
          onClick={onSave}
          disabled={disabled}
          aria-busy={saving}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#14532D]/90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] focus-visible:ring-offset-1"
        >
          {saving ? (
            <>
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
              <span>সেভ হচ্ছে…</span>
            </>
          ) : (
            <>
              <FiCheck size={14} aria-hidden="true" />
              <span>সেভ</span>
            </>
          )}
        </button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

const KpiCard = ({ title, value, icon, accent = BRAND.forest }) => (
  <div className="relative overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white p-3.5 shadow-sm sm:p-4">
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
