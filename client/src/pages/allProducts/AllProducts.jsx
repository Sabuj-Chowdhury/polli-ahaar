import { Fragment, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Dialog, Transition } from "@headlessui/react";
import {
  FiCheck,
  FiPackage,
  FiRefreshCcw,
  FiSearch,
  FiSliders,
  FiX,
} from "react-icons/fi";
import useAxiosPublic from "../../hooks/useAxiosPublic";
import SectionTitle from "../../components/sectionTitle/SectionTitle";
import { Pagination } from "../../components/pagination/Pagination";
import { ProductCard } from "../../components/productCard/ProductCard";
import { CATEGORY_OPTIONS } from "../../utils/productOptions";
import { formatNumber, formatTaka } from "../../utils/format";

const CATEGORY_FILTER_OPTIONS = [
  { value: "", label: "সব ক্যাটাগরি" },
  ...CATEGORY_OPTIONS,
];

const SORT_OPTIONS = [
  { value: "newest", label: "নতুন আগে" },
  { value: "asc", label: "দাম কম → বেশি" },
  { value: "des", label: "দাম বেশি → কম" },
];

const DEFAULT_PAGE_SIZE = 12;
const PAGE_SIZE_OPTIONS = [12, 24, 48];

// Filters that live inside the side drawer
const DEFAULT_DRAFT = {
  category: "",
  minPrice: "",
  maxPrice: "",
  sort: "newest",
  inStock: false,
};

// Fully applied query state
const DEFAULT_APPLIED = {
  ...DEFAULT_DRAFT,
  search: "",
  page: 1,
  limit: DEFAULT_PAGE_SIZE,
};

const parsePrice = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
};

const validateDraftPrices = (draft) => {
  const min = parsePrice(draft.minPrice);
  const max = parsePrice(draft.maxPrice);

  if (
    Number.isNaN(min) ||
    Number.isNaN(max) ||
    (min !== null && min < 0) ||
    (max !== null && max < 0)
  ) {
    return {
      error: "দামের মান ০ বা তার বেশি একটি সংখ্যা হতে হবে।",
      min,
      max,
    };
  }
  if (min !== null && max !== null && min > max) {
    return {
      error: "সর্বনিম্ন দাম সর্বোচ্চ দামের চেয়ে বেশি হতে পারবে না।",
      min,
      max,
    };
  }
  return { error: "", min, max };
};

