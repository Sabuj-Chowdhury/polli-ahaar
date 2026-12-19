import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  FiArrowRight,
  FiCheck,
  FiShoppingBag,
  FiShoppingCart,
} from "react-icons/fi";
import useCart from "../../hooks/useCart";
import logoMark from "../../assets/logo-mark.svg";
import { formatNumber, formatTaka } from "../../utils/format";

export const ProductCard = ({ p }) => {
  const cart = useCart();
  const addItem = cart?.addItem;

  const variants = Array.isArray(p?.variants) ? p.variants : [];

  // Price: prefer backend minPrice, fall back to the lowest finite variant price
  const variantPrices = variants
    .map((v) => Number(v?.price))
    .filter((n) => Number.isFinite(n));
  const rawMin = p?.minPrice;
  const parsedMin =
    rawMin === null || rawMin === undefined || rawMin === ""
      ? NaN
      : Number(rawMin);
  const minPrice = Number.isFinite(parsedMin)
    ? parsedMin
    : variantPrices.length
    ? Math.min(...variantPrices)
    : NaN;

  // Stock
  const totalStock = variants.reduce((sum, v) => {
    const stock = Number(v?.stock);
    return sum + (Number.isFinite(stock) && stock > 0 ? stock : 0);
  }, 0);
  const outOfStock = totalStock <= 0;

  const isMultiVariant = variants.length > 1;
  const singleVariant = variants.length === 1 ? variants[0] : null;
  const singleInStock = Boolean(
    singleVariant && Number(singleVariant.stock) > 0
  );

  const singleVariantLabel = singleVariant
    ? singleVariant.label?.toString().trim() ||
      singleVariant.title?.toString().trim() ||
      (singleVariant.qty && singleVariant.unit
        ? `${singleVariant.qty} ${singleVariant.unit}`
        : null)
    : null;

  const orderCount = Number(p?.orderCount) || 0;
  const orderCountBn = formatNumber(orderCount);

  const detailHref = p?._id ? `/products/${p._id}` : "/all-products";

  // Image error fallback
  const [imgError, setImgError] = useState(false);
  useEffect(() => {
    setImgError(false);
  }, [p?.image]);
  const showImage = Boolean(p?.image) && !imgError;

  // Micro-interaction state (no infinite animation, no fake loading state)
  const [added, setAdded] = useState(false);
  const addedTimerRef = useRef(null);
  useEffect(
    () => () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    },
    []
  );

  // Disable hover lift/shine on touch devices
  const [canHover, setCanHover] = useState(false);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      setCanHover(window.matchMedia("(hover: hover)").matches);
    }
  }, []);

  const handleAddToCart = () => {
    if (outOfStock || !singleInStock || !addItem) return;
    if (addItem(p, singleVariant, 1) === false) return;
    setAdded(true);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setAdded(false), 1400);
  };

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-brand-border bg-brand-surface shadow-sm transition-[transform,box-shadow] duration-200 motion-reduce:transform-none ${
        canHover ? "hover:shadow-md" : ""
      } ${canHover && !outOfStock ? "hover:-translate-y-1" : ""}`}
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-brand-secondary/50">
        <Link
          to={detailHref}
          tabIndex={-1}
          aria-hidden="true"
          className="block h-full w-full"
        >
          {showImage ? (
            <img
              src={p.image}
              alt=""
              width={600}
              height={600}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className={`h-full w-full object-cover transition-transform duration-500 ease-out motion-reduce:transform-none ${
                canHover ? "group-hover:scale-[1.04]" : ""
              }`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-brand-secondary/60 px-4 text-brand-neutral-600">
              <img
                src={logoMark}
                alt=""
                width={512}
                height={512}
                loading="lazy"
                decoding="async"
                className="h-12 w-12 object-contain opacity-80"
              />
              <span className="hind-siliguri-regular line-clamp-2 text-center text-xs">
                {p?.name || "আদি স্বাদ"}
              </span>
            </div>
          )}
        </Link>

        {/* Stock / Featured badges */}
        {outOfStock ? (
          <span className="hind-siliguri-semibold absolute left-2 top-2 rounded-full bg-red-600 px-2.5 py-1 text-[11px] text-white shadow-sm sm:text-xs">
            স্টক নেই
          </span>
        ) : (
          p?.featured && (
            <span className="hind-siliguri-semibold absolute left-2 top-2 rounded-full bg-brand-gold px-2.5 py-1 text-[11px] text-brand-ink shadow-sm sm:text-xs">
              বাছাইকৃত
            </span>
          )
        )}

        {/* Single variant label */}
        {singleVariantLabel && (
          <span className="hind-siliguri-semibold absolute right-2 top-2 max-w-[55%] truncate rounded-full bg-brand-forest px-2.5 py-1 text-[11px] text-brand-cream shadow-sm sm:text-xs">
            {singleVariantLabel}
          </span>
        )}

        {/* Order count */}
        {orderCount > 0 && (
          <span
            className="hind-siliguri-medium absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-surface/95 px-2 py-1 text-[11px] text-brand-forest shadow-sm"
            title={`${orderCountBn} বার অর্ডার হয়েছে`}
            aria-label={`${orderCountBn} বার অর্ডার হয়েছে`}
          >
            <FiShoppingBag aria-hidden="true" />
            <span aria-hidden="true">{orderCountBn} বার অর্ডার</span>
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="text-[15px] leading-snug sm:text-base">
          <Link
            to={detailHref}
            className="hind-siliguri-semibold line-clamp-2 min-h-[2.75em] rounded text-brand-ink transition-colors hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            {p?.name || "পণ্য"}
          </Link>
        </h3>

        <div className="mt-0.5 line-clamp-1 min-h-[1.4em] text-[11px] text-brand-neutral-600 sm:text-xs">
          {p?.brand || p?.type || "\u00A0"}
        </div>

        {/* Price */}
        <div className="mt-2 flex items-baseline justify-between gap-2">
          {Number.isFinite(minPrice) ? (
            <div className="hind-siliguri-semibold text-base text-brand-forest sm:text-lg">
              {isMultiVariant && (
                <span className="hind-siliguri-regular mr-1 text-xs text-brand-neutral-600">
                  শুরু
                </span>
              )}
              {formatTaka(minPrice)}
            </div>
          ) : (
            <div className="hind-siliguri-regular text-sm text-brand-neutral-600">
              দাম দেখুন
            </div>
          )}
        </div>

        <div className="flex-1" />

        {/* CTA */}
        {outOfStock ? (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="hind-siliguri-semibold mt-3 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-secondary/50 px-3 py-2.5 text-[13px] text-brand-neutral-600 sm:text-sm"
          >
            <FiShoppingCart aria-hidden="true" />
            স্টক নেই
          </button>
        ) : isMultiVariant ? (
          <Link
            to={detailHref}
            className="hind-siliguri-semibold group/btn relative mt-3 inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-brand-forest to-brand-leaf px-3 py-2.5 text-[13px] text-white shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:text-sm"
            aria-label={`${p?.name || "পণ্য"} — বিস্তারিত দেখে ভ্যারিয়েন্ট বেছে নিন`}
          >
            {canHover && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
              >
                <span className="absolute -left-1/3 top-0 h-full w-1/3 bg-white/20 blur-sm transition-transform duration-700 ease-out group-hover/btn:translate-x-[450%] motion-reduce:hidden" />
              </span>
            )}
            <span className="relative z-10">বিস্তারিত দেখুন</span>
            <FiArrowRight
              aria-hidden="true"
              className="relative z-10 transition-transform group-hover/btn:translate-x-0.5 motion-reduce:transform-none"
            />
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!singleInStock}
            aria-disabled={!singleInStock}
            aria-label={
              added
                ? `${p?.name || "পণ্য"} কার্টে যোগ হয়েছে`
                : `${p?.name || "পণ্য"} কার্টে যোগ করুন`
            }
            title={added ? "যোগ হয়েছে" : "কার্টে যোগ করুন"}
            className={`hind-siliguri-semibold group/btn relative mt-3 inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-3 py-2.5 text-[13px] text-white shadow-sm transition-[background-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
              added
                ? "bg-brand-forest"
                : "bg-gradient-to-r from-brand-forest to-brand-leaf hover:shadow-md"
            }`}
          >
            {canHover && !added && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
              >
                <span className="absolute -left-1/3 top-0 h-full w-1/3 bg-white/20 blur-sm transition-transform duration-700 ease-out group-hover/btn:translate-x-[450%] motion-reduce:hidden" />
              </span>
            )}
            {added ? (
              <FiCheck aria-hidden="true" className="relative z-10" />
            ) : (
              <FiShoppingCart aria-hidden="true" className="relative z-10" />
            )}
            <span className="relative z-10">
              {added ? "যোগ হয়েছে" : "কার্টে যোগ করুন"}
            </span>
          </button>
        )}
      </div>
    </article>
  );
};

export default ProductCard;
