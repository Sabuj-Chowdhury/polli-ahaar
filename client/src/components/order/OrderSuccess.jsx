// src/components/order/OrderSuccess.jsx
import { useSearchParams, Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiHome,
  FiPackage,
  FiShoppingBag,
  FiTruck,
} from "react-icons/fi";
import useAuth from "../../hooks/useAuth";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import { STATUS_BADGE, STATUS_LABELS } from "../../utils/orderStatus";
import { formatNumber, formatTaka } from "../../utils/format";

const LAST_ORDER_KEY = "aadi-swad:last-order";

const readLastOrder = () => {
  try {
    const raw = sessionStorage.getItem(LAST_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

const OrderSuccess = () => {
  const [searchParams] = useSearchParams();
  const rawOrderId = (searchParams.get("id") || "").trim();
  const hasOrderId = Boolean(rawOrderId);
  const { user, token } = useAuth();
  const isLoggedIn = Boolean(user?.email && token);
  const axiosSecure = useAxiosSecure();

  const cachedOrder = readLastOrder();
  const cachedOrderId = cachedOrder?.orderId ? String(cachedOrder.orderId) : "";
  const cachedMatchesId =
    !!cachedOrder && (!hasOrderId || cachedOrderId === rawOrderId);
  const fallbackSummary = cachedMatchesId ? cachedOrder : null;

  // /orders/:id is protected: only fetch for logged-in users with an id.
  // Guests use the sessionStorage summary saved by Checkout instead.
  const { data: order, isLoading: orderLoading } = useQuery({
    queryKey: ["order", rawOrderId],
    enabled: isLoggedIn && hasOrderId,
    queryFn: async () => {
      const { data } = await axiosSecure.get(`/orders/${rawOrderId}`);
      return data;
    },
    retry: false,
  });

  const showSuccess = hasOrderId || Boolean(fallbackSummary);

  // ---------- No order id and no cached summary: helpful state, not success ----------
  if (!showSuccess) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center sm:py-16">
        <div className="rounded-3xl border border-brand-border bg-brand-surface p-8 shadow-sm sm:p-10">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-brand-secondary text-brand-forest">
            <FiAlertCircle aria-hidden="true" size={38} />
          </div>
          <h1 className="noto-serif-bengali-normal text-2xl text-brand-forest sm:text-3xl">
            অর্ডারের তথ্য পাওয়া যায়নি
          </h1>
          <p className="hind-siliguri-regular mx-auto mt-3 max-w-lg text-sm leading-7 text-brand-neutral-600 sm:text-base">
            {isLoggedIn
              ? "অর্ডার নম্বর ছাড়া অর্ডারের বিস্তারিত দেখানো সম্ভব নয়। আপনি যদি অর্ডার সম্পন্ন করে থাকেন, নিচের “আমার অর্ডার” পেজে গিয়ে অর্ডারের সর্বশেষ অবস্থা দেখে নিতে পারেন।"
              : "অর্ডার নম্বর ছাড়া অর্ডারের বিস্তারিত দেখানো সম্ভব নয়। আপনি যদি অর্ডার সম্পন্ন করে থাকেন, আমাদের টিম শীঘ্রই আপনার মোবাইল নম্বরে যোগাযোগ করবে।"}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {isLoggedIn ? (
              <>
                <Link
                  to="/dashboard/my-orders"
                  className="hind-siliguri-semibold inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-forest px-5 py-2.5 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"
                >
                  <FiPackage aria-hidden="true" />
                  আমার অর্ডার দেখুন
                </Link>
                <Link
                  to="/all-products"
                  className="hind-siliguri-semibold inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-5 py-2.5 text-sm text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"
                >
                  <FiShoppingBag aria-hidden="true" />
                  আরও পণ্য দেখুন
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/"
                  className="hind-siliguri-semibold inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-forest px-5 py-2.5 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"
                >
                  <FiHome aria-hidden="true" />
                  হোমে ফিরে যান
                </Link>
                <Link
                  to="/all-products"
                  className="hind-siliguri-semibold inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-5 py-2.5 text-sm text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"
                >
                  <FiShoppingBag aria-hidden="true" />
                  আরও পণ্য দেখুন
                </Link>
              </>
            )}
          </div>
          {isLoggedIn && (
            <Link
              to="/"
              className="hind-siliguri-medium mt-4 inline-flex items-center gap-1.5 rounded-lg text-sm text-brand-neutral-600 transition-colors hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            >
              <FiHome aria-hidden="true" />
              হোমে যান
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ---------- Success (fetched order for logged-in users, cached summary for guests) ----------
  const summaryData = order || fallbackSummary;
  const fullId = String(order?._id || rawOrderId || cachedOrderId || "");
  const shortId = fullId.slice(-8);

  const rawTotal =
    summaryData?.amounts?.grandTotal ??
    summaryData?.amounts?.total ??
    summaryData?.grandTotal ??
    summaryData?.total ??
    summaryData?.subtotal;
  const parsedTotal =
    rawTotal !== null && rawTotal !== undefined && rawTotal !== ""
      ? Number(rawTotal)
      : NaN;
  const total = Number.isFinite(parsedTotal) ? parsedTotal : NaN;

  const orderItems = Array.isArray(summaryData?.items) ? summaryData.items : [];
  const shipping =
    summaryData?.shipping && typeof summaryData.shipping === "object"
      ? summaryData.shipping
      : null;
  const paymentMethod = summaryData?.payment?.method || "COD";
  const statusKey = order?.status;
  const statusLabel = statusKey ? STATUS_LABELS[statusKey] : "";
  const statusBadge = statusKey ? STATUS_BADGE[statusKey] : "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 text-center sm:py-16">
      <div className="rounded-3xl border border-brand-border bg-brand-surface p-6 shadow-sm sm:p-10">
        <div className="mb-5 flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border border-brand-gold/30 bg-brand-secondary">
            <FiCheckCircle
              aria-hidden="true"
              size={44}
              className="text-brand-leaf"
            />
          </div>
        </div>

        <h1 className="noto-serif-bengali-normal text-2xl text-brand-forest sm:text-3xl">
          অর্ডার সফল হয়েছে
        </h1>
        <p className="hind-siliguri-regular mx-auto mt-3 max-w-lg text-sm leading-7 text-brand-neutral-600 sm:text-base">
          {isLoggedIn
            ? "আপনার অর্ডার আমরা পেয়েছি। শীঘ্রই আমাদের টিম যোগাযোগ করে অর্ডার নিশ্চিত করবে।"
            : "আপনার অর্ডার আমরা পেয়েছি। লগইন ছাড়াও ক্যাশ অন ডেলিভারিতে অর্ডারটি গ্রহণ করা হয়েছে; শীঘ্রই আমাদের টিম যোগাযোগ করে নিশ্চিত করবে।"}
        </p>

        {(shortId || statusLabel) && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {shortId && (
              <p className="hind-siliguri-regular inline-flex items-center rounded-full border border-brand-border bg-brand-cream px-3.5 py-1.5 text-sm text-brand-neutral-600">
                অর্ডার নম্বর:{" "}
                <span className="hind-siliguri-semibold ml-1 text-brand-forest">
                  #{shortId}
                </span>
              </p>
            )}
            {statusLabel && (
              <span
                className={`hind-siliguri-semibold inline-flex items-center rounded-full border px-3 py-1 text-xs ${statusBadge}`}
              >
                {statusLabel}
              </span>
            )}
          </div>
        )}

        {/* Order summary: fetched order (logged in) or sessionStorage snapshot (guest) */}
        {orderLoading && !summaryData ? (
          <div
            role="status"
            aria-busy="true"
            aria-label="অর্ডারের সারাংশ লোড হচ্ছে"
            className="mt-6 space-y-2 rounded-2xl border border-brand-border bg-brand-cream/60 p-5 text-left"
          >
            <div className="h-4 w-1/3 animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
            <div className="h-3 w-full animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
            <div className="h-3 w-4/5 animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
          </div>
        ) : (
          <>
            {summaryData && (
              <div className="mt-6 rounded-2xl border border-brand-border bg-brand-cream/60 p-5 text-left">
                <h2 className="noto-serif-bengali-normal text-lg text-brand-forest">
                  অর্ডারের সারাংশ
                </h2>

                {orderItems.length > 0 && (
                  <ul className="mt-3 space-y-2 text-sm">
                    {orderItems.map((it, idx) => {
                      const qty = Number(it?.qty) || 1;
                      const price = Number(it?.price);
                      const label = it?.label || it?.variantLabel || "";
                      return (
                        <li
                          key={
                            it?._id ||
                            `${it?.productId || it?.name || "item"}-${idx}`
                          }
                          className="flex justify-between gap-3"
                        >
                          <span className="hind-siliguri-regular text-brand-ink/90">
                            <span className="line-clamp-2">
                              {it?.name || "পণ্য"} {label ? `(${label})` : ""}{" "}
                              × {formatNumber(qty)}
                            </span>
                          </span>
                          {Number.isFinite(price) && (
                            <span className="hind-siliguri-semibold shrink-0 text-brand-ink">
                              {formatTaka(price * qty)}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {Number.isFinite(total) && (
                  <div className="mt-3 flex justify-between border-t border-brand-border pt-3 text-base">
                    <span className="hind-siliguri-semibold text-brand-ink">
                      সর্বমোট
                    </span>
                    <span className="hind-siliguri-semibold text-brand-forest">
                      {formatTaka(total)}
                    </span>
                  </div>
                )}

                <div className="mt-4 space-y-1.5 border-t border-brand-border pt-3 text-sm">
                  {shipping && (
                    <>
                      <p className="hind-siliguri-semibold text-brand-ink">
                        ডেলিভারি তথ্য
                      </p>
                      {shipping.name && (
                        <p className="hind-siliguri-regular break-words text-brand-neutral-600">
                          {shipping.name}
                        </p>
                      )}
                      {shipping.phone && (
                        <p className="hind-siliguri-regular break-words text-brand-neutral-600">
                          {shipping.phone}
                        </p>
                      )}
                      {shipping.email && (
                        <p className="hind-siliguri-regular break-words text-brand-neutral-600">
                          {shipping.email}
                        </p>
                      )}
                      {shipping.address && (
                        <p className="hind-siliguri-regular break-words leading-6 text-brand-neutral-600">
                          {shipping.address}
                        </p>
                      )}
                    </>
                  )}
                  <p className="hind-siliguri-regular flex flex-wrap items-center gap-x-1.5 gap-y-1 pt-1 text-brand-neutral-600">
                    <FiTruck
                      aria-hidden="true"
                      className="shrink-0 text-brand-forest"
                    />
                    পেমেন্ট:{" "}
                    <span className="hind-siliguri-semibold text-brand-forest">
                      {paymentMethod === "COD"
                        ? "ক্যাশ অন ডেলিভারি (COD)"
                        : paymentMethod}
                    </span>
                  </p>
                </div>

                {order && (
                  <p className="hind-siliguri-regular mt-3 text-xs leading-6 text-brand-neutral-600">
                    অর্ডারের সর্বশেষ অবস্থা “আমার অর্ডার” পেজে দেখতে পারবেন।
                  </p>
                )}
              </div>
            )}

            {!order && (
              <div className="mt-4 rounded-2xl border border-brand-border bg-brand-cream/60 p-5 text-left">
                <h2 className="hind-siliguri-semibold flex items-center gap-2 text-base text-brand-forest">
                  <FiClock aria-hidden="true" />
                  পরবর্তী ধাপ
                </h2>
                <ul className="hind-siliguri-regular mt-2 space-y-1.5 text-sm leading-7 text-brand-neutral-600">
                  <li>আমাদের টিম আপনার অর্ডার যাচাই করবে।</li>
                  <li>প্রয়োজনে ফোনে অর্ডার নিশ্চিত করা হবে।</li>
                  <li>
                    পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারিতে টাকা পরিশোধ করবেন।
                  </li>
                </ul>
              </div>
            )}
          </>
        )}

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
          {isLoggedIn ? (
            <>
              <Link
                to="/dashboard/my-orders"
                className="hind-siliguri-semibold inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-forest px-5 py-2.5 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"
              >
                <FiPackage aria-hidden="true" />
                আমার অর্ডার দেখুন
              </Link>
              <Link
                to="/all-products"
                className="hind-siliguri-semibold inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-5 py-2.5 text-sm text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"
              >
                <FiShoppingBag aria-hidden="true" />
                আরও পণ্য দেখুন
              </Link>
              <Link
                to="/"
                className="hind-siliguri-medium inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm text-brand-neutral-600 transition-colors hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"
              >
                <FiHome aria-hidden="true" />
                হোমে যান
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/"
                className="hind-siliguri-semibold inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-forest px-5 py-2.5 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"
              >
                <FiHome aria-hidden="true" />
                হোমে ফিরে যান
              </Link>
              <Link
                to="/all-products"
                className="hind-siliguri-semibold inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-5 py-2.5 text-sm text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"
              >
                <FiShoppingBag aria-hidden="true" />
                আরও পণ্য দেখুন
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderSuccess;
