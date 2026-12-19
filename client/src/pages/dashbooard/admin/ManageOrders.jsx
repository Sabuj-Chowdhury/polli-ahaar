// src/pages/dashboard/admin/ManageOrders.jsx
import { useEffect, useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Link } from "react-router";
import {
  FiExternalLink,
  FiTrash2,
  FiRotateCcw,
  FiRefreshCw,
  FiAlertTriangle,
  FiShoppingBag,
  FiSearch,
} from "react-icons/fi";
import toast from "react-hot-toast";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import SectionTitle from "../../../components/sectionTitle/SectionTitle";
import { Pagination } from "../../../components/pagination/Pagination";
import ConfirmDeleteModal from "../../../components/modal/ConfirmDeleteModal";
import StatusSelect from "./StatusSelect";
import { formatTaka } from "../../../utils/format";
import {
  ORDER_STATUSES,
  STATUS_BADGE,
  STATUS_LABELS,
} from "../../../utils/orderStatus";

/* debounce helper */
const useDebounced = (value, delay = 400) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
};

const FALLBACK_STATUS_ORDER = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
];

const FALLBACK_LABELS = {
  pending: "পেন্ডিং",
  processing: "প্রসেস হচ্ছে",
  shipped: "শিপড",
  delivered: "ডেলিভারড",
  completed: "সম্পন্ন",
  cancelled: "বাতিল",
};

const FALLBACK_BADGES = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  processing: "bg-blue-50 text-blue-700 border-blue-200",
  shipped: "bg-violet-50 text-violet-700 border-violet-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-[#14532D]/10 text-[#14532D] border-[#14532D]/20",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

const normalizeStatus = (s) => String(s || "pending").toLowerCase();

const getStatusLabel = (status) => {
  const key = normalizeStatus(status);
  const map = STATUS_LABELS || {};
  return (
    map[key] ||
    map[key.toUpperCase()] ||
    FALLBACK_LABELS[key] ||
    key
  );
};

const getStatusBadge = (status) => {
  const key = normalizeStatus(status);
  const map = STATUS_BADGE || {};
  return (
    map[key] ||
    map[key.toUpperCase()] ||
    FALLBACK_BADGES[key] ||
    FALLBACK_BADGES.pending
  );
};

const STATUS_FILTER_OPTIONS = (() => {
  const source = Array.isArray(ORDER_STATUSES) ? ORDER_STATUSES : [];
  const mapped = source
    .map((item) => {
      const value = String(
        typeof item === "string" ? item : item?.value ?? ""
      )
        .trim()
        .toLowerCase();
      return value
        ? {
            value,
            label:
              (typeof item === "object" && item?.label) ||
              getStatusLabel(value),
          }
        : null;
    })
    .filter(Boolean);
  if (mapped.length) return mapped;
  return FALLBACK_STATUS_ORDER.map((value) => ({
    value,
    label: getStatusLabel(value),
  }));
})();

const PAGE_SIZE_OPTIONS = [10, 20, 30, 50, 100];

