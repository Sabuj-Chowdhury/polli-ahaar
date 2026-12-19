import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BrandingContext from "../context/BrandingContext";
import useAxiosPublic from "../hooks/useAxiosPublic";
import defaultMark from "../assets/logo-mark.svg";
import defaultHorizontal from "../assets/logo-horizontal.svg";
import defaultStacked from "../assets/logo-stacked.svg";
import defaultHero from "../assets/hero-village.svg";

// Same fields / defaults as the current site content and the Backend contract.
// URL fields stay as raw strings ("" means "use the built-in default asset").
const DEFAULT_BRANDING = {
  brandNameBn: "আদি স্বাদ",
  brandNameEn: "Aadi Swad",
  taglineBn: "গ্রামীণ স্বাদ, খাঁটি পণ্য",
  footerDescription:
    "খাঁটি মধু, দেশি চাল, ঘি ও মশলা—গ্রামীণ স্বাদের আসল ঠিকানা। বিশুদ্ধ ও নিরাপদ খাদ্য, সারা দেশে ডেলিভারি।",
  logoMarkUrl: "",
  logoHorizontalUrl: "",
  logoStackedUrl: "",
  faviconUrl: "",
  heroEyebrow: "গ্রাম থেকে আপনার ঘরে — খাঁটি ও নিরাপদ",
  heroTitlePrefix: "গ্রামীণ স্বাদের",
  heroTitleHighlight: "আসল ঠিকানা",
  heroSubtitle: "খাঁটি মধু, দেশি চাল, ঘি ও মশলার বিশ্বস্ত সংগ্রহ—এখন ঘরে বসেই।",
  heroBadgeTitle: "১০০% খাঁটি পণ্য",
  heroBadgeSubtitle: "বিশ্বস্ত উৎস থেকে সংগ্রহ",
  heroPrimaryCtaLabel: "এখনই কিনুন",
  heroPrimaryCtaHref: "/all-products",
  heroSecondaryCtaLabel: "আমাদের সম্পর্কে জানুন",
  heroSecondaryCtaHref: "/about",
  heroLiveLabel: "ভোরের উঠান",
  heroLiveBadge: "লাইভ",
  heroMediaType: "image",
  heroImageUrl: "",
  heroVideoUrl: "",
  heroVideoPosterUrl: "",
};

const SETTING_KEYS = Object.keys(DEFAULT_BRANDING);

const normalizeSettings = (raw) => {
  const merged = { ...DEFAULT_BRANDING };

  if (raw && typeof raw === "object") {
    SETTING_KEYS.forEach((key) => {
      const value = raw[key];
      if (typeof value === "string") {
        merged[key] = value;
      } else if (key === "heroMediaType" && value === "video") {
        merged[key] = "video";
      }
    });
  }

  if (merged.heroMediaType !== "video") {
    merged.heroMediaType = "image";
  }

  return merged;
};

const getErrorMessage = (err) =>
  err?.response?.data?.message ||
  err?.response?.data?.error ||
  err?.message ||
  "ব্র্যান্ডিং সেটিংস লোড করা যায়নি।";

const FAVICON_TYPES = [
  [".svg", "image/svg+xml"],
  [".png", "image/png"],
  [".ico", "image/x-icon"],
  [".webp", "image/webp"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
];

const BrandingProvider = ({ children }) => {
  const axiosPublic = useAxiosPublic();
  const [branding, setBranding] = useState(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const mountedRef = useRef(false);

  // Initial fetch (GET /settings) — guarded against unmount / StrictMode re-runs
  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const response = await axiosPublic.get("/settings");
        if (cancelled) return;
        setBranding(normalizeSettings(response?.data?.settings));
        setError(null);
      } catch (err) {
        if (cancelled) return;
        // Keep defaults (or whatever was loaded) if the request fails
        setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadInitial();

    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [axiosPublic]);

  // Re-fetch settings and return the normalized settings (or null on failure)
  const refresh = useCallback(async () => {
    try {
      const response = await axiosPublic.get("/settings");
      const settings = normalizeSettings(response?.data?.settings);
      if (mountedRef.current) {
        setBranding(settings);
        setError(null);
      }
      return settings;
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err));
      }
      return null;
    }
  }, [axiosPublic]);

  // Resolved assets: raw branding stays untouched so the admin form edits raw URLs
  const assets = useMemo(
    () => ({
      mark: branding.logoMarkUrl || defaultMark,
      horizontal: branding.logoHorizontalUrl || defaultHorizontal,
      stacked: branding.logoStackedUrl || defaultStacked,
      favicon: branding.faviconUrl || "/favicon.svg",
      heroImage: branding.heroImageUrl || defaultHero,
    }),
    [branding]
  );

  // Keep the browser tab title in sync with the brand name
  useEffect(() => {
    if (typeof document === "undefined") return;
    const bn = (branding.brandNameBn || "").trim();
    const en = (branding.brandNameEn || "").trim();
    const title =
      bn && en
        ? `${bn} — ${en}`
        : bn || en || DEFAULT_BRANDING.brandNameBn;
    document.title = title;
  }, [branding.brandNameBn, branding.brandNameEn]);

  // Keep the favicon <link> in sync with the resolved favicon asset
  useEffect(() => {
    if (typeof document === "undefined") return;

    let link = document.querySelector('link[rel~="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }

    const href = assets.favicon;
    if (link.getAttribute("href") !== href) {
      link.setAttribute("href", href);
    }

    const path = href.split(/[?#]/)[0].toLowerCase();
    const matched = FAVICON_TYPES.find(([ext]) => path.endsWith(ext));
    if (matched) {
      link.setAttribute("type", matched[1]);
    } else {
      link.removeAttribute("type");
    }
  }, [assets.favicon]);

  const value = useMemo(
    () => ({
      branding,
      assets,
      defaults: DEFAULT_BRANDING,
      loading,
      error,
      refresh,
    }),
    [branding, assets, loading, error, refresh]
  );

  return (
    <BrandingContext.Provider value={value}>
      {children}
    </BrandingContext.Provider>
  );
};

export default BrandingProvider;
