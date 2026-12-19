import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  FiArrowLeft,
  FiCheck,
  FiMinus,
  FiPlus,
  FiRefreshCcw,
  FiShield,
  FiShoppingBag,
  FiShoppingCart,
  FiTruck,
} from "react-icons/fi";
import useAxiosPublic from "../../hooks/useAxiosPublic";
import useCart from "../../hooks/useCart";
import logoMark from "../../assets/logo-mark.svg";
import { CATEGORY_OPTIONS } from "../../utils/productOptions";
import { formatNumber, formatTaka } from "../../utils/format";

const toPrice = (value) => {
  if (value === null || value === undefined || value === "") return NaN;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
};

const getVariantLabel = (variant, index) => {
  const label =
    variant?.label?.toString().trim() || variant?.title?.toString().trim();
  if (label) return label;
  if (variant?.qty && variant?.unit) return `${variant.qty} ${variant.unit}`;
  return `অপশন ${formatNumber(index + 1)}`;
};

const ProductDetail = () => {
  const { id } = useParams();
  const axiosPublic = useAxiosPublic();
  const cart = useCart();
  const addItem = cart?.addItem;

  const [selectedIndex, setSelectedIndex] = useState(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const addedTimerRef = useRef(null);

  const {
    data: product,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["product", id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await axiosPublic.get(`/products/${id}`);
      return data;
    },
    retry: (failureCount, err) => {
      const status = err?.response?.status;
      if (status === 400 || status === 404) return false;
      return failureCount < 1;
    },
  });

  // Reset local UI state when navigating to another product
  useEffect(() => {
    setSelectedIndex(null);
    setQty(1);
    setAdded(false);
    setImgError(false);
  }, [id]);

  useEffect(() => {
    setImgError(false);
  }, [product?.image]);

  useEffect(
    () => () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    },
    []
  );

  const variants = useMemo(
    () => (Array.isArray(product?.variants) ? product.variants : []),
    [product?.variants]
  );

  const defaultVariantIndex = useMemo(() => {
    const idx = variants.findIndex((v) => Number(v?.stock) > 0);
    return idx >= 0 ? idx : 0;
  }, [variants]);

  const activeIndex =
    selectedIndex !== null &&
    selectedIndex >= 0 &&
    selectedIndex < variants.length
      ? selectedIndex
      : defaultVariantIndex;

  const selectedVariant = variants[activeIndex] || null;
  const stock = Math.max(0, Math.floor(Number(selectedVariant?.stock) || 0));
  const outOfStock = !selectedVariant || stock <= 0;

  const totalStock = variants.reduce((sum, v) => {
    const s = Number(v?.stock);
    return sum + (Number.isFinite(s) && s > 0 ? s : 0);
  }, 0);

  const selectedPrice = toPrice(selectedVariant?.price);
  const minPrice = toPrice(product?.minPrice);
  const displayPrice = Number.isFinite(selectedPrice)
    ? selectedPrice
    : Number.isFinite(minPrice)
    ? minPrice
    : NaN;

  const orderCount = Number(product?.orderCount) || 0;

  // ---------- Loading ----------
  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
        <div
          role="status"
          aria-busy="true"
          aria-label="পণ্যের তথ্য লোড হচ্ছে"
          className="grid gap-6 lg:grid-cols-2 lg:gap-10"
        >
          <div
            aria-hidden="true"
            className="aspect-square w-full animate-pulse rounded-3xl border border-brand-border bg-brand-secondary/60 motion-reduce:animate-none"
          />
          <div aria-hidden="true" className="space-y-4">
            <div className="h-4 w-1/3 animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
            <div className="h-9 w-4/5 animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
            <div className="h-8 w-1/4 animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
            <div className="h-24 w-full animate-pulse rounded-2xl bg-brand-secondary motion-reduce:animate-none" />
            <div className="flex gap-2">
              <div className="h-14 w-28 animate-pulse rounded-xl bg-brand-secondary motion-reduce:animate-none" />
              <div className="h-14 w-28 animate-pulse rounded-xl bg-brand-secondary motion-reduce:animate-none" />
            </div>
            <div className="h-12 w-full animate-pulse rounded-2xl bg-brand-secondary motion-reduce:animate-none" />
          </div>
          <span className="sr-only">পণ্যের তথ্য লোড হচ্ছে…</span>
        </div>
      </div>
    );
  }

  // ---------- Error / Not found ----------
  if (isError || !product) {
    const status = error?.response?.status;
    const notFound = status === 404 || status === 400 || (!isError && !product);
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:py-20">
        <div className="rounded-3xl border border-brand-border bg-brand-surface p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-secondary">
            <img
              src={logoMark}
              alt=""
              aria-hidden="true"
              width={512}
              height={512}
              className="h-12 w-12 object-contain"
            />
          </div>
          <h1 className="noto-serif-bengali-normal text-2xl text-brand-forest sm:text-3xl">
            {notFound ? "পণ্যটি খুঁজে পাওয়া যায়নি" : "পণ্যটি লোড করা যায়নি"}
          </h1>
          <p className="hind-siliguri-regular mx-auto mt-3 max-w-md text-sm leading-7 text-brand-neutral-600 sm:text-base">
            {notFound
              ? "এই পণ্যটি এখন পাওয়া যাচ্ছে না অথবা সরিয়ে ফেলা হয়েছে। নিচের বাটন থেকে অন্য পণ্য দেখুন।"
              : "সার্ভারের সাথে সংযোগে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।"}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/all-products"
              className="hind-siliguri-semibold inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-forest px-5 py-2.5 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"
            >
              সব পণ্য দেখুন
            </Link>
            {!notFound && (
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="hind-siliguri-semibold inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-5 py-2.5 text-sm text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 disabled:opacity-60 sm:w-auto"
              >
                <FiRefreshCcw aria-hidden="true" />
                আবার চেষ্টা করুন
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------- Product ----------
  const categoryLabel =
    CATEGORY_OPTIONS.find((c) => c.value === product.category)?.label ||
    product.category ||
    "";

  const metaItems = [
    product.brand ? { label: "ব্র্যান্ড", value: product.brand } : null,
    product.type ? { label: "ধরন", value: product.type } : null,
    product.originDistrict
      ? { label: "উৎস", value: product.originDistrict }
      : null,
    categoryLabel ? { label: "ক্যাটাগরি", value: categoryLabel } : null,
  ].filter(Boolean);

  const selectedLabel = selectedVariant
    ? getVariantLabel(selectedVariant, activeIndex)
    : "";

  const handleSelectVariant = (index) => {
    setSelectedIndex(index);
    setQty(1);
    setAdded(false);
  };

  const handleAddToCart = () => {
    if (outOfStock || !addItem || !selectedVariant) return;
    if (addItem(product, selectedVariant, Math.min(qty, stock)) === false) {
      return;
    }
    setAdded(true);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setAdded(false), 1600);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      {/* Breadcrumb + back */}
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="ব্রেডক্রাম্ব">
          <ol className="hind-siliguri-regular flex flex-wrap items-center gap-1.5 text-sm text-brand-neutral-600">
            <li>
              <Link
                to="/"
                className="rounded transition-colors hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
              >
                হোম
              </Link>
            </li>
            <li aria-hidden="true" className="text-brand-border">
              /
            </li>
            <li>
              <Link
                to="/all-products"
                className="rounded transition-colors hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
              >
                পণ্যসমূহ
              </Link>
            </li>
            <li aria-hidden="true" className="text-brand-border">
              /
            </li>
            <li
              aria-current="page"
              className="hind-siliguri-medium max-w-[52vw] truncate text-brand-forest sm:max-w-xs"
            >
              {product.name}
            </li>
          </ol>
        </nav>

        <Link
          to="/all-products"
          className="hind-siliguri-medium inline-flex w-fit items-center gap-1.5 rounded-lg text-sm text-brand-forest transition-colors hover:text-brand-leaf focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
        >
          <FiArrowLeft aria-hidden="true" />
          সব পণ্যে ফিরে যান
        </Link>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-10">
        {/* Image */}
        <div className="relative overflow-hidden rounded-3xl border border-brand-border bg-brand-surface shadow-sm lg:sticky lg:top-24">
          {product.image && !imgError ? (
            <img
              src={product.image}
              alt={product.name || "পণ্যের ছবি"}
              width={800}
              height={800}
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="aspect-square w-full object-cover"
            />
          ) : (
            <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 bg-brand-secondary/50 px-6 text-center text-brand-neutral-600">
              <img
                src={logoMark}
                alt=""
                aria-hidden="true"
                width={512}
                height={512}
                className="h-20 w-20 object-contain opacity-80"
              />
              <span className="hind-siliguri-regular text-sm">
                {product.name}
              </span>
            </div>
          )}

          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            {product.featured && (
              <span className="hind-siliguri-semibold rounded-full bg-brand-gold px-2.5 py-1 text-[11px] text-brand-ink shadow-sm sm:text-xs">
                বাছাইকৃত
              </span>
            )}
            {totalStock <= 0 && (
              <span className="hind-siliguri-semibold rounded-full bg-red-600 px-2.5 py-1 text-[11px] text-white shadow-sm sm:text-xs">
                স্টক নেই
              </span>
            )}
          </div>
        </div>

        {/* Details */}
        <div>
          {/* Eyebrow */}
          <div className="flex flex-wrap items-center gap-2">
            {categoryLabel && (
              <span className="hind-siliguri-semibold rounded-full border border-brand-border bg-brand-secondary/70 px-3 py-1 text-xs text-brand-forest">
                {categoryLabel}
              </span>
            )}
            {orderCount > 0 && (
              <span
                className="hind-siliguri-regular inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-surface px-3 py-1 text-xs text-brand-neutral-600"
                aria-label={`${formatNumber(orderCount)} বার অর্ডার হয়েছে`}
              >
                <FiShoppingBag aria-hidden="true" />
                <span aria-hidden="true">
                  {formatNumber(orderCount)} বার অর্ডার
                </span>
              </span>
            )}
          </div>

          <h1 className="noto-serif-bengali-normal mt-3 text-2xl leading-tight text-brand-forest sm:text-3xl md:text-4xl">
            {product.name}
          </h1>

          {/* Price */}
          <div className="mt-4 flex flex-wrap items-baseline gap-2" aria-live="polite">
            <span className="hind-siliguri-semibold text-2xl text-brand-forest sm:text-3xl">
              {Number.isFinite(displayPrice)
                ? formatTaka(displayPrice)
                : "দাম দেখুন"}
            </span>
            {variants.length > 1 && selectedLabel && (
              <span className="hind-siliguri-regular text-sm text-brand-neutral-600">
                ({selectedLabel})
              </span>
            )}
          </div>

          {/* Meta */}
          {metaItems.length > 0 && (
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
              {metaItems.map((meta) => (
                <div
                  key={meta.label}
                  className="rounded-xl border border-brand-border bg-brand-cream/60 px-3 py-2.5"
                >
                  <dt className="hind-siliguri-regular text-[11px] text-brand-neutral-600">
                    {meta.label}
                  </dt>
                  <dd className="hind-siliguri-semibold mt-0.5 text-brand-ink">
                    {meta.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {/* Description */}
          <div className="mt-5">
            <h2 className="hind-siliguri-semibold text-base text-brand-ink">
              পণ্যের বিবরণ
            </h2>
            <p className="hind-siliguri-regular mt-2 whitespace-pre-line text-sm leading-7 text-brand-neutral-600 sm:text-[15px]">
              {product.description?.toString().trim() ||
                "এই পণ্যের বিস্তারিত বিবরণ এখনো যোগ করা হয়নি।"}
            </p>
          </div>

          {/* Variant selector */}
          {variants.length > 0 && (
            <fieldset className="mt-6">
              <legend className="hind-siliguri-semibold mb-2 text-sm text-brand-ink">
                প্যাক / পরিমাণ নির্বাচন করুন
              </legend>
              <div className="flex flex-wrap gap-2.5">
                {variants.map((v, index) => {
                  const vStock = Math.max(
                    0,
                    Math.floor(Number(v?.stock) || 0)
                  );
                  const vPrice = toPrice(v?.price);
                  const checked = index === activeIndex;
                  const disabled = vStock <= 0;

                  return (
                    <label
                      key={`${v?.label || v?.title || v?.qty || "variant"}-${index}`}
                      className={`relative flex min-w-[8.5rem] flex-col rounded-xl border px-4 py-2.5 text-sm transition-colors focus-within:outline-none focus-within:ring-2 focus-within:ring-brand-gold focus-within:ring-offset-2 ${
                        disabled
                          ? "cursor-not-allowed border-brand-border bg-brand-secondary/30 opacity-60"
                          : checked
                          ? "cursor-pointer border-brand-forest bg-brand-secondary shadow-sm"
                          : "cursor-pointer border-brand-border bg-brand-surface hover:border-brand-gold"
                      }`}
                    >
                      <input
                        type="radio"
                        name="product-variant"
                        value={index}
                        checked={checked}
                        disabled={disabled}
                        onChange={() => handleSelectVariant(index)}
                        className="sr-only"
                      />
                      <span className="hind-siliguri-semibold text-brand-ink">
                        {getVariantLabel(v, index)}
                      </span>
                      <span className="hind-siliguri-regular mt-0.5 text-xs text-brand-neutral-600">
                        {Number.isFinite(vPrice)
                          ? formatTaka(vPrice)
                          : "দাম দেখুন"}{" "}
                        • {disabled ? "স্টক নেই" : `স্টক ${formatNumber(vStock)}`}
                      </span>
                      {checked && (
                        <span
                          aria-hidden="true"
                          className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand-forest text-white"
                        >
                          <FiCheck className="h-3 w-3" />
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* Stock status */}
          <p
            aria-live="polite"
            className={`hind-siliguri-medium mt-4 text-sm ${
              outOfStock
                ? "text-red-700"
                : stock <= 3
                ? "text-amber-700"
                : "text-brand-leaf"
            }`}
          >
            {outOfStock
              ? "এই প্যাকে স্টক নেই"
              : stock <= 3
              ? `স্টকে মাত্র ${formatNumber(stock)} টি বাকি`
              : `স্টকে আছে (${formatNumber(stock)} টি)`}
          </p>

          {/* Quantity */}
          {!outOfStock && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span
                id="detail-qty-label"
                className="hind-siliguri-medium text-sm text-brand-ink"
              >
                পরিমাণ
              </span>
              <div
                className="inline-flex items-center rounded-xl border border-brand-border bg-brand-surface"
                role="group"
                aria-labelledby="detail-qty-label"
              >
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-l-xl text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                  aria-label="পরিমাণ কমান"
                  title="কমান"
                >
                  <FiMinus aria-hidden="true" />
                </button>
                <span
                  aria-live="polite"
                  className="hind-siliguri-semibold min-w-[2.5rem] text-center text-brand-ink"
                >
                  {formatNumber(Math.min(qty, stock))}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((q) => Math.min(stock, Math.max(1, q + 1)))
                  }
                  disabled={qty >= stock}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-r-xl text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                  aria-label="পরিমাণ বাড়ান"
                  title="বাড়ান"
                >
                  <FiPlus aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={outOfStock || !addItem}
              aria-disabled={outOfStock || !addItem}
              className={`hind-siliguri-semibold group relative inline-flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-2xl px-6 py-3 text-base shadow-sm transition-[background-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 ${
                outOfStock || !addItem
                  ? "cursor-not-allowed border border-brand-border bg-brand-secondary/50 text-brand-neutral-600"
                  : added
                  ? "bg-brand-forest text-white"
                  : "bg-gradient-to-r from-brand-forest to-brand-leaf text-white hover:shadow-md"
              }`}
            >
              {!outOfStock && !added && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
                >
                  <span className="absolute -left-1/3 top-0 h-full w-1/3 bg-white/20 blur-sm transition-transform duration-700 ease-out group-hover:translate-x-[450%] motion-reduce:hidden" />
                </span>
              )}
              {added ? (
                <FiCheck aria-hidden="true" className="relative z-10" />
              ) : (
                <FiShoppingCart
                  aria-hidden="true"
                  className="relative z-10"
                />
              )}
              <span className="relative z-10">
                {outOfStock
                  ? "স্টক নেই"
                  : added
                  ? "কার্টে যোগ হয়েছে"
                  : "কার্টে যোগ করুন"}
              </span>
            </button>

            <Link
              to="/cart"
              className="hind-siliguri-semibold inline-flex items-center justify-center gap-2 rounded-2xl border border-brand-border bg-brand-surface px-5 py-3 text-sm text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            >
              কার্ট দেখুন
            </Link>
          </div>

          {/* Trust chips */}
          <ul className="mt-5 flex flex-wrap gap-2">
            <li className="hind-siliguri-regular inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-3 py-2 text-xs text-brand-ink/85 sm:text-sm">
              <FiShield aria-hidden="true" className="text-brand-forest" />
              ক্যাশ অন ডেলিভারি
            </li>
            <li className="hind-siliguri-regular inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-3 py-2 text-xs text-brand-ink/85 sm:text-sm">
              <FiTruck aria-hidden="true" className="text-brand-forest" />
              সারা দেশে ডেলিভারি
            </li>
            <li className="hind-siliguri-regular inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-3 py-2 text-xs text-brand-ink/85 sm:text-sm">
              <FiRefreshCcw aria-hidden="true" className="text-brand-forest" />
              ৭ দিনের রিটার্ন
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