const ManageOrders = () => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();

  // filters
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [statusResetTick, setStatusResetTick] = useState(0);

  const dSearch = useDebounced(search, 500);

  const qs = useMemo(
    () => ({ page, limit: pageSize, search: dSearch, status, sort }),
    [page, pageSize, dSearch, status, sort]
  );

  // load
  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ["admin-orders", qs],
    queryFn: async () => {
      const { data } = await axiosSecure.get("/orders", { params: qs });
      return data;
    },
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    staleTime: 0,
    retry: 1,
  });

  const orders = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, data?.pages ?? 1);
  const currentPage = data?.page ?? page;

  // Clamp page if the current page no longer exists (e.g. after delete)
  useEffect(() => {
    if (data && page > pages && !isFetching) {
      setPage(pages);
    }
  }, [data, page, pages, isFetching]);

  // reset filters
  const onReset = () => {
    setSearch("");
    setStatus("");
    setSort("newest");
    setPageSize(20);
    setPage(1);
  };

  /* ----- Mutations ----- */
  const statusMutation = useMutation({
    mutationFn: async ({ orderId, status }) =>
      axiosSecure.patch(`/orders/${orderId}/status`, { status }),
    onMutate: () =>
      toast.loading("স্ট্যাটাস আপডেট হচ্ছে…", { id: "ord-status" }),
    onSuccess: (_res, vars) => {
      toast.success("স্ট্যাটাস আপডেট হয়েছে।", { id: "ord-status" });
      // Reflect the new status immediately while the list refetches
      queryClient.setQueriesData({ queryKey: ["admin-orders"] }, (old) => {
        if (!old?.items) return old;
        return {
          ...old,
          items: old.items.map((o) =>
            (o._id || o.id || o.orderId) === vars.orderId
              ? { ...o, status: vars.status }
              : o
          ),
        };
      });
      queryClient.setQueryData(["order", vars.orderId], (old) => {
        if (!old) return old;
        if (old.order) {
          return { ...old, order: { ...old.order, status: vars.status } };
        }
        return { ...old, status: vars.status };
      });
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      queryClient.invalidateQueries({ queryKey: ["order"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
    },
    onError: (e) => {
      toast.error(e?.response?.data?.message || "স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।", {
        id: "ord-status",
      });
      // Force controlled selects to snap back to their server value
      setStatusResetTick((t) => t + 1);
    },
  });

  // delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const deleteMutation = useMutation({
    mutationFn: async (orderId) => axiosSecure.delete(`/orders/${orderId}`),
    onMutate: () => toast.loading("অর্ডার ডিলিট হচ্ছে…", { id: "ord-del" }),
    onSuccess: () => {
      toast.success("অর্ডার ডিলিট হয়েছে।", { id: "ord-del" });
      setDeleteTarget(null);
      // If this was the last row on a page > 1, step back a page
      if (orders.length <= 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      }
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      queryClient.invalidateQueries({ queryKey: ["order"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
    },
    onError: (e) => {
      toast.error(e?.response?.data?.message || "অর্ডার ডিলিট ব্যর্থ হয়েছে।", {
        id: "ord-del",
      });
    },
  });

  const showInitialSkeleton = isLoading && !data;
  const isRefreshing = isFetching && !!data;
  const errorMessage =
    error?.response?.data?.message || error?.message || "ত্রুটি";

  return (
    <div className="mx-auto w-full max-w-7xl">
      <SectionTitle heading="অর্ডার ম্যানেজমেন্ট" />

      {/* Filters */}
      <div className="mb-4 rounded-2xl border border-[#14532D]/10 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative sm:col-span-2">
            <FiSearch
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#14532D]/40"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="অর্ডার সার্চ করুন"
              placeholder="সার্চ: নাম, ইমেইল, মোবাইল, ঠিকানা, আইডি…"
              className="w-full rounded-xl border border-[#14532D]/15 bg-white py-2 pl-9 pr-3 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="স্ট্যাটাস অনুযায়ী ফিল্টার করুন"
            className="rounded-xl border border-[#14532D]/15 bg-white px-3 py-2 text-sm text-[#14532D] outline-none transition focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
          >
            <option value="">সব স্ট্যাটাস</option>
            {STATUS_FILTER_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="সাজানোর ক্রম"
            className="rounded-xl border border-[#14532D]/15 bg-white px-3 py-2 text-sm text-[#14532D] outline-none transition focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
          >
            <option value="newest">নতুন আগে</option>
            <option value="oldest">পুরনো আগে</option>
          </select>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#14532D]/20 px-3 py-2 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
            title="ফিল্টার রিসেট করুন"
          >
            <FiRotateCcw aria-hidden="true" />
            রিসেট
          </button>
        </div>
      </div>

      {/* meta */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#14532D]/65">
        <span>
          {showInitialSkeleton || isRefreshing
            ? "লোড হচ্ছে…"
            : `মোট: ${total.toLocaleString("bn-BD")} • পৃষ্ঠা: ${currentPage}/${pages}`}
        </span>
        {isRefreshing && !showInitialSkeleton && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14532D]/5 px-2.5 py-1 text-xs font-medium text-[#14532D]">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-[#14532D]/30 border-t-[#14532D]"
            />
            আপডেট হচ্ছে…
          </span>
        )}
      </div>

      {/* Error state */}
      {isError && (
        <div
          role="alert"
          className="mb-4 flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>অর্ডার লোড করা যায়নি — {errorMessage}</span>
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

      {/* Initial loading skeleton */}
      {showInitialSkeleton && (
        <div
          aria-busy="true"
          aria-label="অর্ডার লোড হচ্ছে"
          className="overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white"
        >
          <div className="h-48 animate-pulse bg-[#14532D]/5" />
        </div>
      )}

      {/* Empty */}
      {!showInitialSkeleton && !isError && orders.length === 0 && (
        <div className="rounded-2xl border border-[#14532D]/10 bg-white p-10 text-center text-[#14532D]/55">
          কোনো অর্ডার পাওয়া যায়নি।
        </div>
      )}

      {/* Table (kept visible while refetching) */}
      {!showInitialSkeleton && orders.length > 0 && (
        <>
          <div
            className={`overflow-x-auto rounded-2xl border border-[#14532D]/10 bg-white shadow-sm transition-opacity ${
              isRefreshing ? "opacity-70" : ""
            }`}
          >
            <table className="min-w-[1040px] w-full table-fixed border-collapse">
              <thead>
                <tr className="bg-[#14532D] text-left text-white">
                  <Th className="w-28">অর্ডার আইডি</Th>
                  <Th className="w-32">তারিখ</Th>
                  <Th className="w-24 text-right">মোট</Th>
                  <Th className="w-[26rem]">পণ্য</Th>
                  <Th className="w-36">গ্রাহক</Th>
                  <Th className="w-28 text-center">স্ট্যাটাস</Th>
                  <Th className="w-36 text-center">স্ট্যাটাস পরিবর্তন</Th>
                  <Th className="w-40 text-center">অ্যাকশন</Th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const id = o._id || o.id || o.orderId || "";
                  const created =
                    o.createdAt || o.timeStamp
                      ? new Date(o.createdAt || o.timeStamp)
                      : null;
                  const dateStr =
                    created && !Number.isNaN(created.getTime())
                      ? created.toLocaleDateString("bn-BD", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                      : "—";

                  const itemsArr = Array.isArray(o.items) ? o.items : [];
                  const itemCount = itemsArr.reduce(
                    (s, it) => s + (Number(it.qty) || 0),
                    0
                  );

                  const totalAmount =
                    o.amounts?.grandTotal ??
                    o.total ??
                    o.subtotal ??
                    itemsArr.reduce(
                      (s, it) =>
                        s + (Number(it.qty) || 0) * (Number(it.price) || 0),
                      0
                    );

                  const rowStatus = normalizeStatus(o.status);
                  const isRowPending =
                    statusMutation.isPending &&
                    statusMutation.variables?.orderId === id;

                  return (
                    <tr
                      key={id}
                      className="border-t border-[#14532D]/10 align-top transition-colors hover:bg-[#FAF6EC]/60"
                    >
                      <Td className="pt-3 font-medium text-[#14532D]">
                        #{String(id).slice(-8)}
                      </Td>
                      <Td className="pt-3">{dateStr}</Td>
                      <Td className="pt-3 text-right font-medium">
                        {formatTaka(totalAmount)}
                      </Td>

                      {/* Products column: show ALL items (scrollable if long) */}
                      <Td>
                        {itemsArr.length === 0 ? (
                          <span className="text-sm text-[#14532D]/45">
                            কোনো আইটেম নেই
                          </span>
                        ) : (
                          <div className="max-h-40 overflow-y-auto pr-1">
                            {itemsArr.map((it, i) => {
                              const name =
                                it.name || it.productName || `পণ্য ${i + 1}`;
                              const label =
                                it.label || it.variantLabel || null;
                              const img = it.imageUrl || it.image || "";
                              const qty = Number(it.qty) || 0;
                              return (
                                <div
                                  key={i}
                                  className="flex items-center gap-3 py-1"
                                >
                                  <ItemThumb src={img} name={name} />
                                  <div className="min-w-0">
                                    <div
                                      className="truncate font-medium text-[#14532D]"
                                      title={name}
                                    >
                                      {name}
                                      {label ? (
                                        <span className="font-normal text-[#14532D]/55">
                                          {" "}
                                          ({label})
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="text-xs text-[#14532D]/60">
                                      পরিমাণ: {qty.toLocaleString("bn-BD")}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                            <div className="mt-1 text-xs text-[#14532D]/60">
                              মোট আইটেম: {itemCount.toLocaleString("bn-BD")}
                            </div>
                          </div>
                        )}
                      </Td>

                      {/* Customer */}
                      <Td>
                        <div
                          className="truncate text-[#14532D]"
                          title={o?.shipping?.name || "—"}
                        >
                          {o?.shipping?.name || "—"}
                        </div>
                        <div
                          className="truncate text-xs text-[#14532D]/55"
                          title={
                            o?.shipping?.phone || o?.shipping?.email || "—"
                          }
                        >
                          {o?.shipping?.phone || o?.shipping?.email || "—"}
                        </div>
                      </Td>

                      {/* Status badge column */}
                      <Td className="text-center">
                        <StatusBadge status={rowStatus} />
                      </Td>

                      {/* Status change dropdown column */}
                      <Td className="text-center">
                        <div className="inline-flex items-center gap-2">
                          <StatusSelect
                            key={`${id}-${
                              isRowPending
                                ? statusMutation.variables?.status
                                : rowStatus
                            }-${statusResetTick}`}
                            value={
                              isRowPending
                                ? statusMutation.variables?.status
                                : rowStatus
                            }
                            disabled={
                              statusMutation.isPending ||
                              deleteMutation.isPending
                            }
                            onChange={(val) => {
                              if (!val || val === rowStatus) return;
                              statusMutation.mutate({ orderId: id, status: val });
                            }}
                          />
                          {isRowPending && (
                            <span
                              aria-label="স্ট্যাটাস আপডেট হচ্ছে"
                              className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#14532D]/25 border-t-[#14532D]"
                            />
                          )}
                        </div>
                      </Td>

                      {/* Actions */}
                      <Td className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/dashboard/manage-order/${id}`}
                            aria-label={`অর্ডার ${id} এর বিস্তারিত দেখুন`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#14532D]/20 px-2.5 py-1.5 text-sm text-[#14532D] transition hover:bg-[#14532D]/5"
                          >
                            <FiExternalLink aria-hidden="true" />
                            বিস্তারিত
                          </Link>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(o)}
                            disabled={deleteMutation.isPending}
                            aria-label={`অর্ডার ${id} ডিলিট করুন`}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-sm text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                            title="অর্ডার ডিলিট"
                          >
                            <FiTrash2 aria-hidden="true" />
                            ডিলিট
                          </button>
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {total > 0 && (
            <div className="mt-4">
              <Pagination
                page={currentPage}
                pages={pages}
                total={total}
                pageSize={pageSize}
                itemLabel="অর্ডার"
                pageSizeOptions={PAGE_SIZE_OPTIONS}
                onPageSizeChange={(s) => {
                  setPageSize(Number(s) || 20);
                  setPage(1);
                }}
                onPageChange={(p) => setPage(p)}
              />
            </div>
          )}
        </>
      )}

      {/* Delete modal */}
      <ConfirmDeleteModal
        open={!!deleteTarget}
        orderId={deleteTarget?._id || deleteTarget?.id}
        submitting={deleteMutation.isPending}
        onClose={() => {
          if (!deleteMutation.isPending) setDeleteTarget(null);
        }}
        onConfirm={() => {
          const id = deleteTarget?._id || deleteTarget?.id;
          if (!id || deleteMutation.isPending) return;
          deleteMutation.mutate(id);
        }}
      />
    </div>
  );
};

export default ManageOrders;

/* helpers */
const Th = ({ children, className = "" }) => (
  <th
    className={`px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85 ${className}`}
  >
    {children}
  </th>
);
const Td = ({ children, className = "" }) => (
  <td className={`px-4 py-3 text-sm text-[#14532D]/80 ${className}`}>
    {children}
  </td>
);

const ItemThumb = ({ src, name }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-[#14532D]/10 bg-[#FAF6EC] text-[#14532D]/40"
      >
        <FiShoppingBag size={15} />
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
      className="h-9 w-9 shrink-0 rounded-md border border-[#14532D]/10 bg-white object-cover"
    />
  );
};

const StatusBadge = ({ status }) => {
  const key = normalizeStatus(status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusBadge(
        key
      )}`}
    >
      {getStatusLabel(key)}
    </span>
  );
};
