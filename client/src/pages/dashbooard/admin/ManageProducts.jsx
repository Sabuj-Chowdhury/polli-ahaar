import { useEffect, useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import toast from "react-hot-toast";
import { FiRefreshCw, FiAlertTriangle, FiFilter } from "react-icons/fi";
import useAxiosPublic from "../../../hooks/useAxiosPublic";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import LoadingSpinner from "../../../components/spinner/LoadingSpinner";
import { Pagination } from "../../../components/pagination/Pagination";
import SectionTitle from "../../../components/sectionTitle/SectionTitle";
import ProductTable from "./ProductTable";
import EditProductModal from "../../../components/modal/EditProductModal";
import {
  CATEGORY_OPTIONS,
  ORIGIN_OPTIONS,
  UNIT_OPTIONS,
} from "../../../utils/productOptions";

const CATEGORY_FILTER_OPTIONS = [
  { value: "", label: "সব ক্যাটাগরি" },
  ...CATEGORY_OPTIONS,
];

const SORT_OPTIONS = [
  { value: "newest", label: "নতুন আগে" },
  { value: "asc", label: "দাম কম → বেশি" },
  { value: "des", label: "দাম বেশি → কম" },
];

const STATUS_OPTIONS = [
  { value: "", label: "সব স্ট্যাটাস" },
  { value: "active", label: "সক্রিয়" },
  { value: "draft", label: "খসড়া" },
];

const FEATURED_OPTIONS = [
  { value: "", label: "সব পণ্য" },
  { value: "true", label: "ফিচার্ড" },
  { value: "false", label: "ফিচার্ড নয়" },
];

const PAGE_SIZE_OPTIONS = [10, 20, 30, 50, 100];

const EMPTY_FILTERS = {
  search: "",
  category: "",
  origin: "",
  unit: "",
  status: "",
  featured: "",
  sort: "newest",
  minPrice: "",
  maxPrice: "",
};

const ManageProducts = () => {
  const axiosPublic = useAxiosPublic();
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();

  // Live filters
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS });
  const [filterError, setFilterError] = useState("");

  // Applied params (for query)
  const [applied, setApplied] = useState({
    ...EMPTY_FILTERS,
    page: 1,
    limit: 10,
  });

  // Edit modal state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const openEdit = (product) => {
    setSelectedProduct(product);
    setIsEditOpen(true);
  };
  const closeEdit = () => {
    setIsEditOpen(false);
    setSelectedProduct(null);
  };

  // Build params for query
  const params = useMemo(() => {
    const p = {
      page: applied.page,
      limit: applied.limit,
      sort: applied.sort,
    };
    if (applied.search) p.search = applied.search;
    if (applied.category) p.category = applied.category;
    if (applied.origin) p.origin = applied.origin;
    if (applied.unit) p.unit = applied.unit;
    if (applied.status) p.status = applied.status;
    if (applied.featured) p.featured = applied.featured;
    if (applied.minPrice !== "") p.minPrice = applied.minPrice;
    if (applied.maxPrice !== "") p.maxPrice = applied.maxPrice;
    return p;
  }, [applied]);

  // Query products
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["products-admin", params],
    queryFn: async () => {
      const { data } = await axiosPublic.get("/products", { params });
      return data; // { total, page, limit, pages, items }
    },
    placeholderData: keepPreviousData,
    staleTime: 0,
    retry: 1,
  });

  const items = data?.items || [];
  const total = data?.total || 0;
  const page = data?.page || applied.page || 1;
  const pages = Math.max(1, data?.pages || 1);

  // Clamp page when it no longer exists (e.g. after deleting the last row)
  useEffect(() => {
    if (data && applied.page > pages && !isFetching) {
      setApplied((a) => ({ ...a, page: pages }));
    }
  }, [data, applied.page, pages, isFetching]);

  // --- Delete mutation (no optimistic removal so the row loader is visible) ---
  const deleteMutation = useMutation({
    mutationFn: (id) => axiosSecure.delete(`/product/${id}`),
    onSuccess: () => {
      toast.success("পণ্য সফলভাবে মুছে ফেলা হয়েছে।");
      queryClient.invalidateQueries({ queryKey: ["products-admin"] });
      queryClient.invalidateQueries({ queryKey: ["public-products"] });
      queryClient.invalidateQueries({ queryKey: ["weekly-picks"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      if (items.length <= 1 && applied.page > 1) {
        setApplied((a) => ({ ...a, page: Math.max(1, a.page - 1) }));
      }
    },
    onError: (e) => {
      toast.error(
        e?.response?.data?.message ||
          "পণ্য মুছে ফেলা যায়নি। আবার চেষ্টা করুন।"
      );
    },
  });

  // ProductTable shows the single confirmation dialog, then calls this
  const handleDelete = async (id) => {
    await deleteMutation.mutateAsync(id);
  };

  const handleApply = () => {
    const min = filters.minPrice === "" ? null : Number(filters.minPrice);
    const max = filters.maxPrice === "" ? null : Number(filters.maxPrice);

    if (min !== null && (!Number.isFinite(min) || min < 0)) {
      setFilterError("সর্বনিম্ন দাম সঠিকভাবে লিখুন।");
      return;
    }
    if (max !== null && (!Number.isFinite(max) || max < 0)) {
      setFilterError("সর্বোচ্চ দাম সঠিকভাবে লিখুন।");
      return;
    }
    if (min !== null && max !== null && min > max) {
      setFilterError("সর্বনিম্ন দাম সর্বোচ্চ দামের চেয়ে বেশি হতে পারে না।");
      return;
    }

    setFilterError("");
    setApplied({
      ...filters,
      search: filters.search.trim(),
      page: 1,
      limit: applied.limit,
    });
  };

  const handleReset = () => {
    setFilterError("");
    setFilters({ ...EMPTY_FILTERS });
    setApplied({ ...EMPTY_FILTERS, page: 1, limit: 10 });
  };

  const onEnterApply = (e) => {
    if (e.key === "Enter") handleApply();
  };

  // Helpers for table
  const computeMinPrice = (p) => {
    if (typeof p?.minPrice === "number" && Number.isFinite(p.minPrice)) {
      return p.minPrice;
    }
    const prices = (p?.variants || [])
      .map((v) => Number(v.price))
      .filter((v) => Number.isFinite(v) && v > 0);
    return prices.length ? Math.min(...prices) : null;
  };

  const totalStock = (p) =>
    (p?.variants || []).reduce((sum, v) => sum + (Number(v.stock) || 0), 0);

  const showInitialLoading = isLoading && !data;
  const isRefreshing = isFetching && !!data;
  const errorMessage =
    error?.response?.data?.message || error?.message || "ত্রুটি";

  const updateFilter = (key) => (e) =>
    setFilters((f) => ({ ...f, [key]: e.target.value }));

  const inputClass =
    "w-full rounded-xl border border-[#14532D]/15 bg-white px-3 py-2 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25";
  const labelClass =
    "mb-1 block text-xs font-medium text-[#14532D]/60";

  return (
    <div className="mx-auto w-full max-w-7xl">
      <SectionTitle heading="পণ্য ম্যানেজ করুন" />

      {/* Filters */}
      <div className="mb-4 rounded-2xl border border-[#14532D]/10 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search */}
          <div className="sm:col-span-2">
            <label htmlFor="product-search" className={labelClass}>
              সার্চ
            </label>
            <input
              id="product-search"
              type="search"
              value={filters.search}
              onChange={updateFilter("search")}
              onKeyDown={onEnterApply}
              className={inputClass}
              placeholder="পণ্য/টাইপ/ব্র্যান্ড/উৎস খুঁজুন…"
            />
          </div>

          {/* Category */}
          <div>
            <label htmlFor="product-category" className={labelClass}>
              ক্যাটাগরি
            </label>
            <select
              id="product-category"
              value={filters.category}
              onChange={updateFilter("category")}
              className={inputClass}
            >
              {CATEGORY_FILTER_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Origin */}
          <div>
            <label htmlFor="product-origin" className={labelClass}>
              উৎস জেলা
            </label>
            <select
              id="product-origin"
              value={filters.origin}
              onChange={updateFilter("origin")}
              className={inputClass}
            >
              <option value="">সব জেলা</option>
              {ORIGIN_OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          {/* Unit */}
          <div>
            <label htmlFor="product-unit" className={labelClass}>
              ইউনিট
            </label>
            <select
              id="product-unit"
              value={filters.unit}
              onChange={updateFilter("unit")}
              className={inputClass}
            >
              <option value="">সব ইউনিট</option>
              {UNIT_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div>
            <label htmlFor="product-status" className={labelClass}>
              স্ট্যাটাস
            </label>
            <select
              id="product-status"
              value={filters.status}
              onChange={updateFilter("status")}
              className={inputClass}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Featured */}
          <div>
            <label htmlFor="product-featured" className={labelClass}>
              ফিচার্ড
            </label>
            <select
              id="product-featured"
              value={filters.featured}
              onChange={updateFilter("featured")}
              className={inputClass}
            >
              {FEATURED_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div>
            <label htmlFor="product-sort" className={labelClass}>
              সাজান
            </label>
            <select
              id="product-sort"
              value={filters.sort}
              onChange={updateFilter("sort")}
              className={inputClass}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Min/Max Price */}
          <div>
            <label htmlFor="product-min-price" className={labelClass}>
              সর্বনিম্ন দাম (৳)
            </label>
            <input
              id="product-min-price"
              type="number"
              min={0}
              value={filters.minPrice}
              onChange={updateFilter("minPrice")}
              onKeyDown={onEnterApply}
              className={inputClass}
              placeholder="যেমন: 100"
            />
          </div>
          <div>
            <label htmlFor="product-max-price" className={labelClass}>
              সর্বোচ্চ দাম (৳)
            </label>
            <input
              id="product-max-price"
              type="number"
              min={0}
              value={filters.maxPrice}
              onChange={updateFilter("maxPrice")}
              onKeyDown={onEnterApply}
              className={inputClass}
              placeholder="যেমন: 2000"
            />
          </div>

          {/* Apply / Reset */}
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-2">
            <button
              onClick={handleApply}
              type="button"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
            >
              <FiFilter aria-hidden="true" />
              ফিল্টার প্রয়োগ
            </button>
            <button
              onClick={handleReset}
              type="button"
              className="rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
            >
              রিসেট
            </button>
          </div>
        </div>

        {filterError && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {filterError}
          </p>
        )}
      </div>

      {/* Meta / subtle refreshing indicator */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#14532D]/65">
        <span>
          {showInitialLoading
            ? "লোড হচ্ছে…"
            : `মোট: ${total.toLocaleString("bn-BD")} টি পণ্য • পৃষ্ঠা: ${page}/${pages}`}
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

      {/* Error */}
      {isError && (
        <div
          role="alert"
          className={`mb-4 flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 sm:flex-row sm:items-center sm:justify-between ${
            data ? "text-sm" : ""
          }`}
        >
          <div className="flex items-start gap-2">
            <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {data
                ? "রিফ্রেশ ব্যর্থ হয়েছে — সর্বশেষ ডেটা দেখানো হচ্ছে।"
                : `পণ্য লোড করা যায়নি — ${errorMessage}`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#14532D] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90"
          >
            <FiRefreshCw size={15} aria-hidden="true" />
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {/* Initial loading */}
      {showInitialLoading && (
        <div className="rounded-2xl border border-[#14532D]/10 bg-white">
          <LoadingSpinner smallHeight />
        </div>
      )}

      {/* Product Table (kept visible during refetch) */}
      {!showInitialLoading && (data || !isError) && (
        <div
          className={`transition-opacity ${
            isRefreshing ? "opacity-70" : ""
          }`}
        >
          <ProductTable
            items={items}
            page={page}
            limit={applied.limit}
            computeMinPrice={computeMinPrice}
            totalStock={totalStock}
            onEdit={openEdit}
            onDelete={handleDelete}
            isDeleting={deleteMutation.isPending}
          />
        </div>
      )}

      {/* Pagination */}
      {!showInitialLoading && total > 0 && (
        <Pagination
          page={page}
          pages={pages}
          total={total}
          pageSize={applied.limit}
          itemLabel="পণ্য"
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageSizeChange={(size) => {
            setApplied((a) => ({ ...a, page: 1, limit: Number(size) || 10 }));
          }}
          onPageChange={(p) => setApplied((a) => ({ ...a, page: p }))}
        />
      )}

      {/* Edit Modal */}
      <EditProductModal
        product={selectedProduct}
        isOpen={isEditOpen}
        onClose={closeEdit}
      />
    </div>
  );
};

export default ManageProducts;
