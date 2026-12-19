import { Link, isRouteErrorResponse, useRouteError } from "react-router";
import { FiArrowLeft, FiHome, FiShoppingBag } from "react-icons/fi";
import useBranding from "../../hooks/useBranding";

const ErrorPage = () => {
  const error = useRouteError();
  const { branding, assets } = useBranding();

  const isNotFound =
    !error ||
    (isRouteErrorResponse(error) && error.status === 404) ||
    error?.status === 404;

  const heading = isNotFound
    ? "পেজটি খুঁজে পাওয়া যায়নি"
    : "কিছু একটা ভুল হয়েছে";

  const message = isNotFound
    ? "আপনি যে পেজটি খুঁজছেন সেটি নেই অথবা সরিয়ে ফেলা হয়েছে। নিচের বাটন থেকে হোমপেজ বা পণ্যের তালিকায় ফিরে যান।"
    : "পেজটি লোড করতে গিয়ে একটি সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন অথবা নিচের বাটন থেকে হোমপেজে ফিরে যান।";

  return (
    <section className="flex min-h-screen items-center justify-center bg-brand-cream px-4 py-16 text-brand-ink">
      <div className="w-full max-w-lg rounded-3xl border border-brand-border bg-brand-surface p-8 text-center shadow-sm sm:p-10">
        <div className="relative mx-auto mb-5 flex h-24 w-24 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-brand-secondary"
          />
          <img
            src={assets.mark}
            alt=""
            aria-hidden="true"
            width={512}
            height={512}
            className="relative h-14 w-14 object-contain"
          />
        </div>

        <p
          aria-hidden="true"
          className="hind-siliguri-semibold mb-1 text-sm tracking-[0.2em] text-brand-gold"
        >
          {isNotFound ? "৪০৪" : "ত্রুটি"}
        </p>

        <h1 className="noto-serif-bengali-normal text-2xl text-brand-forest sm:text-3xl">
          {heading}
        </h1>

        <span
          aria-hidden="true"
          className="mx-auto mt-3 block h-1 w-16 rounded-full bg-gradient-to-r from-brand-gold to-brand-leaf"
        />

        <p className="hind-siliguri-regular mt-4 text-sm leading-7 text-brand-neutral-600 sm:text-base">
          {message}
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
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
            পণ্য দেখুন
          </Link>
        </div>

        <p className="hind-siliguri-regular mt-6 inline-flex items-center gap-1.5 text-xs text-brand-neutral-600">
          <FiArrowLeft aria-hidden="true" />
          {branding.brandNameBn} — গ্রামীণ স্বাদের আসল ঠিকানা
        </p>
      </div>
    </section>
  );
};

export default ErrorPage;
