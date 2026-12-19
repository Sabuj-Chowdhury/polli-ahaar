import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import { Link } from "react-router";
import { FiArrowRight, FiShield, FiTruck } from "react-icons/fi";
import { FaMoneyBillWave, FaRotate } from "react-icons/fa6";
import fallbackHeroImage from "../../assets/hero-village.svg";
import useBranding from "../../hooks/useBranding";

const MotionDiv = motion.div;
const MotionH1 = motion.h1;
const MotionP = motion.p;

const DEFAULT_COPY = {
  eyebrow: "গ্রাম থেকে আপনার ঘরে — খাঁটি ও নিরাপদ",
  titlePrefix: "গ্রামীণ স্বাদের",
  titleHighlight: "আসল ঠিকানা",
  subtitle:
    "খাঁটি মধু, দেশি চাল, ঘি ও মসলার বিশ্বস্ত সংগ্রহ—এখন ঘরে বসেই।",
  badgeTitle: "১০০% খাঁটি পণ্য",
  badgeSubtitle: "বিশ্বস্ত উৎস থেকে সংগ্রহ",
  primaryCtaLabel: "এখনই কিনুন",
  primaryCtaHref: "/all-products",
  secondaryCtaLabel: "আমাদের সম্পর্কে জানুন",
  secondaryCtaHref: "/about",
  liveLabel: "ভোরের উঠান",
  liveBadge: "লাইভ",
  brandName: "আদি স্বাদ",
};

const textOr = (value, fallback) => {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed || fallback;
};

// Unlike textOr, an explicit empty string is preserved so optional UI
// (eyebrow pill, live pill) can be hidden from the admin panel.
const optionalText = (value, fallback) => {
  if (typeof value !== "string") return fallback;
  return value.trim();
};

const isHttpHref = (href) => /^(https?:)?\/\//i.test(href);
const isAnchorHref = (href) =>
  isHttpHref(href) || /^(mailto:|tel:|#)/i.test(href);

const CtaLink = ({ href, className, children }) => {
  if (isAnchorHref(href)) {
    return (
      <a
        href={href}
        className={className}
        {...(isHttpHref(href)
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
      >
        {children}
      </a>
    );
  }

  return (
    <Link to={href} className={className}>
      {children}
    </Link>
  );
};

const container = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 180,
      damping: 20,
      staggerChildren: 0.08,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 200, damping: 18 },
  },
};

