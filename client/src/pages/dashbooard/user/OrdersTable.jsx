// src/pages/dashboard/user/OrdersTable.jsx
import { useState } from "react";
import { Link } from "react-router";
import {
  FiExternalLink,
  FiXCircle,
  FiEdit2,
  FiStar,
  FiShoppingBag,
} from "react-icons/fi";
import { STATUS_BADGE, STATUS_LABELS } from "../../../utils/orderStatus";
import { formatTaka } from "../../../utils/format";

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

const OrdersTable = ({ orders = [], onEdit, onCancelRequest, onReview }) => {
  const VISIBLE = 4;

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#14532D]/10 bg-white shadow-sm">
      <table className="min-w-[940px] w-full table-fixed border-collapse">
        <thead>
          <tr className="bg-[#14532D] text-left text-white">
            <Th className="w-28">অর্ডার আইডি</Th>
            <Th className="w-32">তারিখ</Th>
            <Th className="w-[24rem]">পণ্য</Th>
            <Th className="w-24 text-right">মোট</Th>
            <Th className="w-28 text-center">স্ট্যাটাস</Th>
            <Th className="w-60 text-right">অ্যাকশন</Th>
          </tr>
        </thead>
        <tbody>
          {(!Array.isArray(orders) || orders.length === 0) && (
            <tr>
              <Td colSpan={6} className="py-8 text-center text-[#14532D]/50">
                কোনো অর্ডার পাওয়া যায়নি।
              </Td>
            </tr>
          )}

          {Array.isArray(orders) &&
            orders.map((o) => {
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

              const status = normalizeStatus(o.status);
              const showUpdateCancel = status === "pending";
              const showReview =
                (status === "delivered" || status === "completed") &&
                !o.reviewed;

              return (
                <tr
                  key={id}
                  className="border-t border-[#14532D]/10 align-top transition-colors hover:bg-[#FAF6EC]/60"
                >
                  <Td className="font-medium text-[#14532D]">
                    #{String(id).slice(-8)}
                  </Td>
                  <Td>{dateStr}</Td>

                  {/* Products column with brief details */}
                  <Td>
                    {itemsArr.length === 0 ? (
                      <span className="text-[#14532D]/45">
                        কোনো আইটেম নেই
                      </span>
                    ) : (
                      <div className="max-h-40 overflow-y-auto pr-1">
                        {itemsArr.slice(0, VISIBLE).map((it, i) => {
                          const name =
                            it.name || it.productName || `পণ্য ${i + 1}`;
                          const label = it.label || it.variantLabel || null;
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

                        {itemsArr.length > VISIBLE && (
                          <div className="pl-12 pt-0.5 text-xs font-medium text-[#14532D]/60">
                            + আরও {itemsArr.length - VISIBLE} টি পণ্য
                          </div>
                        )}

                        <div className="mt-1 text-xs text-[#14532D]/60">
                          মোট আইটেম: {itemCount.toLocaleString("bn-BD")}
                        </div>
                      </div>
                    )}
                  </Td>

                  <Td className="text-right font-medium text-[#14532D]">
                    {formatTaka(totalAmount)}
                  </Td>
                  <Td className="text-center">
                    <StatusBadge status={status} />
                  </Td>

                  <Td className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <Link
                        to={`/dashboard/my-orders/${id}`}
                        aria-label={`অর্ডার ${id} এর বিস্তারিত দেখুন`}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#14532D]/20 px-2.5 py-1.5 text-xs font-medium text-[#14532D] transition hover:bg-[#14532D]/5"
                        title="বিস্তারিত"
                      >
                        <FiExternalLink size={14} aria-hidden="true" />
                        <span>বিস্তারিত</span>
                      </Link>

                      {showUpdateCancel && (
                        <>
                          <button
                            type="button"
                            onClick={() => onEdit?.(o)}
                            aria-label={`অর্ডার ${id} আপডেট করুন`}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-50"
                          >
                            <FiEdit2 size={14} aria-hidden="true" />
                            আপডেট
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancelRequest?.(o)}
                            aria-label={`অর্ডার ${id} বাতিল করুন`}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50"
                          >
                            <FiXCircle size={14} aria-hidden="true" />
                            বাতিল
                          </button>
                        </>
                      )}

                      {showReview && (
                        <button
                          type="button"
                          onClick={() => onReview?.(o)}
                          aria-label={`অর্ডার ${id} এর রিভিউ দিন`}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#D99A1A]/40 bg-[#D99A1A]/10 px-2.5 py-1.5 text-xs font-medium text-[#8a5f0a] transition hover:bg-[#D99A1A]/20"
                        >
                          <FiStar size={14} aria-hidden="true" />
                          রিভিউ দিন
                        </button>
                      )}
                    </div>
                  </Td>
                </tr>
              );
            })}
        </tbody>
      </table>
    </div>
  );
};

export default OrdersTable;

/* subcomponents */
const Th = ({ children, className = "" }) => (
  <th
    className={`px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85 ${className}`}
  >
    {children}
  </th>
);
const Td = ({ children, className = "", colSpan }) => (
  <td
    colSpan={colSpan}
    className={`px-4 py-3 text-sm text-[#14532D]/80 ${className}`}
  >
    {children}
  </td>
);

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
