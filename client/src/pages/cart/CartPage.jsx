import { useState } from "react";
import { Link, useNavigate } from "react-router";
import Swal from "sweetalert2";
import {
  FiArrowRight,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiTrash2,
} from "react-icons/fi";
import useCart from "../../hooks/useCart";
import useAdmin from "../../hooks/useAdmin";
import logoMark from "../../assets/logo-mark.svg";
import { formatNumber, formatTaka } from "../../utils/format";

const CartItemThumb = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-brand-secondary/60 p-3">
        <img
          src={logoMark}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain opacity-80"
        />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
};

const CartPage = () => {
  const { items, removeItem, setQty, subtotal, clearCart } = useCart();
  const totalItems = items.reduce(
    (sum, i) => sum + (Number(i.qty) || 0),
    0
  );

  const navigate = useNavigate();

  // check role
  const { isAdmin, isLoading: adminLoading } = useAdmin();
  const orderDisabled = !adminLoading && isAdmin;

  const handleClearCart = async () => {
    try {
      const result = await Swal.fire({
        title: "কার্ট খালি করবেন?",
        text: "কার্টের সব পণ্য মুছে যাবে।",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "হ্যাঁ, খালি করুন",
        cancelButtonText: "বাতিল",
        confirmButtonColor: "#14532D",
        cancelButtonColor: "#6B5B47",
        reverseButtons: true,
        focusCancel: true,
      });
      if (result.isConfirmed) clearCart();
    } catch {
      if (window.confirm("আপনি কি নিশ্চিতভাবে কার্ট খালি করতে চান?")) {
        clearCart();
      }
    }
  };

  if (!items.length) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <h1 className="noto-serif-bengali-normal mb-5 text-2xl text-brand-forest sm:text-3xl">
          আমার কার্ট
        </h1>
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-secondary text-brand-forest">
            <FiShoppingBag aria-hidden="true" size={28} />
          </div>
          <h2 className="noto-serif-bengali-normal mb-2 text-xl text-brand-ink">
            কার্ট খালি
          </h2>
          <p className="hind-siliguri-regular mb-6 text-brand-neutral-600">
            পণ্য বেছে নিন এবং কার্টে যোগ করুন।
          </p>
          <Link
            to="/all-products"
            className="hind-siliguri-semibold inline-flex items-center gap-2 rounded-xl bg-brand-forest px-4 py-2.5 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            কেনাকাটা শুরু করুন
            <FiArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <h1 className="noto-serif-bengali-normal mb-5 text-2xl text-brand-forest sm:text-3xl">
        আমার কার্ট
      </h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: Items */}
        <div className="space-y-4 lg:col-span-8">
          <ul className="space-y-4">
            {items.map((item) => {
              const qty = Math.min(
                Math.max(1, Number(item.qty) || 1),
                Math.max(1, Number(item.stock) || 1)
              );
              const lineTotal = (Number(item.qty) || 0) * (Number(item.price) || 0);
              const disableMinus = item.qty <= 1 || item.stock <= 0;
              const disablePlus = item.qty >= item.stock || item.stock <= 0;
              const variantSuffix = item.variantLabel
                ? ` (${item.variantLabel})`
                : "";
              const itemLabel = `${item.name || "পণ্য"}${variantSuffix}`;
              const lineKey = `${item.id}-${item.variantLabel ?? ""}`;

              return (
                <li
                  key={lineKey}
                  className="rounded-2xl border border-brand-border bg-brand-surface p-3 shadow-sm sm:p-4"
                >
                  <div className="flex gap-3 sm:gap-4">
                    {/* Image */}
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-brand-border bg-brand-secondary/40 sm:h-24 sm:w-24">
                      <CartItemThumb src={item.image} alt={item.name} />
                    </div>

                    {/* Middle: title, meta, qty */}
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="hind-siliguri-semibold line-clamp-2 text-[15px] leading-snug text-brand-ink sm:text-base">
                            {item.name}
                          </h2>

                          <div className="hind-siliguri-regular mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-brand-neutral-600">
                            {item.variantLabel && (
                              <span className="hind-siliguri-medium rounded-full bg-brand-secondary px-2 py-0.5 text-brand-ink">
                                {item.variantLabel}
                              </span>
                            )}
                            {item.unit && <span>ইউনিট: {item.unit}</span>}
                            <span>দর: {formatTaka(item.price)}</span>
                            {item.stock <= 3 && item.stock > 0 && (
                              <span className="text-red-700">
                                স্টকে মাত্র {formatNumber(item.stock)} টি
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Line total (desktop) */}
                        <div className="hidden shrink-0 text-right sm:block">
                          <div className="hind-siliguri-semibold text-base text-brand-forest">
                            {formatTaka(lineTotal)}
                          </div>
                          <div className="hind-siliguri-regular text-[11px] text-brand-neutral-600">
                            প্রতি ইউনিট: {formatTaka(item.price)}
                          </div>
                        </div>
                      </div>

                      {/* Qty + actions */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setQty(item.id, item.variantLabel, item.qty - 1)
                            }
                            disabled={disableMinus}
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 ${
                              disableMinus
                                ? "cursor-not-allowed border-brand-border text-brand-neutral-600/50"
                                : "border-brand-border text-brand-forest hover:bg-brand-secondary"
                            }`}
                            aria-label={`${itemLabel} পরিমাণ কমান`}
                            title="কমান"
                          >
                            <FiMinus aria-hidden="true" />
                          </button>

                          <span
                            className="hind-siliguri-semibold min-w-[2.25rem] text-center text-brand-ink"
                            aria-label={`${itemLabel} পরিমাণ ${formatNumber(qty)}`}
                          >
                            {formatNumber(qty)}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              setQty(item.id, item.variantLabel, item.qty + 1)
                            }
                            disabled={disablePlus}
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 ${
                              disablePlus
                                ? "cursor-not-allowed border-brand-border text-brand-neutral-600/50"
                                : "border-brand-border text-brand-forest hover:bg-brand-secondary"
                            }`}
                            aria-label={`${itemLabel} পরিমাণ বাড়ান`}
                            title="বাড়ান"
                          >
                            <FiPlus aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="hind-siliguri-semibold text-sm text-brand-forest sm:hidden">
                            {formatTaka(lineTotal)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              removeItem(item.id, item.variantLabel)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1"
                            aria-label={`${itemLabel} কার্ট থেকে মুছুন`}
                          >
                            <FiTrash2 aria-hidden="true" size={14} />
                            মুছুন
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Actions under list */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/all-products"
              className="hind-siliguri-medium rounded-xl border border-brand-border bg-brand-surface px-4 py-2 text-sm text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            >
              কেনাকাটা চালিয়ে যান
            </Link>

            <button
              type="button"
              onClick={handleClearCart}
              className="hind-siliguri-medium rounded-xl border border-red-200 bg-brand-surface px-4 py-2 text-sm text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2"
            >
              কার্ট খালি করুন
            </button>
          </div>
        </div>

        {/* RIGHT: Summary */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm lg:sticky lg:top-20">
            <h2 className="hind-siliguri-semibold mb-4 text-lg text-brand-ink">
              অর্ডার সারাংশ
            </h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="hind-siliguri-regular text-brand-neutral-600">
                  আইটেম (সংখ্যা)
                </span>
                <span className="hind-siliguri-semibold text-brand-ink">
                  {formatNumber(totalItems)} টি
                </span>
              </div>
              <div className="flex justify-between">
                <span className="hind-siliguri-regular text-brand-neutral-600">
                  সাবটোটাল
                </span>
                <span className="hind-siliguri-semibold text-brand-ink">
                  {formatTaka(subtotal)}
                </span>
              </div>
              <div className="flex justify-between border-t border-brand-border pt-2.5 text-base">
                <span className="hind-siliguri-semibold text-brand-ink">
                  মোট পরিশোধ
                </span>
                <span className="hind-siliguri-semibold text-brand-forest">
                  {formatTaka(subtotal)}
                </span>
              </div>
            </div>

            {/* Order button — disabled for admin */}
            <button
              type="button"
              disabled={orderDisabled}
              aria-disabled={orderDisabled}
              aria-describedby={orderDisabled ? "admin-order-note" : undefined}
              title={
                orderDisabled
                  ? "অ্যাডমিন হিসেবে অর্ডার করা যাবে না"
                  : "অর্ডার করুন"
              }
              className={`hind-siliguri-semibold mt-4 w-full rounded-xl px-4 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 ${
                orderDisabled
                  ? "cursor-not-allowed border border-brand-border bg-brand-secondary/60 text-brand-neutral-600"
                  : "bg-brand-forest text-white hover:bg-brand-forest/90"
              }`}
              onClick={() => {
                if (!orderDisabled && !isAdmin) {
                  navigate("/checkout");
                }
              }}
            >
              অর্ডার করুন
            </button>

            {orderDisabled && (
              <p
                id="admin-order-note"
                className="hind-siliguri-regular mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-6 text-amber-800"
              >
                নোট: অ্যাডমিন একাউন্ট দিয়ে অর্ডার করা নিষ্ক্রিয়। দয়া করে
                সাধারণ ক্রেতা একাউন্ট ব্যবহার করুন।
              </p>
            )}

            <p className="hind-siliguri-regular mt-3 text-xs leading-6 text-brand-neutral-600">
              অর্ডার করার আগে পরিমাণ ও ভ্যারিয়েন্ট যাচাই করুন।
            </p>

            {!isAdmin && (
              <p className="hind-siliguri-regular mt-2 text-xs leading-6 text-brand-neutral-600">
                লগইন ছাড়াও ক্যাশ অন ডেলিভারিতে অর্ডার করতে পারবেন।
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