export const Hero = () => {
  const prefersReducedMotion = useReducedMotion();
  const { branding = {}, assets = {} } = useBranding() || {};
  const [failedVideoUrl, setFailedVideoUrl] = useState("");
  const videoRef = useRef(null);

  const eyebrow = optionalText(branding.heroEyebrow, DEFAULT_COPY.eyebrow);
  const titlePrefix = textOr(
    branding.heroTitlePrefix,
    DEFAULT_COPY.titlePrefix,
  );
  const titleHighlight = textOr(
    branding.heroTitleHighlight,
    DEFAULT_COPY.titleHighlight,
  );
  const subtitle = textOr(branding.heroSubtitle, DEFAULT_COPY.subtitle);
  const badgeTitle = textOr(
    branding.heroBadgeTitle,
    DEFAULT_COPY.badgeTitle,
  );
  const badgeSubtitle = textOr(
    branding.heroBadgeSubtitle,
    DEFAULT_COPY.badgeSubtitle,
  );
  const primaryCtaLabel = textOr(
    branding.heroPrimaryCtaLabel,
    DEFAULT_COPY.primaryCtaLabel,
  );
  const primaryCtaHref = textOr(
    branding.heroPrimaryCtaHref,
    DEFAULT_COPY.primaryCtaHref,
  );
  const secondaryCtaLabel = textOr(
    branding.heroSecondaryCtaLabel,
    DEFAULT_COPY.secondaryCtaLabel,
  );
  const secondaryCtaHref = textOr(
    branding.heroSecondaryCtaHref,
    DEFAULT_COPY.secondaryCtaHref,
  );
  const liveLabel = optionalText(
    branding.heroLiveLabel,
    DEFAULT_COPY.liveLabel,
  );
  const liveBadge = optionalText(
    branding.heroLiveBadge,
    DEFAULT_COPY.liveBadge,
  );
  const brandName = textOr(branding.brandNameBn, DEFAULT_COPY.brandName);

  const heroImage = assets.heroImage || fallbackHeroImage;
  const videoUrl =
    typeof branding.heroVideoUrl === "string"
      ? branding.heroVideoUrl.trim()
      : "";
  const videoPosterUrl =
    typeof branding.heroVideoPosterUrl === "string"
      ? branding.heroVideoPosterUrl.trim()
      : "";
  const showVideo =
    branding.heroMediaType === "video" &&
    Boolean(videoUrl) &&
    videoUrl !== failedVideoUrl;

  const ambientPulse = prefersReducedMotion
    ? undefined
    : { opacity: [0.72, 1, 0.72], scale: [1, 1.04, 1] };

  // Respect prefers-reduced-motion: never autoplay; pause any running video.
  useEffect(() => {
    if (!showVideo) return;
    const video = videoRef.current;
    if (!video) return;

    if (prefersReducedMotion) {
      video.pause();
      return;
    }

    if (video.paused) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    }
  }, [prefersReducedMotion, showVideo, videoUrl]);

  return (
    <MotionConfig reducedMotion="user">
      <section className="relative overflow-hidden px-4 py-8 sm:py-12 lg:py-16">
        {/* Decorative harvest-dawn glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-10 -z-10 h-64 w-64 rounded-full bg-brand-gold/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 bottom-0 -z-10 h-72 w-72 rounded-full bg-brand-leaf/10 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-8 md:grid-cols-2 lg:gap-12">
          {/* Left: copy */}
          <MotionDiv
            variants={container}
            initial="hidden"
            animate="show"
            className="max-w-xl"
          >
            {eyebrow ? (
              <MotionP
                variants={item}
                className="hind-siliguri-semibold mb-3 inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-surface px-3.5 py-1.5 text-xs text-brand-forest shadow-sm"
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-brand-gold"
                />
                {eyebrow}
              </MotionP>
            ) : null}

            <MotionH1
              variants={item}
              className="noto-serif-bengali-normal text-3xl leading-tight text-brand-forest sm:text-4xl md:text-5xl"
            >
              {titlePrefix}
              {titlePrefix && titleHighlight ? " " : null}
              <span className="relative inline-block">
                {titleHighlight}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 left-0 h-1.5 w-full rounded-full bg-brand-gold/60"
                />
              </span>
            </MotionH1>

            <MotionP
              variants={item}
              className="hind-siliguri-regular mt-4 text-base leading-8 text-brand-neutral-600 sm:text-lg"
            >
              {subtitle}
            </MotionP>

            {/* CTAs */}
            <MotionDiv
              variants={item}
              className="mt-6 flex flex-wrap items-center gap-3"
            >
              <CtaLink
                href={primaryCtaHref}
                className="hind-siliguri-semibold group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-brand-forest to-brand-leaf px-6 py-3 text-white shadow-sm transition-shadow duration-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-cream"
              >
                {/* hover shine */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
                >
                  <span className="absolute -left-1/3 top-0 h-full w-1/3 bg-white/20 blur-sm transition-transform duration-700 ease-out group-hover:translate-x-[450%] motion-reduce:hidden" />
                </span>
                <span className="relative z-10">{primaryCtaLabel}</span>
                <FiArrowRight
                  aria-hidden="true"
                  className="relative z-10 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
                />
              </CtaLink>

              <CtaLink
                href={secondaryCtaHref}
                className="hind-siliguri-medium inline-flex items-center justify-center rounded-2xl border border-brand-border bg-brand-surface px-5 py-3 text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-cream"
              >
                {secondaryCtaLabel}
              </CtaLink>
            </MotionDiv>

            {/* Trust chips */}
            <MotionDiv variants={item} className="mt-5 flex flex-wrap gap-2">
              <TrustItem
                icon={<FaMoneyBillWave aria-hidden="true" />}
                text="ক্যাশ অন ডেলিভারি"
              />
              <TrustItem
                icon={<FiTruck aria-hidden="true" />}
                text="সারা দেশে ডেলিভারি"
              />
              <TrustItem
                icon={<FaRotate aria-hidden="true" />}
                text="৭ দিনের রিটার্ন"
              />
            </MotionDiv>
          </MotionDiv>

          {/* Right: image / video */}
          <MotionDiv
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="relative"
          >
            <MotionDiv
              aria-hidden="true"
              animate={ambientPulse}
              transition={{ duration: 9, ease: "easeInOut", repeat: Infinity }}
              className="pointer-events-none absolute -inset-3 -z-10 rounded-[2rem] bg-gradient-to-br from-brand-gold/20 via-brand-secondary/60 to-brand-leaf/15 blur-xl"
            />

            <div className="relative overflow-hidden rounded-3xl border border-brand-border bg-brand-surface shadow-lg">
              {showVideo ? (
                <video
                  key={videoUrl}
                  ref={videoRef}
                  src={videoUrl}
                  poster={videoPosterUrl || heroImage}
                  autoPlay={!prefersReducedMotion}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  controls={false}
                  aria-label={`${brandName} — ভোরের উঠানে গ্রামীণ খাদ্যপণ্যের ভিডিও`}
                  onError={() => setFailedVideoUrl(videoUrl)}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <img
                  src={heroImage}
                  alt={`${brandName} — ভোরের উঠানে গ্রামীণ খাদ্যপণ্য`}
                  width={1600}
                  height={1200}
                  fetchPriority="high"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover"
                />
              )}

              {/* Cinematic grade + slow light sweep (decorative) */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-brand-forest/10 via-transparent to-brand-ink/20"
              />
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/20 to-transparent"
                animate={
                  prefersReducedMotion ? undefined : { x: ["0%", "330%"] }
                }
                transition={{
                  duration: 2.8,
                  ease: "easeInOut",
                  repeat: Infinity,
                  repeatDelay: 6.5,
                }}
              />

              {/* Living-scene pill (decorative) */}
              {liveLabel || liveBadge ? (
                <span
                  aria-hidden="true"
                  className="hind-siliguri-semibold pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-brand-surface/85 px-2.5 py-1 text-[11px] leading-none text-brand-forest shadow-sm backdrop-blur-sm sm:left-4 sm:top-4"
                >
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-leaf opacity-70 motion-reduce:hidden" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-leaf" />
                  </span>
                  {liveLabel}
                  {liveLabel && liveBadge ? (
                    <span className="h-1 w-1 rounded-full bg-brand-gold" />
                  ) : null}
                  {liveBadge ? (
                    <span className="rounded-full bg-brand-gold/25 px-1.5 py-0.5 text-[10px] text-brand-forest">
                      {liveBadge}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </div>

            {/* Honest trust badge */}
            <MotionDiv
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.45, ease: "easeOut", delay: 0.15 }}
              className="absolute bottom-3 left-3 right-3 flex items-center gap-3 rounded-2xl border border-brand-border bg-brand-surface/95 px-3.5 py-2.5 shadow-md sm:bottom-4 sm:left-4 sm:right-auto"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-secondary text-brand-forest"
              >
                <FiShield />
              </span>
              <div>
                <p className="hind-siliguri-semibold text-sm leading-tight text-brand-forest">
                  {badgeTitle}
                </p>
                <p className="hind-siliguri-regular text-[11px] leading-tight text-brand-neutral-600">
                  {badgeSubtitle}
                </p>
              </div>
            </MotionDiv>
          </MotionDiv>
        </div>
      </section>
    </MotionConfig>
  );
};

const TrustItem = ({ icon, text }) => (
  <div className="flex items-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-3 py-2 shadow-sm">
    <span aria-hidden="true" className="text-brand-forest">
      {icon}
    </span>
    <span className="hind-siliguri-regular text-sm text-brand-ink/85">
      {text}
    </span>
  </div>
);

export default Hero;