const AllProducts = () => {
  const axiosPublic = useAxiosPublic();
  const searchInputRef = useRef(null);

  // Typed search text (only applied on button click / Enter)
  const [searchInput, setSearchInput] = useState("");

  // Draft filters edited inside the drawer
  const [draft, setDraft] = useState({ ...DEFAULT_DRAFT });
  const [filterError, setFilterError] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Applied params for the actual query
  const [applied, setApplied] = useState({ ...DEFAULT_APPLIED });

  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const params = useMemo(() => {
    const p = {
      page: applied.page,
      limit: applied.limit,
      sort: applied.sort,
      status: "active",
    };
    if (applied.search) p.search = applied.search;
    if (applied.category) p.category = applied.category;
    if (applied.minPrice !== "") p.minPrice = applied.minPrice;
    if (applied.maxPrice !== "") p.maxPrice = applied.maxPrice;
    if (applied.inStock) p.inStock = "true";
    return p;
  }, [applied]);

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["public-products", params],
    queryFn: async () => {
      const { data: resData } = await axiosPublic.get("/products", { params });
      // { total, page, limit, pages, items }
      return resData;
    },
    placeholderData: keepPreviousData,
  });

  const items = Array.isArray(data?.items) ? data.items : [];
  const total = Number.isFinite(Number(data?.total)) ? Number(data.total) : 0;
  const pages = Math.max(1, Math.floor(Number(data?.pages) || 1));
  const page = isFetching
    ? applied.page
    : Math.floor(Number(data?.page) || applied.page || 1);

  const categoryLabel = CATEGORY_OPTIONS.find(
    (o) => o.value === applied.category
  )?.label;
  const sortLabel =
    SORT_OPTIONS.find((o) => o.value === applied.sort)?.label ||
    SORT_OPTIONS[0].label;

  const hasPriceFilter = applied.minPrice !== "" || applied.maxPrice !== "";
  const hasDrawerFilters = Boolean(
    applied.category ||
      hasPriceFilter ||
      applied.inStock ||
      applied.sort !== "newest"
  );
  const hasAnyFilter = Boolean(applied.search || hasDrawerFilters);

  const filterBadgeCount = [
    Boolean(applied.category),
    hasPriceFilter,
    applied.inStock,
    applied.sort !== "newest",
  ].filter(Boolean).length;

  // ---- Search actions ----
  const submitSearch = (e) => {
    if (e?.preventDefault) e.preventDefault();
    setApplied((a) => ({ ...a, search: searchInput.trim(), page: 1 }));
  };

  const clearSearch = () => {
    setSearchInput("");
    setApplied((a) => (a.search ? { ...a, search: "", page: 1 } : a));
    searchInputRef.current?.focus();
  };

  // ---- Drawer actions ----
  const openFilters = () => {
    setDraft({
      category: applied.category,
      minPrice: applied.minPrice,
      maxPrice: applied.maxPrice,
      sort: applied.sort,
      inStock: applied.inStock,
    });
    setFilterError("");
    setIsFilterOpen(true);
  };

  const closeFilters = () => setIsFilterOpen(false);

  const updateDraft = (patch) => {
    setFilterError("");
    setDraft((d) => ({ ...d, ...patch }));
  };

  const handleApplyFilters = (e) => {
    if (e?.preventDefault) e.preventDefault();
    const { error, min, max } = validateDraftPrices(draft);
    if (error) {
      setFilterError(error);
      return;
    }

    const nextFilters = {
      category: draft.category,
      minPrice: min === null ? "" : String(min),
      maxPrice: max === null ? "" : String(max),
      sort: draft.sort,
      inStock: Boolean(draft.inStock),
    };

    setFilterError("");
    setDraft({ ...DEFAULT_DRAFT, ...nextFilters });
    setApplied((a) => ({ ...a, ...nextFilters, page: 1 }));
    setIsFilterOpen(false);
  };

  // Reset drawer filters (search stays untouched; use "সব মুছুন" for everything)
  const handleDrawerReset = () => {
    setFilterError("");
    setDraft({ ...DEFAULT_DRAFT });
    setApplied((a) => ({
      ...a,
      category: "",
      minPrice: "",
      maxPrice: "",
      sort: "newest",
      inStock: false,
      page: 1,
    }));
    setIsFilterOpen(false);
  };

  // ---- Active filter chips ----
  const activeChips = [];
  if (applied.search) {
    activeChips.push({
      key: "search",
      label: `খোঁজ: “${applied.search}”`,
      onRemove: clearSearch,
    });
  }
  if (applied.category) {
    activeChips.push({
      key: "category",
      label: `ক্যাটাগরি: ${categoryLabel || applied.category}`,
      onRemove: () => {
        setDraft((d) => ({ ...d, category: "" }));
        setApplied((a) => ({ ...a, category: "", page: 1 }));
      },
    });
  }
  if (hasPriceFilter) {
    const minLabel =
      applied.minPrice !== "" ? formatTaka(applied.minPrice) : null;
    const maxLabel =
      applied.maxPrice !== "" ? formatTaka(applied.maxPrice) : null;
    let priceLabel;
    if (minLabel && maxLabel) priceLabel = `দাম: ${minLabel} – ${maxLabel}`;
    else if (minLabel) priceLabel = `দাম: ${minLabel} থেকে`;
    else priceLabel = `দাম: ${maxLabel} পর্যন্ত`;

    activeChips.push({
      key: "price",
      label: priceLabel,
      onRemove: () => {
        setDraft((d) => ({ ...d, minPrice: "", maxPrice: "" }));
        setApplied((a) => ({
          ...a,
          minPrice: "",
          maxPrice: "",
          page: 1,
        }));
      },
    });
  }
  if (applied.inStock) {
    activeChips.push({
      key: "inStock",
      label: "শুধু স্টকে আছে",
      onRemove: () => {
        setDraft((d) => ({ ...d, inStock: false }));
        setApplied((a) => ({ ...a, inStock: false, page: 1 }));
      },
    });
  }
  if (applied.sort !== "newest") {
    activeChips.push({
      key: "sort",
      label: `সাজানো: ${sortLabel}`,
      onRemove: () => {
        setDraft((d) => ({ ...d, sort: "newest" }));
        setApplied((a) => ({ ...a, sort: "newest", page: 1 }));
      },
    });
  }

  // Clear everything (search + drawer filters + page size)
  const resetAll = () => {
    setSearchInput("");
    setDraft({ ...DEFAULT_DRAFT });
    setFilterError("");
    setPageSize(DEFAULT_PAGE_SIZE);
    setApplied({ ...DEFAULT_APPLIED, limit: DEFAULT_PAGE_SIZE });
  };

  const goToPage = (nextPage) => {
    setApplied((a) => ({ ...a, page: nextPage }));
    if (typeof window !== "undefined") {
      const reduceMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      )?.matches;
      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <SectionTitle
        as="h1"
        heading="পণ্যসমূহ"
        subtitle="খাঁটি ও বাছাইকৃত গ্রামীণ খাদ্যপণ্যের সংগ্রহ।"
      />

      {/* Toolbar: search + filter trigger */}
      <div className="mb-5 rounded-2xl border border-brand-border bg-brand-surface p-3 shadow-sm sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
          <form
            role="search"
            onSubmit={submitSearch}
            className="flex min-w-0 flex-1 items-center gap-2"
            aria-label="পণ্য খুঁজুন"
          >
            <label htmlFor="product-search" className="sr-only">
              পণ্যের নাম, ধরন বা ব্র্যান্ড দিয়ে খুঁজুন
            </label>
            <div className="relative min-w-0 flex-1">
              <FiSearch
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-brand-neutral-600/70"
              />
              <input
                ref={searchInputRef}
                id="product-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="পণ্যের নাম, ধরন বা ব্র্যান্ড লিখুন…"
                autoComplete="off"
                enterKeyHint="search"
                className="hind-siliguri-regular min-h-[44px] w-full rounded-xl border border-brand-border bg-white py-2.5 pl-10 pr-10 text-sm text-brand-ink outline-none transition-colors placeholder:text-brand-neutral-600/60 focus:border-brand-forest focus:ring-2 focus:ring-brand-gold/30 [&::-webkit-search-cancel-button]:appearance-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="খোঁজা লেখা মুছুন"
                  className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-brand-neutral-600 transition-colors hover:bg-brand-secondary hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                >
                  <FiX size={16} aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="hind-siliguri-semibold inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-forest px-4 py-2.5 text-sm text-white shadow-sm transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:px-5"
            >
              <FiSearch size={16} aria-hidden="true" />
              খুঁজুন
            </button>
          </form>

          <div className="hidden h-8 w-px bg-brand-border sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={openFilters}
            aria-haspopup="dialog"
            aria-expanded={isFilterOpen}
            className="hind-siliguri-semibold inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-brand-forest/20 bg-brand-secondary px-4 py-2.5 text-sm text-brand-forest transition-colors hover:border-brand-forest/40 hover:bg-brand-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            <FiSliders size={16} aria-hidden="true" />
            ফিল্টার
            {filterBadgeCount > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="hind-siliguri-semibold inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-forest px-1.5 text-[11px] leading-none text-white"
                >
                  {formatNumber(filterBadgeCount)}
                </span>
                <span className="sr-only">
                  ({formatNumber(filterBadgeCount)} টি ফিল্টার সক্রিয়)
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Result count + active filter chips */}
      <div className="mb-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p
            aria-live="polite"
            className="hind-siliguri-regular text-sm text-brand-neutral-600"
          >
            {isError ? (
              "ফলাফল লোড করা যায়নি।"
            ) : isLoading ? (
              "পণ্য লোড হচ্ছে…"
            ) : (
              <>
                মোট{" "}
                <span className="hind-siliguri-semibold text-brand-ink">
                  {formatNumber(total)}
                </span>{" "}
                টি পণ্য পাওয়া গেছে
                {isFetching && (
                  <span className="ml-2 text-xs text-brand-neutral-600/80">
                    (হালনাগাদ হচ্ছে…)
                  </span>
                )}
              </>
            )}
          </p>
          <p className="hind-siliguri-regular text-xs text-brand-neutral-600 sm:text-sm">
            সাজানো:{" "}
            <span className="hind-siliguri-medium text-brand-ink">
              {sortLabel}
            </span>
          </p>
        </div>

        {activeChips.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2"
            aria-label="সক্রিয় ফিল্টারসমূহ"
          >
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                aria-label={`${chip.label} — ফিল্টার সরান`}
                className="hind-siliguri-medium group inline-flex items-center gap-1.5 rounded-full border border-brand-gold/50 bg-brand-secondary py-1 pl-3 pr-1.5 text-xs text-brand-ink transition-colors hover:border-brand-forest/40 hover:bg-brand-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
              >
                <span>{chip.label}</span>
                <span
                  aria-hidden="true"
                  className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white/80 text-brand-neutral-600 transition-colors group-hover:bg-brand-forest group-hover:text-white"
                >
                  <FiX size={12} />
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={resetAll}
              className="hind-siliguri-semibold inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-brand-forest underline decoration-brand-gold decoration-2 underline-offset-4 transition-colors hover:text-brand-forest/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            >
              সব মুছুন
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      {isError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-14 text-center"
        >
          <span
            aria-hidden="true"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-red-600 shadow-sm"
          >
            <FiRefreshCcw size={22} />
          </span>
          <p className="hind-siliguri-semibold text-red-700">
            পণ্যসমূহ লোড করা যায়নি
          </p>
          <p className="hind-siliguri-regular max-w-md text-sm leading-6 text-red-700/90">
            সার্ভারের সাথে সংযোগে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="hind-siliguri-semibold inline-flex items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2.5 text-sm text-red-700 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FiRefreshCcw
              aria-hidden="true"
              className={isFetching ? "animate-spin motion-reduce:animate-none" : ""}
            />
            {isFetching ? "চেষ্টা করা হচ্ছে…" : "আবার চেষ্টা করুন"}
          </button>
        </div>
      ) : isLoading ? (
        <div
          role="status"
          aria-busy="true"
          aria-live="polite"
          aria-label="পণ্য লোড হচ্ছে"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
        >
          {Array.from({ length: Math.min(pageSize, 8) }).map((_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="overflow-hidden rounded-2xl border border-brand-border bg-brand-surface shadow-sm"
            >
              <div className="aspect-square w-full animate-pulse bg-brand-secondary/70 motion-reduce:animate-none" />
              <div className="space-y-2.5 p-3 sm:p-4">
                <div className="h-4 w-4/5 animate-pulse rounded bg-brand-secondary/80 motion-reduce:animate-none" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-brand-secondary/70 motion-reduce:animate-none" />
                <div className="h-5 w-1/3 animate-pulse rounded bg-brand-secondary/80 motion-reduce:animate-none" />
                <div className="mt-3 h-9 w-full animate-pulse rounded-xl bg-brand-secondary/70 motion-reduce:animate-none" />
              </div>
            </div>
          ))}
          <span className="sr-only">পণ্য লোড হচ্ছে…</span>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-brand-border bg-brand-surface px-4 py-14 text-center">
          <span
            aria-hidden="true"
            className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-secondary text-brand-forest"
          >
            {hasAnyFilter ? <FiSearch size={26} /> : <FiPackage size={26} />}
          </span>
          {hasAnyFilter ? (
            <>
              <p className="hind-siliguri-semibold text-lg text-brand-ink">
                কোনো পণ্য মিলেনি
              </p>
              <p className="hind-siliguri-regular max-w-md text-sm leading-6 text-brand-neutral-600">
                আপনার খোঁজ বা ফিল্টারের সাথে মিলে এমন কোনো পণ্য পাওয়া যায়নি।
                অন্য কিছু চেষ্টা করুন অথবা ফিল্টার রিসেট করুন।
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="hind-siliguri-semibold mt-1 inline-flex items-center gap-2 rounded-xl bg-brand-forest px-5 py-2.5 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
              >
                <FiRefreshCcw aria-hidden="true" />
                ফিল্টার রিসেট করুন
              </button>
            </>
          ) : (
            <>
              <p className="hind-siliguri-semibold text-lg text-brand-ink">
                এখনো কোনো পণ্য নেই
              </p>
              <p className="hind-siliguri-regular max-w-md text-sm leading-6 text-brand-neutral-600">
                আমাদের সংগ্রহে এই মুহূর্তে কোনো সক্রিয় পণ্য নেই। খুব শিগগিরই নতুন
                পণ্য যোগ করা হবে।
              </p>
            </>
          )}
        </div>
      ) : (
        <div
          aria-busy={isFetching || undefined}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
        >
          {items.map((p) => (
            <ProductCard key={p._id} p={p} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isError && total > 0 && (
        <div className="mt-6 rounded-2xl border border-brand-border bg-brand-surface px-4 pb-3 pt-1 shadow-sm">
          <Pagination
            page={page}
            pages={pages}
            total={total}
            pageSize={pageSize}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            itemLabel="পণ্য"
            onPageSizeChange={(size) => {
              setPageSize(size);
              setApplied((a) => ({ ...a, page: 1, limit: size }));
            }}
            onPageChange={goToPage}
          />
        </div>
      )}

      {/* Filter side drawer */}
      <Transition show={isFilterOpen} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-[100]"
          onClose={closeFilters}
          aria-labelledby="filter-drawer-title"
          aria-describedby="filter-drawer-desc"
        >
          {/* Backdrop */}
          <Transition.Child
            as={Fragment}
            enter="transition-opacity duration-200 ease-out"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity duration-200 ease-in"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div
              aria-hidden="true"
              className="fixed inset-0 bg-brand-ink/50 backdrop-blur-[2px]"
            />
          </Transition.Child>

          {/* Right-side slide-over panel */}
          <div className="fixed inset-0 overflow-hidden">
            <div className="absolute inset-0 flex justify-end">
              <Transition.Child
                as={Fragment}
                enter="transition-transform duration-300 ease-out"
                enterFrom="translate-x-full"
                enterTo="translate-x-0"
                leave="transition-transform duration-200 ease-in"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full"
              >
                <Dialog.Panel className="flex h-full w-full max-w-md flex-col border-l border-brand-border bg-brand-cream shadow-2xl outline-none">
                  {/* Drawer header */}
                  <div className="flex items-start justify-between gap-3 bg-brand-forest px-5 py-5 text-white">
                    <div>
                      <Dialog.Title
                        id="filter-drawer-title"
                        className="noto-serif-bengali-normal text-xl leading-snug text-white"
                      >
                        ফিল্টার করুন
                      </Dialog.Title>
                      <Dialog.Description
                        id="filter-drawer-desc"
                        className="hind-siliguri-regular mt-1 text-sm leading-6 text-white/75"
                      >
                        ক্যাটাগরি, দাম ও স্টক অনুযায়ী পছন্দের পণ্য খুঁজে নিন।
                      </Dialog.Description>
                    </div>
                    <button
                      type="button"
                      onClick={closeFilters}
                      aria-label="ফিল্টার প্যানেল বন্ধ করুন"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-forest"
                    >
                      <FiX size={20} aria-hidden="true" />
                    </button>
                  </div>

                  <form
                    onSubmit={handleApplyFilters}
                    noValidate
                    className="flex min-h-0 flex-1 flex-col"
                  >
                    <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
                      {/* Category */}
                      <fieldset>
                        <legend className="hind-siliguri-semibold mb-2.5 text-sm text-brand-ink">
                          ক্যাটাগরি
                        </legend>
                        <div className="grid grid-cols-2 gap-2">
                          {CATEGORY_FILTER_OPTIONS.map((o) => {
                            const checked = draft.category === o.value;
                            return (
                              <label
                                key={o.value || "all"}
                                className="relative block cursor-pointer"
                              >
                                <input
                                  type="radio"
                                  name="drawer-category"
                                  value={o.value}
                                  checked={checked}
                                  onChange={() =>
                                    updateDraft({ category: o.value })
                                  }
                                  className="peer sr-only"
                                />
                                <span
                                  className={`hind-siliguri-medium flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-center text-sm transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-gold peer-focus-visible:ring-offset-2 ${
                                    checked
                                      ? "border-brand-forest bg-brand-forest text-white shadow-sm"
                                      : "border-brand-border bg-brand-surface text-brand-ink hover:border-brand-gold/70 hover:bg-brand-secondary/60"
                                  }`}
                                >
                                  {checked && (
                                    <FiCheck
                                      size={14}
                                      aria-hidden="true"
                                      className="shrink-0"
                                    />
                                  )}
                                  {o.label}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>

                      {/* Price range */}
                      <fieldset>
                        <legend className="hind-siliguri-semibold mb-2.5 text-sm text-brand-ink">
                          দামের সীমা (৳)
                        </legend>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="filter-min-price"
                              className="hind-siliguri-regular mb-1 block text-xs text-brand-neutral-600"
                            >
                              সর্বনিম্ন দাম
                            </label>
                            <div className="relative">
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-brand-neutral-600"
                              >
                                ৳
                              </span>
                              <input
                                id="filter-min-price"
                                type="number"
                                inputMode="numeric"
                                min={0}
                                step={1}
                                value={draft.minPrice}
                                onChange={(e) =>
                                  updateDraft({ minPrice: e.target.value })
                                }
                                placeholder="০"
                                aria-invalid={
                                  filterError ? "true" : undefined
                                }
                                aria-describedby={
                                  filterError ? "filter-price-error" : undefined
                                }
                                className="hind-siliguri-regular w-full rounded-xl border border-brand-border bg-brand-surface py-2.5 pl-8 pr-3 text-sm text-brand-ink outline-none transition-colors placeholder:text-brand-neutral-600/50 focus:border-brand-forest focus:ring-2 focus:ring-brand-gold/30"
                              />
                            </div>
                          </div>
                          <div>
                            <label
                              htmlFor="filter-max-price"
                              className="hind-siliguri-regular mb-1 block text-xs text-brand-neutral-600"
                            >
                              সর্বোচ্চ দাম
                            </label>
                            <div className="relative">
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-brand-neutral-600"
                              >
                                ৳
                              </span>
                              <input
                                id="filter-max-price"
                                type="number"
                                inputMode="numeric"
                                min={0}
                                step={1}
                                value={draft.maxPrice}
                                onChange={(e) =>
                                  updateDraft({ maxPrice: e.target.value })
                                }
                                placeholder="যেকোনো"
                                aria-invalid={
                                  filterError ? "true" : undefined
                                }
                                aria-describedby={
                                  filterError ? "filter-price-error" : undefined
                                }
                                className="hind-siliguri-regular w-full rounded-xl border border-brand-border bg-brand-surface py-2.5 pl-8 pr-3 text-sm text-brand-ink outline-none transition-colors placeholder:text-brand-neutral-600/50 focus:border-brand-forest focus:ring-2 focus:ring-brand-gold/30"
                              />
                            </div>
                          </div>
                        </div>
                        {filterError && (
                          <p
                            id="filter-price-error"
                            role="alert"
                            className="hind-siliguri-medium mt-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-5 text-red-700"
                          >
                            {filterError}
                          </p>
                        )}
                      </fieldset>

                      {/* Sort */}
                      <fieldset>
                        <legend className="hind-siliguri-semibold mb-2.5 text-sm text-brand-ink">
                          সাজানোর ক্রম
                        </legend>
                        <div className="space-y-2">
                          {SORT_OPTIONS.map((o) => {
                            const checked = draft.sort === o.value;
                            return (
                              <label
                                key={o.value}
                                className="relative block cursor-pointer"
                              >
                                <input
                                  type="radio"
                                  name="drawer-sort"
                                  value={o.value}
                                  checked={checked}
                                  onChange={() => updateDraft({ sort: o.value })}
                                  className="peer sr-only"
                                />
                                <span
                                  className={`hind-siliguri-medium flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-gold peer-focus-visible:ring-offset-2 ${
                                    checked
                                      ? "border-brand-forest bg-brand-secondary text-brand-forest"
                                      : "border-brand-border bg-brand-surface text-brand-ink hover:bg-brand-secondary/50"
                                  }`}
                                >
                                  {o.label}
                                  <span
                                    aria-hidden="true"
                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                                      checked
                                        ? "border-brand-forest bg-brand-forest text-white"
                                        : "border-brand-border bg-white"
                                    }`}
                                  >
                                    {checked && <FiCheck size={12} />}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>

                      {/* Availability */}
                      <fieldset>
                        <legend className="hind-siliguri-semibold mb-2.5 text-sm text-brand-ink">
                          স্টক
                        </legend>
                        <label className="relative flex cursor-pointer items-start gap-3 rounded-xl border border-brand-border bg-brand-surface p-3.5 transition-colors hover:bg-brand-secondary/50">
                          <input
                            type="checkbox"
                            checked={draft.inStock}
                            onChange={(e) =>
                              updateDraft({ inStock: e.target.checked })
                            }
                            className="peer sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-brand-border bg-white text-white transition-colors peer-checked:border-brand-forest peer-checked:bg-brand-forest peer-focus-visible:ring-2 peer-focus-visible:ring-brand-gold peer-focus-visible:ring-offset-2"
                          >
                            {draft.inStock && <FiCheck size={13} />}
                          </span>
                          <span className="min-w-0">
                            <span className="hind-siliguri-semibold block text-sm text-brand-ink">
                              শুধু স্টকে আছে
                            </span>
                            <span className="hind-siliguri-regular mt-0.5 block text-xs leading-5 text-brand-neutral-600">
                              যেসব পণ্য এখন স্টকে আছে সেগুলোই দেখান।
                            </span>
                          </span>
                        </label>
                      </fieldset>
                    </div>

                    {/* Sticky footer actions */}
                    <div className="flex items-center gap-3 border-t border-brand-border bg-brand-surface px-5 py-4">
                      <button
                        type="button"
                        onClick={handleDrawerReset}
                        className="hind-siliguri-semibold inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-4 py-2.5 text-sm text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                      >
                        <FiRefreshCcw size={15} aria-hidden="true" />
                        রিসেট
                      </button>
                      <button
                        type="submit"
                        className="hind-siliguri-semibold inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-brand-forest px-4 py-2.5 text-sm text-white shadow-sm transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                      >
                        <FiCheck size={16} aria-hidden="true" />
                        ফিল্টার প্রয়োগ করুন
                      </button>
                    </div>
                  </form>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </div>
  );
};

export default AllProducts;
