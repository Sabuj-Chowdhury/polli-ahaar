import { useMemo } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { FiArrowRight, FiPackage, FiRefreshCcw } from "react-icons/fi";
import useAxiosPublic from "../../hooks/useAxiosPublic";
import ProductCard from "../productCard/ProductCard";

const DEFAULT_FILTER = {};

export const WeeklyPicks = ({
  title = "আমাদের খাঁটি সংগ্রহ",
  filter = DEFAULT_FILTER,
  limit = 8,
  sort = "newest",
  linkHref = "/all-products",
}) => {
  const axiosPublic = useAxiosPublic();

  // ---------- params ----------
  const params = useMemo(() => {
    const p = { page: 1, limit, sort, status: "active" };
    Object.entries(filter || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") p[k] = v;
    });
    // Public listings should only ever show active products
    p.status = "active";
    return p;
  }, [filter, limit, sort]);

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["weekly-picks", params],
    queryFn: async () => {
      const { data } = await axiosPublic.get("/products", { params });
      return data; // { total, page, limit, pages, items }
    },
    placeholderData: keepPreviousData,
  });

  const items = Array.isArray(data?.items) ? data.items : [];

  return (
    <section className="px-4 py-6 sm:py-10">
      {/* ---------- Header ---------- */}
      <div className="mb-5 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="text-center sm:text-left">
          <h2 className="noto-serif-bengali-normal text-2xl text-brand-forest md:text-3xl">
            {title}
          </h2>
          <span
            aria-hidden="true"
            className="mx-auto mt-2 block h-1 w-24 rounded-full bg-gradient-to-r from-brand-gold to-brand-leaf sm:mx-0"
          />
          <p className="hind-siliguri-regular mt-2 text-sm leading-6 text-brand-neutral-600">
            এই মুহূর্তে আমাদের সবচেয়ে জনপ্রিয় ও বিশ্বাসযোগ্য পণ্যগুলোর বাছাই।
          </p>
        </div>

        <Link
          to={linkHref}
          className="hind-siliguri-semibold group relative inline-flex items-center justify-center gap-2 self-center overflow-hidden rounded-2xl bg-gradient-to-r from-brand-forest to-brand-leaf px-4 py-2.5 text-sm text-white shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-cream sm:self-end"
          title="সব পণ্য দেখুন"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
          >
            <span className="absolute -left-1/3 top-0 h-full w-1/3 bg-white/20 blur-sm transition-transform duration-700 ease-out group-hover:translate-x-[450%] motion-reduce:hidden" />
          </span>
          <span className="relative z-10">সব পণ্য দেখুন</span>
          <FiArrowRight
            aria-hidden="true"
            className="relative z-10 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
          />
        </Link>
      </div>

      {/* ---------- Loading ---------- */}
      {isLoading ? (
        <div
          role="status"
          aria-busy="true"
          aria-label="সেরা পণ্যগুলো লোড হচ্ছে"
          className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4"
        >
          {Array.from({ length: limit }).map((_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="overflow-hidden rounded-2xl border border-brand-border bg-brand-surface"
            >
              <div className="aspect-square w-full animate-pulse bg-brand-secondary/70 motion-reduce:animate-none" />
              <div className="space-y-2 p-3 sm:p-4">
                <div className="h-4 w-4/5 animate-pulse rounded bg-brand-secondary/80 motion-reduce:animate-none" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-brand-secondary/70 motion-reduce:animate-none" />
                <div className="h-5 w-1/3 animate-pulse rounded bg-brand-secondary/80 motion-reduce:animate-none" />
                <div className="mt-3 h-9 w-full animate-pulse rounded-xl bg-brand-secondary/70 motion-reduce:animate-none" />
              </div>
            </div>
          ))}
          <span className="sr-only">লোড হচ্ছে…</span>
        </div>
      ) : isError ? (
        /* ---------- Error ---------- */
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-8 text-center"
        >
          <p className="hind-siliguri-regular text-red-700">
            সেরা পণ্যগুলোর তথ্য লোড করা যায়নি।
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="hind-siliguri-semibold inline-flex items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-sm text-red-700 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2"
          >
            <FiRefreshCcw aria-hidden="true" />
            আবার চেষ্টা করুন
          </button>
        </div>
      ) : items.length === 0 ? (
        /* ---------- Empty ---------- */
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-brand-border bg-brand-surface px-4 py-10 text-center">
          <span
            aria-hidden="true"
            className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-secondary text-xl text-brand-forest"
          >
            <FiPackage />
          </span>
          <p className="hind-siliguri-regular text-brand-neutral-600">
            এই সপ্তাহে বাছাই করা কোনো পণ্য এখনো যোগ করা হয়নি।
          </p>
          <Link
            to={linkHref}
            className="hind-siliguri-semibold inline-flex items-center gap-2 rounded-xl bg-brand-forest px-4 py-2 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            সব পণ্য দেখুন
            <FiArrowRight aria-hidden="true" />
          </Link>
        </div>
      ) : (
        /* ---------- Grid (mobile: 2 cols) ---------- */
        <div
          aria-busy={isFetching || undefined}
          className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4"
        >
          {items.slice(0, limit).map((p) => (
            <ProductCard key={p._id} p={p} />
          ))}
        </div>
      )}
    </section>
  );
};

export default WeeklyPicks;
