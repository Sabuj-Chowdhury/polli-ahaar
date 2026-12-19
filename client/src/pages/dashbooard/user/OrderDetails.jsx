// src/pages/dashboard/OrderDetails.jsx
import { useState } from "react";
import { useParams, Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  FiArrowLeft,
  FiRefreshCw,
  FiAlertTriangle,
  FiShoppingBag,
  FiMapPin,
  FiCreditCard,
  FiCheck,
  FiXCircle,
} from "react-icons/fi";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import useAdmin from "../../../hooks/useAdmin";
import SectionTitle from "../../../components/sectionTitle/SectionTitle";
import LoadingSpinner from "../../../components/spinner/LoadingSpinner";
import { formatTaka } from "../../../utils/format";
import { STATUS_BADGE, STATUS_LABELS } from "../../../utils/orderStatus";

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

const TIMELINE_STEPS = [
  { key: "pending", label: "পেন্ডিং" },
  { key: "processing", label: "প্রসেস হচ্ছে" },
  { key: "shipped", label: "শিপড" },
  { key: "delivered", label: "ডেলিভারড" },
  { key: "completed", label: "সম্পন্ন" },
];

const normalizeStatus = (s) =>
  String(s || "pending")
    .trim()
    .toLowerCase() || "pending";

const getStatusLabel = (status) => {
  const key = normalizeStatus(status);
  const map = STATUS_LABELS || {};
  return map[key] || map[key.toUpperCase()] || FALLBACK_LABELS[key] || key;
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

const toNumberOrNull = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const num = Number(v);
  return Number.isFinite(num) ? num : null;
};

const ItemImage = ({ src, name }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-[#14532D]/10 bg-[#FAF6EC] text-[#14532D]/35"
      >
        <FiShoppingBag size={20} />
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
      className="h-14 w-14 shrink-0 rounded-xl border border-[#14532D]/10 bg-white object-cover"
    />
  );
};

