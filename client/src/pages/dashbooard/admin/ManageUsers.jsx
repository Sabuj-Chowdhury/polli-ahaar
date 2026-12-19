import { useEffect, useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import {
  FiUser,
  FiSearch,
  FiRefreshCcw,
  FiFilter,
  FiAlertTriangle,
} from "react-icons/fi";

import useAuth from "../../../hooks/useAuth";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import SectionTitle from "../../../components/sectionTitle/SectionTitle";
import LoadingSpinner from "../../../components/spinner/LoadingSpinner";
import { Pagination } from "../../../components/pagination/Pagination";

const ROLE_FILTER_OPTIONS = [
  { value: "", label: "সব রোল" },
  { value: "admin", label: "অ্যাডমিন" },
  { value: "user", label: "ইউজার" },
];

const ROLE_LABELS = {
  admin: "অ্যাডমিন",
  user: "ইউজার",
};

const normalizeRole = (role) =>
  String(role || "user").toLowerCase() === "admin" ? "admin" : "user";

const PAGE_SIZE_OPTIONS = [10, 20, 30, 50];

const inputClass =
  "w-full rounded-xl border border-[#14532D]/15 bg-white px-3 py-2 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25";

const getInitials = (name, email) => {
  const source = String(name || "").trim() || String(email || "").trim();
  if (!source) return "?";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

const UserAvatar = ({ src, name, email }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-[#D99A1A]/50 bg-[#14532D] text-xs font-semibold text-white"
      >
        {getInitials(name, email)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name || email || "ইউজার"}
      loading="lazy"
      onError={() => setFailed(true)}
      referrerPolicy="no-referrer"
      className="h-10 w-10 shrink-0 rounded-full border border-[#14532D]/15 object-cover"
    />
  );
};

const ManageUsers = () => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  // ---- UI state (edit locally, then Apply) ----
  const [filters, setFilters] = useState({
    search: "",
    role: "",
  });

  // ---- Applied params (drive the query) ----
  const [applied, setApplied] = useState({
    search: "",
    role: "",
    page: 1,
    limit: 10,
  });
  const [selectResetTick, setSelectResetTick] = useState(0);

  // Build params for request from APPLIED only
  const params = useMemo(() => {
    const p = {
      page: applied.page,
      limit: applied.limit,
    };
    if (applied.search) p.search = applied.search;
    if (applied.role) p.role = applied.role;
    return p;
  }, [applied]);

  // ---- Query users ----
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["users-admin", params],
    queryFn: async () => {
      const { data } = await axiosSecure.get("/users", { params });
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

  // Clamp page if current page no longer exists
  useEffect(() => {
    if (data && applied.page > pages && !isFetching) {
      setApplied((a) => ({ ...a, page: pages }));
    }
  }, [data, applied.page, pages, isFetching]);

  // ---- Role mutation ----
  const roleMutation = useMutation({
    mutationFn: async ({ userId, role }) =>
      axiosSecure.put(`/user/${userId}/role`, { role }),
    onSuccess: (_res, vars) => {
      toast.success("রোল সফলভাবে আপডেট হয়েছে।");
      if (vars?.email) {
        try {
          localStorage.removeItem(`is_admin:${vars.email}`);
        } catch {
          /* ignore storage errors */
        }
      }
      // Optimistically reflect the new role while the list refetches
      queryClient.setQueriesData({ queryKey: ["users-admin"] }, (old) => {
        if (!old?.items) return old;
        return {
          ...old,
          items: old.items.map((item) =>
            item._id === vars?.userId ? { ...item, role: vars.role } : item
          ),
        };
      });
      queryClient.invalidateQueries({ queryKey: ["users-admin"] });
      queryClient.invalidateQueries({ queryKey: ["isAdmin"] });
    },
    onError: (err) => {
      toast.error(
        err?.response?.data?.message ||
          "রোল আপডেট করা যায়নি। আবার চেষ্টা করুন।"
      );
    },
  });

  // ---- Handlers ----
  const applyFilters = () =>
    setApplied({ ...filters, search: filters.search.trim(), page: 1 });

  const resetFilters = () => {
    const reset = { search: "", role: "" };
    setFilters(reset);
    setApplied({ ...reset, page: 1, limit: 10 });
  };

  const onEnterApply = (e) => {
    if (e.key === "Enter") applyFilters();
  };

  const isSelf = (u) =>
    !!currentUser?.email &&
    !!u?.email &&
    currentUser.email.toLowerCase() === u.email.toLowerCase();

  // Update role with confirmation
  const handleChangeRole = async (u, newRole) => {
    const currentRole = normalizeRole(u.role);
    const nextRole = normalizeRole(newRole);
    if (nextRole === currentRole || roleMutation.isPending) return;

    if (isSelf(u)) {
      toast.error("নিজের রোল পরিবর্তন করা যাবে না।");
      return;
    }

    const displayName = u.name || u.email || "ইউজার";

    const result = await Swal.fire({
      title: "রোল পরিবর্তন নিশ্চিত করুন",
      text: `${displayName} এর রোল "${
        ROLE_LABELS[currentRole]
      }" থেকে "${ROLE_LABELS[nextRole]}" করা হবে।`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#14532D",
      cancelButtonColor: "#6B7280",
      confirmButtonText: "হ্যাঁ, পরিবর্তন করুন",
      cancelButtonText: "বাতিল",
      reverseButtons: true,
    });

    // Force the controlled select to re-render with the stored role
    // (cancel or while the request is pending) until fresh data arrives
    setSelectResetTick((t) => t + 1);

    if (!result.isConfirmed) return;

    roleMutation.mutate({
      userId: u._id,
      role: nextRole,
      email: u.email,
    });
  };

  const showUserDetails = (u) => {
    const role = normalizeRole(u.role);
    const lines = [
      `ইমেইল: ${u.email || "—"}`,
      `রোল: ${ROLE_LABELS[role]}`,
      `ফোন: ${u.phone || "—"}`,
      `ঠিকানা: ${u.address || "—"}`,
    ];
    Swal.fire({
      titleText: u.name || u.email || "ইউজার",
      text: lines.join(" • "),
      icon: "info",
      confirmButtonText: "ঠিক আছে",
      confirmButtonColor: "#14532D",
    });
  };

  const showInitialLoading = isLoading && !data;
  const isRefreshing = isFetching && !!data;
  const errorMessage =
    error?.response?.data?.message || error?.message || "ত্রুটি";

  return (
    <div className="mx-auto w-full max-w-7xl">
      <SectionTitle heading="ইউজার ম্যানেজমেন্ট" />

      {/* Filters */}
      <div className="mb-4 rounded-2xl border border-[#14532D]/10 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* search */}
          <div className="md:col-span-5">
            <label
              htmlFor="user-search"
              className="mb-1 block text-xs font-medium text-[#14532D]/60"
            >
              সার্চ
            </label>
            <div className="relative">
              <FiSearch
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#14532D]/40"
                aria-hidden="true"
              />
              <input
                id="user-search"
                type="search"
                value={filters.search}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value }))
                }
                onKeyDown={onEnterApply}
                className={`${inputClass} pl-9`}
                placeholder="নাম/ইমেইল দিয়ে খুঁজুন…"
              />
            </div>
          </div>

          {/* role filter */}
          <div className="md:col-span-3">
            <label
              htmlFor="user-role-filter"
              className="mb-1 block text-xs font-medium text-[#14532D]/60"
            >
              রোল
            </label>
            <select
              id="user-role-filter"
              value={filters.role}
              onChange={(e) =>
                setFilters((f) => ({ ...f, role: e.target.value }))
              }
              className={inputClass}
            >
              {ROLE_FILTER_OPTIONS.map((r) => (
                <option key={r.value || "all"} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* actions */}
          <div className="flex items-end gap-2 md:col-span-4">
            <button
              type="button"
              onClick={applyFilters}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
            >
              <FiFilter aria-hidden="true" />
              প্রয়োগ করুন
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-2 rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
            >
              <FiRefreshCcw aria-hidden="true" />
              রিসেট
            </button>
          </div>
        </div>
      </div>

      {/* Meta */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#14532D]/65">
        <span>
          {showInitialLoading
            ? "লোড হচ্ছে…"
            : `মোট: ${total.toLocaleString("bn-BD")} জন • পৃষ্ঠা: ${page}/${pages}`}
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
          className="mb-4 flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {data
                ? "রিফ্রেশ ব্যর্থ হয়েছে — সর্বশেষ ডেটা দেখানো হচ্ছে।"
                : `ইউজার লোড করা যায়নি — ${errorMessage}`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#14532D] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90"
          >
            <FiRefreshCcw size={15} aria-hidden="true" />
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

      {/* Users table (kept visible during refetch) */}
      {!showInitialLoading && (data || !isError) && (
        <div
          className={`overflow-x-auto rounded-2xl border border-[#14532D]/10 bg-white shadow-sm transition-opacity ${
            isRefreshing ? "opacity-70" : ""
          }`}
        >
          <table className="min-w-[820px] w-full text-left">
            <thead className="bg-[#14532D] text-white">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
                  #
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
                  ইউজার
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
                  ইমেইল
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
                  রোল
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-white/85">
                  অ্যাকশন
                </th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-[#14532D]/50"
                  >
                    কোনো ইউজার পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                items.map((u, idx) => {
                  const role = normalizeRole(u.role);
                  const self = isSelf(u);
                  const isRowPending =
                    roleMutation.isPending &&
                    roleMutation.variables?.userId === u._id;

                  return (
                    <tr
                      key={u._id || u.email || idx}
                      className={`border-t border-[#14532D]/10 align-middle transition-colors hover:bg-[#FAF6EC]/60 ${
                        isRowPending ? "opacity-70" : ""
                      }`}
                      aria-busy={isRowPending}
                    >
                      <td className="px-4 py-3 text-sm text-[#14532D]/80">
                        {((page - 1) * applied.limit + idx + 1).toLocaleString(
                          "bn-BD"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            key={`${u._id || u.email}-${u.image || ""}`}
                            src={u.image}
                            name={u.name}
                            email={u.email}
                          />
                          <div className="min-w-0">
                            <div className="hind-siliguri-medium flex items-center gap-2 text-[#14532D]">
                              <span className="truncate">
                                {u.name || "—"}
                              </span>
                              {self && (
                                <span className="shrink-0 rounded-full bg-[#D99A1A]/15 px-2 py-0.5 text-[10px] font-medium text-[#8a5f0a]">
                                  আপনি
                                </span>
                              )}
                            </div>
                            {u.address && (
                              <div
                                className="truncate text-xs text-[#14532D]/55"
                                title={u.address}
                              >
                                {u.address}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="block truncate text-sm text-[#14532D]/80"
                          title={u.email || "—"}
                        >
                          {u.email || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            role === "admin"
                              ? "border-[#14532D]/20 bg-[#14532D]/10 text-[#14532D]"
                              : "border-[#14532D]/10 bg-[#FAF6EC] text-[#14532D]/70"
                          }`}
                        >
                          {ROLE_LABELS[role]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <label className="sr-only" htmlFor={`role-${u._id}`}>
                            {u.name || u.email} এর রোল পরিবর্তন করুন
                          </label>
                          <select
                            key={`${u._id}-${role}-${selectResetTick}`}
                            id={`role-${u._id}`}
                            value={role}
                            onChange={(e) =>
                              handleChangeRole(u, e.target.value)
                            }
                            disabled={
                              self || isRowPending || roleMutation.isPending
                            }
                            title={
                              self
                                ? "নিজের রোল পরিবর্তন করা যাবে না"
                                : "রোল পরিবর্তন করুন"
                            }
                            className="rounded-lg border border-[#14532D]/20 bg-white px-3 py-1.5 text-sm text-[#14532D] outline-none transition hover:border-[#14532D]/40 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/30 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-70"
                          >
                            <option value="user">ইউজার</option>
                            <option value="admin">অ্যাডমিন</option>
                          </select>

                          {isRowPending && (
                            <span
                              aria-label="রোল আপডেট হচ্ছে"
                              className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#14532D]/25 border-t-[#14532D]"
                            />
                          )}

                          <button
                            type="button"
                            onClick={() => showUserDetails(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#14532D]/20 px-3 py-1.5 text-sm text-[#14532D] transition hover:bg-[#14532D]/5"
                            title="বিস্তারিত"
                            aria-label={`${u.name || u.email} এর বিস্তারিত দেখুন`}
                          >
                            <FiUser size={15} aria-hidden="true" />
                            বিস্তারিত
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!showInitialLoading && total > 0 && (
        <Pagination
          page={page}
          pages={pages}
          total={total}
          pageSize={applied.limit}
          itemLabel="ইউজার"
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageSizeChange={(size) => {
            setApplied((a) => ({
              ...a,
              page: 1,
              limit: Number(size) || 10,
            }));
          }}
          onPageChange={(p) => setApplied((a) => ({ ...a, page: p }))}
        />
      )}
    </div>
  );
};

export default ManageUsers;
