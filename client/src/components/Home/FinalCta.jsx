import { Link } from "react-router";
import { FiArrowRight } from "react-icons/fi";
import logoMark from "../../assets/logo-mark.svg";

const PaddyOrnament = ({ className = "" }) => (
  <svg
    viewBox="0 0 120 160"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M18 152C38 108 60 66 102 16"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <ellipse cx="42" cy="104" rx="8" ry="17" transform="rotate(-42 42 104)" fill="currentColor" fillOpacity="0.65" />
    <ellipse cx="58" cy="112" rx="8" ry="17" transform="rotate(18 58 112)" fill="currentColor" fillOpacity="0.5" />
    <ellipse cx="60" cy="72" rx="8" ry="17" transform="rotate(-38 60 72)" fill="currentColor" fillOpacity="0.65" />
    <ellipse cx="76" cy="78" rx="8" ry="17" transform="rotate(24 76 78)" fill="currentColor" fillOpacity="0.5" />
    <ellipse cx="82" cy="40" rx="7.5" ry="16" transform="rotate(-32 82 40)" fill="currentColor" fillOpacity="0.65" />
    <ellipse cx="96" cy="44" rx="7.5" ry="16" transform="rotate(30 96 44)" fill="currentColor" fillOpacity="0.5" />
  </svg>
);

const FinalCTA = () => (
  <section className="px-4 py-8 sm:py-12">
    <div className="relative overflow-hidden rounded-[28px] border border-brand-forest/20 bg-brand-forest p-8 text-center text-brand-cream shadow-lg sm:p-10">
      {/* Subtle brand ornaments (decorative) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-brand-gold/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -right-10 h-56 w-56 rounded-full bg-brand-leaf/20 blur-3xl"
      />
      <PaddyOrnament className="pointer-events-none absolute -left-2 bottom-2 h-32 w-24 text-brand-gold/25 sm:left-4 sm:h-40 sm:w-28" />
      <PaddyOrnament className="pointer-events-none absolute -right-3 top-2 h-32 w-24 -scale-x-100 text-brand-gold-light/20 sm:right-4 sm:h-40 sm:w-28" />
      <img
        src={logoMark}
        alt=""
        aria-hidden="true"
        width={512}
        height={512}
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute -bottom-12 -right-8 h-48 w-48 object-contain opacity-[0.08] sm:h-64 sm:w-64"
      />

      {/* content */}
      <div className="relative z-10 mx-auto max-w-2xl">
        <h2 className="noto-serif-bengali-normal text-2xl sm:text-3xl">
          আজই <span className="text-brand-gold-light">খাঁটি</span> শুরু করুন
        </h2>
        <span
          aria-hidden="true"
          className="mx-auto mt-2.5 block h-1 w-20 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-light"
        />

        {/* trust chips */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Chip>ক্যাশ অন ডেলিভারি</Chip>
          <Chip>সারা দেশে ডেলিভারি</Chip>
          <Chip>৭ দিনের রিটার্ন</Chip>
        </div>

        {/* primary CTA (client-side Link) */}
        <Link
          to="/all-products"
          className="hind-siliguri-semibold group relative mt-6 inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl bg-brand-gold px-6 py-3 text-brand-ink shadow-sm transition-colors hover:bg-brand-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cream focus-visible:ring-offset-2 focus-visible:ring-offset-brand-forest"
          aria-label="সব পণ্য দেখুন"
          title="সব পণ্য দেখুন"
        >
          {/* hover shine */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
          >
            <span className="absolute -left-1/3 top-0 h-full w-1/3 bg-white/30 blur-sm transition-transform duration-700 ease-out group-hover:translate-x-[450%] motion-reduce:hidden" />
          </span>
          <span className="relative z-10">সব পণ্য দেখুন</span>
          <FiArrowRight
            aria-hidden="true"
            className="relative z-10 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
          />
        </Link>
      </div>
    </div>
  </section>
);

const Chip = ({ children }) => (
  <span className="hind-siliguri-regular rounded-full border border-brand-cream/20 bg-brand-cream/10 px-3 py-1 text-sm text-brand-cream/90">
    {children}
  </span>
);

export default FinalCTA;