const OrderDetails = () => {
  const { id } = useParams();
  const axiosSecure = useAxiosSecure();
  const { isAdmin } = useAdmin();

  const backPath = isAdmin ? "/dashboard/manage-order" : "/dashboard/my-orders";

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["order", id],
    enabled: !!id,
    retry: false,
    queryFn: async () => {
      const { data } = await axiosSecure.get(`/orders/${id}`);
      return data; // order doc
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-4xl">
        <div className="rounded-2xl border border-[#14532D]/10 bg-white">
          <LoadingSpinner smallHeight />
        </div>
      </div>
    );
  }

  if (isError) {
    const message =
      error?.response?.data?.message || error?.message || "ত্রুটি";
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <BackLink to={backPath} />
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>অর্ডার লোড করা যায়নি — {message}</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90"
          >
            <FiRefreshCw size={15} aria-hidden="true" />
            আবার চেষ্টা করুন
          </button>
        </div>
      </div>
    );
  }

  const order = data?.order || data;

  if (!order || (!order._id && !order.id && !order.items)) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <BackLink to={backPath} />
        <div className="rounded-2xl border border-[#14532D]/10 bg-white p-10 text-center text-[#14532D]/55">
          অর্ডারটি পাওয়া যায়নি।
        </div>
      </div>
    );
  }

  const orderId = order._id || order.id || id || "";
  const created = order.createdAt ? new Date(order.createdAt) : null;
  const dateStr =
    created && !Number.isNaN(created.getTime())
      ? created.toLocaleDateString("bn-BD", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "—";
  const timeStr =
    created && !Number.isNaN(created.getTime())
      ? created.toLocaleTimeString("bn-BD", {
          hour: "numeric",
          minute: "2-digit",
        })
      : "";

  const status = normalizeStatus(order.status);
  const items = Array.isArray(order.items) ? order.items : [];
  const itemsSubtotal = items.reduce(
    (sum, it) => sum + (Number(it.qty) || 0) * (Number(it.price) || 0),
    0
  );
  const subtotal = toNumberOrNull(order.amounts?.subtotal) ?? itemsSubtotal;
  const grandTotal =
    toNumberOrNull(order.amounts?.grandTotal) ??
    toNumberOrNull(order.total) ??
    subtotal;
  const delivery = toNumberOrNull(
    order.amounts?.delivery ??
      order.amounts?.deliveryCharge ??
      order.amounts?.shipping
  );
  const discount = toNumberOrNull(order.amounts?.discount);
  const paymentMethod =
    order.payment?.method ||
    (typeof order.payment === "string" ? order.payment : "") ||
    order.paymentMethod ||
    "—";

  const shipping = order.shipping || {};
  const isCancelled = status === "cancelled";
  const currentStep = TIMELINE_STEPS.findIndex((s) => s.key === status);

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-2">
        <BackLink to={backPath} />
      </div>

      <SectionTitle heading={`অর্ডার #${String(orderId).slice(-8)}`} />

      <div className="space-y-5">
        {/* Summary Card */}
        <div className="rounded-2xl border border-[#14532D]/10 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 border-b border-[#14532D]/10 pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[#14532D]/50">
                অর্ডার আইডি
              </p>
              <p className="mt-0.5 break-all font-mono text-sm text-[#14532D]">
                #{String(orderId)}
              </p>
              <p className="mt-2 text-sm text-[#14532D]/65">
                {dateStr}
                {timeStr ? ` • ${timeStr}` : ""}
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <StatusBadge status={status} />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6EC] px-3 py-1 text-xs font-medium text-[#14532D]/75">
                <FiCreditCard size={13} aria-hidden="true" />
                পেমেন্ট: {paymentMethod}
              </span>
            </div>
          </div>

          {/* Status timeline */}
          {!isCancelled ? (
            <div
              className="border-b border-[#14532D]/10 py-5"
              aria-label="অর্ডারের অগ্রগতি"
            >
              <ol className="flex items-start justify-between gap-1">
                {TIMELINE_STEPS.map((step, idx) => {
                  const reached = currentStep >= 0 && idx <= currentStep;
                  const isCurrent = idx === currentStep;
                  return (
                    <li
                      key={step.key}
                      className="flex flex-1 flex-col items-center text-center"
                    >
                      <div className="flex w-full items-center">
                        <span
                          aria-hidden="true"
                          className={`h-0.5 flex-1 rounded ${
                            idx === 0
                              ? "bg-transparent"
                              : reached
                              ? "bg-[#16A34A]"
                              : "bg-[#14532D]/10"
                          }`}
                        />
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-[10px] font-semibold transition ${
                            reached
                              ? isCurrent
                                ? "border-[#D99A1A] bg-[#D99A1A] text-white shadow-sm"
                                : "border-[#14532D] bg-[#14532D] text-white"
                              : "border-[#14532D]/15 bg-white text-[#14532D]/35"
                          }`}
                        >
                          {reached && !isCurrent ? (
                            <FiCheck size={13} aria-hidden="true" />
                          ) : (
                            <span>{(idx + 1).toLocaleString("bn-BD")}</span>
                          )}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`h-0.5 flex-1 rounded ${
                            idx === TIMELINE_STEPS.length - 1
                              ? "bg-transparent"
                              : idx < currentStep
                              ? "bg-[#16A34A]"
                              : "bg-[#14532D]/10"
                          }`}
                        />
                      </div>
                      <span
                        className={`mt-1.5 text-[11px] leading-tight sm:text-xs ${
                          isCurrent
                            ? "font-semibold text-[#14532D]"
                            : reached
                            ? "text-[#14532D]/75"
                            : "text-[#14532D]/40"
                        }`}
                      >
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : (
            <div className="flex items-center gap-2 border-b border-[#14532D]/10 py-4 text-sm text-red-700">
              <FiXCircle aria-hidden="true" />
              এই অর্ডারটি বাতিল করা হয়েছে।
            </div>
          )}

          {/* Amounts */}
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between text-[#14532D]/70">
              <span>সাবটোটাল</span>
              <span>{formatTaka(subtotal)}</span>
            </div>
            {delivery !== null && (
              <div className="flex items-center justify-between text-[#14532D]/70">
                <span>ডেলিভারি চার্জ</span>
                <span>{formatTaka(delivery)}</span>
              </div>
            )}
            {discount !== null && discount > 0 && (
              <div className="flex items-center justify-between text-[#16A34A]">
                <span>ছাড়</span>
                <span>− {formatTaka(discount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-dashed border-[#14532D]/15 pt-2 text-base font-semibold text-[#14532D]">
              <span>সর্বমোট</span>
              <span>{formatTaka(grandTotal)}</span>
            </div>
          </div>
        </div>

        {/* Shipping Card */}
        <div className="rounded-2xl border border-[#14532D]/10 bg-white p-5 shadow-sm sm:p-6">
          <h4 className="hind-siliguri-semibold mb-3 flex items-center gap-2 text-base text-[#14532D]">
            <FiMapPin aria-hidden="true" />
            ডেলিভারি তথ্য
          </h4>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#14532D]/50">নাম</dt>
              <dd className="break-words text-[#14532D]/85">
                {shipping.name || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#14532D]/50">মোবাইল</dt>
              <dd className="break-words text-[#14532D]/85">
                {shipping.phone || "—"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#14532D]/50">ঠিকানা</dt>
              <dd className="break-words text-[#14532D]/85">
                {shipping.address || "—"}
              </dd>
            </div>
            {shipping.email && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#14532D]/50">ইমেইল</dt>
                <dd className="break-all text-[#14532D]/85">
                  {shipping.email}
                </dd>
              </div>
            )}
            {shipping.note && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#14532D]/50">
                  অতিরিক্ত নির্দেশনা
                </dt>
                <dd className="break-words whitespace-pre-wrap text-[#14532D]/85">
                  {shipping.note}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Items List */}
        <div className="rounded-2xl border border-[#14532D]/10 bg-white p-5 shadow-sm sm:p-6">
          <h4 className="hind-siliguri-semibold mb-3 flex items-center gap-2 text-base text-[#14532D]">
            <FiShoppingBag aria-hidden="true" />
            পণ্যের তালিকা
          </h4>
          {items.length === 0 ? (
            <p className="py-4 text-center text-sm text-[#14532D]/50">
              কোনো পণ্য নেই।
            </p>
          ) : (
            <div className="divide-y divide-[#14532D]/10">
              {items.map((it, idx) => {
                const name =
                  it.name || it.productName || `পণ্য ${idx + 1}`;
                const label = it.label || it.variantLabel || "—";
                const img = it.imageUrl || it.image || "";
                const qty = Number(it.qty) || 0;
                const price = Number(it.price) || 0;

                return (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <ItemImage src={img} name={name} />
                      <div className="min-w-0">
                        <p
                          className="break-words font-medium text-[#14532D]"
                          title={name}
                        >
                          {name}
                        </p>
                        <p className="text-sm text-[#14532D]/55">{label}</p>
                        <p className="mt-0.5 text-sm text-[#14532D]/65">
                          {qty.toLocaleString("bn-BD")} × {formatTaka(price)}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-sm font-semibold text-[#14532D]">
                      {formatTaka(qty * price)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {isFetching && (
          <p className="text-center text-xs text-[#14532D]/45">
            আপডেট হচ্ছে…
          </p>
        )}
      </div>
    </div>
  );
};

const BackLink = ({ to }) => (
  <Link
    to={to}
    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] transition hover:underline"
  >
    <FiArrowLeft aria-hidden="true" /> ফিরে যান
  </Link>
);

const StatusBadge = ({ status }) => {
  const key = normalizeStatus(status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getStatusBadge(
        key
      )}`}
    >
      {getStatusLabel(key)}
    </span>
  );
};

export default OrderDetails;
