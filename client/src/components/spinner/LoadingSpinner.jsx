import logoMark from "../../assets/logo-mark.svg";

/**
 * Branded loader for আদি স্বাদ.
 *
 * Backwards compatible props:
 * - smallHeight: compact-ish section loader (fixed comfortable height)
 * - fullPage: fills the viewport (route guards)
 * - compact: extra-tight inline loader (no visible label)
 * - label: optional Bengali loading label
 */
const LoadingSpinner = ({
  smallHeight = false,
  fullPage = false,
  compact = false,
  label = "লোড হচ্ছে…",
}) => {
  const heightClass = fullPage
    ? "min-h-screen"
    : compact
    ? "min-h-[120px] py-6"
    : smallHeight
    ? "min-h-[220px] py-8"
    : "min-h-[40vh] py-10";

  const badgeSize = compact ? "h-14 w-14" : "h-20 w-20";
  const logoSize = compact ? "h-8 w-8" : "h-11 w-11";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`flex w-full flex-col items-center justify-center gap-4 px-4 ${heightClass}`}
    >
      <div
        aria-hidden="true"
        className="relative grid shrink-0 place-items-center"
      >
        <span
          className={`${badgeSize} rounded-full bg-brand-secondary/70 shadow-[0_10px_28px_-14px_rgba(20,83,45,0.55)] ring-1 ring-brand-border/80`}
        />
        <span
          className={`brand-loader__ring absolute left-1/2 top-1/2 ${badgeSize} -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-transparent border-r-brand-gold border-t-brand-forest`}
        />
        <span
          className={`brand-loader__ring--reverse absolute left-1/2 top-1/2 ${badgeSize} -translate-x-1/2 -translate-y-1/2 scale-[1.22] rounded-full border-2 border-transparent border-b-brand-gold/80 border-l-brand-leaf/70`}
        />
        <img
          src={logoMark}
          alt=""
          width={compact ? 32 : 44}
          height={compact ? 32 : 44}
          className={`brand-loader__mark relative ${logoSize} object-contain`}
        />
      </div>

      {!compact && (
        <p className="hind-siliguri-medium text-sm tracking-wide text-brand-neutral-600">
          {label}
        </p>
      )}

      <span className="sr-only">লোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন…</span>
    </div>
  );
};

export default LoadingSpinner;
