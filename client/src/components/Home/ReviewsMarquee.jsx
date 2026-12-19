import Marquee from "react-fast-marquee";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { FaStar } from "react-icons/fa";
import { FiMessageSquare, FiRefreshCcw } from "react-icons/fi";
import useAxiosPublic from "../../hooks/useAxiosPublic";

const getStarValue = (review) => {
  const raw = review?.stars ?? review?.rating;
  if (raw === null || raw === undefined || raw === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  return Math.min(5, Math.max(0, num));
};

const getDisplayName = (review) => {
  if (review?.anonymous) return "নাম প্রকাশে অনিচ্ছুক";
  const name = String(review?.name ?? "").trim();
  return name || "একজন ক্রেতা";
};

const getReviewDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return date.toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
};

export const ReviewsMarquee = () => {
  const axiosPublic = useAxiosPublic();

  const {
    data: reviews,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["reviews"],
    queryFn: async () => {
      const res = await axiosPublic.get("/reviews");
      return Array.isArray(res.data) ? res.data : [];
    },
    staleTime: 60_000, // cache for 1 min
    refetchOnWindowFocus: false,
  });

  // Only real reviews from the API are ever displayed (no seed/fallback reviews)
  const list = Array.isArray(reviews)
    ? reviews.filter(
        (r) => r && typeof r === "object" && String(r.text ?? "").trim().length > 0
      )
    : [];

  return (
    <section className="bg-brand-cream py-8 sm:py-12">
      {/* Heading */}
      <div className="mx-auto max-w-2xl px-4 text-center">
        <h2 className="noto-serif-bengali-normal text-2xl text-brand-forest md:text-3xl">
          ক্রেতারা যা বলছেন
        </h2>
        <span
          aria-hidden="true"
          className="mx-auto mt-2.5 block h-1 w-20 rounded-full bg-gradient-to-r from-brand-gold to-brand-leaf"
        />
        <p className="hind-siliguri-regular mt-3 text-sm leading-7 text-brand-neutral-600 sm:text-base">
          আমাদের পণ্য নিয়ে ক্রেতাদের বাস্তব অভিজ্ঞতা।
        </p>
      </div>

      {/* Loading skeleton (shaped like review cards) */}
      {isLoading ? (
        <div
          role="status"
          aria-busy="true"
          aria-label="রিভিউ লোড হচ্ছে"
          className="mt-6 flex gap-0 overflow-hidden px-4"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="mx-2 flex min-h-[156px] w-[280px] shrink-0 flex-col rounded-2xl border border-brand-border bg-brand-surface p-4 shadow-sm sm:mx-3 sm:w-[320px]"
            >
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <span
                      key={s}
                      className="h-3.5 w-3.5 animate-pulse rounded-sm bg-brand-secondary motion-reduce:animate-none"
                    />
                  ))}
                </div>
                <span className="h-3 w-8 animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
              </div>
              <div className="mt-3 space-y-2">
                <div className="h-3 w-full animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
                <div className="h-3 w-11/12 animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
              </div>
              <div className="mt-auto flex items-center gap-2 border-t border-brand-border/70 pt-3">
                <span className="h-7 w-7 animate-pulse rounded-full bg-brand-secondary motion-reduce:animate-none" />
                <span className="h-3 w-24 animate-pulse rounded bg-brand-secondary motion-reduce:animate-none" />
              </div>
            </div>
          ))}
          <span className="sr-only">রিভিউ লোড হচ্ছে…</span>
        </div>
      ) : isError ? (
        /* Error state */
        <div
          role="alert"
          className="mx-4 mt-6 flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-8 text-center sm:mx-auto sm:max-w-xl"
        >
          <p className="hind-siliguri-regular text-red-700">
            রিভিউগুলো লোড করা যায়নি।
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
      ) : list.length === 0 ? (
        /* Honest empty state */
        <div className="mx-auto mt-6 max-w-xl px-4">
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-border bg-brand-surface px-4 py-9 text-center">
            <span
              aria-hidden="true"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-secondary text-xl text-brand-forest"
            >
              <FiMessageSquare />
            </span>
            <p className="hind-siliguri-semibold text-brand-ink">
              এখনও কোনো রিভিউ নেই
            </p>
            <p className="hind-siliguri-regular text-sm leading-6 text-brand-neutral-600">
              আপনার অভিজ্ঞতা শেয়ার করে প্রথম রিভিউয়ার হোন।
            </p>
            <Link
              to="/all-products"
              className="hind-siliguri-semibold mt-1 inline-flex items-center gap-2 rounded-xl bg-brand-forest px-4 py-2 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            >
              পণ্য দেখুন
            </Link>
          </div>
        </div>
      ) : (
        /* Real reviews marquee with edge fades */
        <div
          role="region"
          aria-label="ক্রেতাদের রিভিউ"
          className="relative mt-6 py-2"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-brand-cream to-transparent sm:w-24"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-brand-cream to-transparent sm:w-24"
          />

          <Marquee autoFill gradient={false} speed={40} pauseOnHover pauseOnClick>
            {list.map((r, i) => {
              const stars = getStarValue(r);
              const roundedStars = stars === null ? 0 : Math.round(stars);
              const starText =
                stars === null
                  ? null
                  : stars.toLocaleString("bn-BD", {
                      maximumFractionDigits: 1,
                    });
              const displayName = getDisplayName(r);
              const text = String(r.text ?? "").trim();
              const dateText = getReviewDate(r.createdAt);

              return (
                <article
                  key={r._id || `${displayName}-${i}`}
                  className="mx-2 my-2 flex min-h-[156px] w-[280px] shrink-0 flex-col rounded-2xl border border-brand-border bg-brand-surface p-4 shadow-sm transition-[box-shadow,border-color] duration-200 hover:border-brand-gold/60 hover:shadow-md sm:mx-3 sm:w-[320px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-0.5"
                      role="img"
                      aria-label={
                        starText
                          ? `${starText} / ৫ রেটিং`
                          : "রেটিং দেওয়া হয়নি"
                      }
                    >
                      {Array.from({ length: 5 }).map((_, s) => (
                        <FaStar
                          key={s}
                          aria-hidden="true"
                          className={`h-3.5 w-3.5 ${
                            s < roundedStars
                              ? "text-brand-gold"
                              : "text-brand-border"
                          }`}
                        />
                      ))}
                    </div>
                    {starText && (
                      <span className="hind-siliguri-semibold text-xs text-brand-neutral-600">
                        {starText}
                      </span>
                    )}
                  </div>

                  <p className="hind-siliguri-regular mt-2.5 line-clamp-4 flex-1 text-sm leading-6 text-brand-ink/85">
                    “{text}”
                  </p>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-brand-border/70 pt-2.5">
                    <span className="hind-siliguri-semibold truncate text-sm text-brand-forest">
                      {displayName}
                    </span>
                    {dateText && (
                      <span className="hind-siliguri-regular shrink-0 text-[11px] text-brand-neutral-600">
                        {dateText}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </Marquee>
        </div>
      )}
    </section>
  );
};

export default ReviewsMarquee;
