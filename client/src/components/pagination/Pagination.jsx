import { useMemo } from "react";
import {
  MdFirstPage,
  MdLastPage,
  MdNavigateBefore,
  MdNavigateNext,
} from "react-icons/md";
import { formatNumber } from "../../utils/format";

const DEFAULT_PAGE_SIZES = [10, 20, 30, 50];

export const Pagination = ({
  page = 1,
  pages = 1,
  total = 0,
  onPageChange,
  pageSize,
  onPageSizeChange,
  itemLabel = "ফলাফল",
  pageSizeOptions = DEFAULT_PAGE_SIZES,
}) => {
  const safePages = Math.max(1, Math.floor(Number(pages) || 1));
  const rawPage = Math.floor(Number(page) || 1);
  const safePage = Math.min(Math.max(rawPage, 1), safePages);
  const canPage = typeof onPageChange === "function";

  const sizes =
    Array.isArray(pageSizeOptions) && pageSizeOptions.length > 0
      ? pageSizeOptions
      : DEFAULT_PAGE_SIZES;
  const numericSize = Number(pageSize);
  const effectivePageSize = sizes.includes(numericSize)
    ? numericSize
    : sizes[0];

  // build page numbers with ellipses
  const numbers = useMemo(() => {
    if (safePages <= 7) {
      return Array.from({ length: safePages }, (_, i) => i + 1);
    }
    const arr = [1];
    const left = Math.max(2, safePage - 1);
    const right = Math.min(safePages - 1, safePage + 1);
    if (left > 2) arr.push("…");
    for (let p = left; p <= right; p++) arr.push(p);
    if (right < safePages - 1) arr.push("…");
    arr.push(safePages);
    return arr;
  }, [safePage, safePages]);

  const goTo = (target) => {
    if (!canPage) return;
    const next = Math.min(Math.max(1, Number(target) || 1), safePages);
    if (next === safePage) return;
    onPageChange(next);
  };

  const handlePageSizeChange = (e) => {
    const next = Number(e.target.value);
    if (!Number.isFinite(next) || next <= 0) return;
    if (typeof onPageSizeChange === "function") {
      onPageSizeChange(next);
    }
  };

  const navBtn =
    "inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-brand-border bg-brand-surface px-2.5 py-2 text-brand-ink transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-brand-surface sm:px-3";

  const safeTotal = Number.isFinite(Number(total)) ? Number(total) : 0;

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row sm:items-center">
      <div className="hind-siliguri-regular text-sm text-brand-neutral-600">
        মোট{" "}
        <span className="hind-siliguri-semibold text-brand-ink">
          {formatNumber(safeTotal)}
        </span>{" "}
        টি {itemLabel}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => goTo(1)}
          disabled={!canPage || safePage <= 1}
          className={navBtn}
          aria-label="প্রথম পেজে যান"
          title="প্রথম পেজ"
        >
          <MdFirstPage size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => goTo(safePage - 1)}
          disabled={!canPage || safePage <= 1}
          className={navBtn}
          aria-label="আগের পেজে যান"
          title="আগের পেজ"
        >
          <MdNavigateBefore size={18} aria-hidden="true" />
        </button>

        <div className="flex flex-wrap items-center justify-center gap-1">
          {numbers.map((n, idx) =>
            n === "…" ? (
              <span
                key={`dots-${idx}`}
                aria-hidden="true"
                className="px-1.5 text-brand-neutral-600"
              >
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => goTo(n)}
                disabled={!canPage}
                aria-label={`পৃষ্ঠা ${formatNumber(n)}`}
                aria-current={n === safePage ? "page" : undefined}
                className={`min-h-[38px] min-w-[38px] rounded-xl px-2.5 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 disabled:cursor-not-allowed sm:min-w-[40px] sm:px-3 ${
                  n === safePage
                    ? "hind-siliguri-semibold bg-brand-forest text-white"
                    : "hind-siliguri-regular border border-brand-border bg-brand-surface text-brand-ink hover:bg-brand-secondary"
                }`}
              >
                {formatNumber(n)}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => goTo(safePage + 1)}
          disabled={!canPage || safePage >= safePages}
          className={navBtn}
          aria-label="পরের পেজে যান"
          title="পরের পেজ"
        >
          <MdNavigateNext size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => goTo(safePages)}
          disabled={!canPage || safePage >= safePages}
          className={navBtn}
          aria-label="শেষ পেজে যান"
          title="শেষ পেজ"
        >
          <MdLastPage size={18} aria-hidden="true" />
        </button>

        {typeof onPageSizeChange === "function" && (
          <select
            value={effectivePageSize}
            onChange={handlePageSizeChange}
            className="hind-siliguri-regular ml-1 min-h-[38px] rounded-xl border border-brand-border bg-brand-surface px-2.5 py-2 text-sm text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1"
            aria-label="প্রতি পেজে কতটি দেখানো হবে"
            title="প্রতি পেজে আইটেম সংখ্যা"
          >
            {sizes.map((n) => (
              <option key={n} value={n}>
                প্রতি পেজে {formatNumber(n)}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
};

export default Pagination;
