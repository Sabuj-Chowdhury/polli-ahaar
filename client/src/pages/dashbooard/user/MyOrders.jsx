// src/pages/dashboard/MyOrders.jsx
import { useEffect, useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Link, useLocation } from "react-router";
import toast from "react-hot-toast";
import {
  FiAlertTriangle,
  FiLogIn,
  FiRefreshCw,
  FiShoppingBag,
} from "react-icons/fi";
import useAuth from "../../../hooks/useAuth";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import SectionTitle from "../../../components/sectionTitle/SectionTitle";
import { Pagination } from "../../../components/pagination/Pagination";
import OrdersTable from "./OrdersTable";
import UpdateOrderModal from "../../../components/modal/UpdateOrderModal";
import ReviewModal from "../../../components/modal/ReviewModal";
import ConfirmCancelModal from "../../../components/modal/ConfirmCancelModal";

const PAGE_SIZE_OPTIONS = [10, 20, 30, 50];

const MyOrders = () => {
  const { user, token, loading } = useAuth();
  const axiosSecure = useAxiosSecure();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();

  const onDashboard = pathname.startsWith("/dashboard");

  // modal states
  const [cancelTarget, setCancelTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);

  // table controls
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const qs = useMemo(() => ({ page, limit: pageSize }), [page, pageSize]);

  const email = user?.email || "";
  const canQuery = onDashboard && !loading && !!email && !!token;
  const missingToken = !loading && !!user && !token;

  // ===== Query: my orders =====
  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ["my-orders", email, qs],
    enabled: canQuery,
    queryFn: async () => {
      const { data } = await axiosSecure.get(`/orders/my/${email}`, {
        params: qs,
      });
      return data; // { total, page, limit, pages, items }
    },
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    placeholderData: keepPreviousData,
  });

  const orders = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, data?.pages ?? 1);
  const currentPage = data?.page ?? page;

  // Clamp page if it no longer exists
  useEffect(() => {
    if (data && page > pages && !isFetching) {
      setPage(pages);
    }
  }, [data, page, pages, isFetching]);

  // ===== Mutations =====
  const cancelMutation = useMutation({
    mutationFn: async (orderId) =>
      axiosSecure.patch(`/orders/${orderId}/cancel`),
    onMutate: () => toast.loading("অর্ডার বাতিল হচ্ছে…", { id: "ord-act" }),
    onSuccess: (_data, orderId) => {
      toast.success("অর্ডার বাতিল হয়েছে।", { id: "ord-act" });
      setCancelTarget(null);
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
    },
    onError: (e) => {
      toast.error(e?.response?.data?.message || "অর্ডার বাতিল করা যায়নি।", {
        id: "ord-act",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ orderId, shipping }) =>
      axiosSecure.patch(`/orders/${orderId}`, { shipping }),
    onMutate: () => toast.loading("অর্ডার আপডেট হচ্ছে…", { id: "ord-upd" }),
    onSuccess: (_data, vars) => {
      toast.success("অর্ডার আপডেট হয়েছে।", { id: "ord-upd" });
      setEditTarget(null);
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      queryClient.invalidateQueries({
        queryKey: ["order", vars?.orderId],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
    onError: (e) => {
      toast.error(e?.response?.data?.message || "অর্ডার আপডেট করা যায়নি।", {
        id: "ord-upd",
      });
    },
  });

  // Review mutation
  const reviewMutation = useMutation({
    mutationFn: async (payload) => {
      const { data } = await axiosSecure.post("/review", payload);
      return data;
    },
    onMutate: () => toast.loading("রিভিউ সাবমিট হচ্ছে…", { id: "ord-rev" }),
    onSuccess: (_data, payload) => {
      toast.success("ধন্যবাদ! আপনার রিভিউ যুক্ত হয়েছে।", { id: "ord-rev" });
      setReviewTarget(null);
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      if (payload?.orderId) {
        queryClient.invalidateQueries({
          queryKey: ["order", payload.orderId],
        });
      }
    },
    onError: (e) => {
      toast.error(e?.response?.data?.message || "রিভিউ সাবমিট করা যায়নি।", {
        id: "ord-rev",
      });
    },
  });

  if (!onDashboard) return null;

  const showInitialSkeleton = canQuery && isLoading && !data;
  const isRefreshing = canQuery && isFetching && !!data;
  const errorMessage =
    error?.response?.data?.message || error?.message || "ত্রুটি";

  return (
    <div className="mx-auto w-full max-w-7xl">
      <SectionTitle heading="আমার অর্ডার" />

      {/* Auth / session states */}
      {!loading && !user && (
        <div className="rounded-2xl border border-[#14532D]/10 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#FAF6EC] text-[#14532D]/50">
            <FiLogIn size={22} aria-hidden="true" />
          </div>
          <p className="text-[#14532D]/70">
            অর্ডার দেখতে অনুগ্রহ করে লগইন করুন।
          </p>
          <Link
            to="/login"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90"
          >
            <FiLogIn aria-hidden="true" />
            লগইন করুন
          </Link>
        </div>
      )}

      {missingToken && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              সেশন যাচাই করা যায়নি। অনুগ্রহ করে আবার লগইন করুন।
            </span>
          </div>
          <Link
            to="/login"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90"
          >
            <FiLogIn aria-hidden="true" />
            লগইন করুন
          </Link>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-[#14532D]/10 bg-white p-8 text-center text-sm text-[#14532D]/55">
          লগইন যাচাই হচ্ছে…
        </div>
      )}

      {canQuery && (
        <>
          {/* toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#14532D]/65">
            <div>
              {showInitialSkeleton || isRefreshing
                ? "লোড হচ্ছে…"
                : `মোট অর্ডার: ${total.toLocaleString(
                    "bn-BD"
                  )} • পৃষ্ঠা: ${currentPage}/${pages}`}
            </div>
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

          {/* error */}
          {isError && (
            <div
              role="alert"
              className="mb-4 flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2">
                <FiAlertTriangle
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {data
                    ? "রিফ্রেশ ব্যর্থ হয়েছে — সর্বশেষ ডেটা দেখানো হচ্ছে।"
                    : `অর্ডার লোড করা যায়নি — ${errorMessage}`}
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

          {/* initial loading skeleton */}
          {showInitialSkeleton && (
            <div
              aria-busy="true"
              aria-label="অর্ডার লোড হচ্ছে"
              className="overflow-hidden rounded-2xl border border-[#14532D]/10 bg-white"
            >
              <div className="h-48 animate-pulse bg-[#14532D]/5" />
            </div>
          )}

          {/* empty */}
          {!showInitialSkeleton && !isError && orders.length === 0 && (
            <div className="rounded-2xl border border-[#14532D]/10 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#FAF6EC] text-[#14532D]/50">
                <FiShoppingBag size={22} aria-hidden="true" />
              </div>
              <div className="text-[#14532D]/60">
                কোনো অর্ডার পাওয়া যায়নি।
              </div>
              <Link
                to="/all-products"
                className="mt-4 inline-block rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90"
              >
                কেনাকাটা শুরু করুন
              </Link>
            </div>
          )}

          {/* table (kept visible during refetch) */}
          {!showInitialSkeleton && orders.length > 0 && (
            <>
              <div
                className={`transition-opacity ${
                  isRefreshing ? "opacity-70" : ""
                }`}
              >
                <OrdersTable
                  orders={orders}
                  onEdit={(o) => setEditTarget(o)}
                  onCancelRequest={(o) => setCancelTarget(o)}
                  onReview={(o) => setReviewTarget(o)}
                />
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
                      setPageSize(Number(s) || 10);
                      setPage(1);
                    }}
                    onPageChange={(p) => setPage(p)}
                  />
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Update modal */}
      {editTarget && (
        <UpdateOrderModal
          order={editTarget}
          onClose={() => {
            if (!updateMutation.isPending) setEditTarget(null);
          }}
          onSubmit={(shipping) => {
            const id = editTarget._id || editTarget.id;
            if (!id || updateMutation.isPending) return;
            updateMutation.mutate({ orderId: id, shipping });
          }}
          submitting={updateMutation.isPending}
        />
      )}

      {/* Review modal */}
      {reviewTarget && (
        <ReviewModal
          order={reviewTarget}
          onClose={() => {
            if (!reviewMutation.isPending) setReviewTarget(null);
          }}
          onSubmit={(payload) => {
            if (reviewMutation.isPending) return;
            const orderId =
              payload?.orderId || reviewTarget._id || reviewTarget.id;
            reviewMutation.mutate({
              orderId,
              name: payload?.name || "Anonymous",
              stars: payload?.stars,
              text: payload?.text || "",
              anonymous: !!payload?.anonymous,
            });
          }}
          submitting={reviewMutation.isPending}
        />
      )}

      <ConfirmCancelModal
        open={!!cancelTarget}
        orderId={cancelTarget?._id || cancelTarget?.id}
        submitting={cancelMutation.isPending}
        onClose={() => {
          if (!cancelMutation.isPending) setCancelTarget(null);
        }}
        onConfirm={() => {
          const id = cancelTarget?._id || cancelTarget?.id;
          if (!id || cancelMutation.isPending) return;
          cancelMutation.mutate(id);
        }}
      />
    </div>
  );
};

export default MyOrders;
