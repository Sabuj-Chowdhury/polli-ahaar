import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiEye,
  FiImage,
  FiRefreshCw,
  FiRotateCcw,
  FiSave,
  FiUpload,
  FiVideo,
} from "react-icons/fi";
import useBranding from "../../../hooks/useBranding";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import { imageUpload } from "../../../utils/imageBBApi";

const SETTING_KEYS = [
  "brandNameBn",
  "brandNameEn",
  "taglineBn",
  "footerDescription",
  "logoMarkUrl",
  "logoHorizontalUrl",
  "logoStackedUrl",
  "faviconUrl",
  "heroEyebrow",
  "heroTitlePrefix",
  "heroTitleHighlight",
  "heroSubtitle",
  "heroBadgeTitle",
  "heroBadgeSubtitle",
  "heroPrimaryCtaLabel",
  "heroPrimaryCtaHref",
  "heroSecondaryCtaLabel",
  "heroSecondaryCtaHref",
  "heroLiveLabel",
  "heroLiveBadge",
  "heroMediaType",
  "heroImageUrl",
  "heroVideoUrl",
  "heroVideoPosterUrl",
];

const URL_FIELDS = [
  "logoMarkUrl",
  "logoHorizontalUrl",
  "logoStackedUrl",
  "faviconUrl",
  "heroImageUrl",
  "heroVideoUrl",
  "heroVideoPosterUrl",
  "heroPrimaryCtaHref",
  "heroSecondaryCtaHref",
];

const LOGO_FIELDS = [
  {
    field: "logoMarkUrl",
    assetKey: "mark",
    label: "মার্ক লোগো (ছোট আইকন)",
    hint: "নেভবার, সাইডবার ও ছোট জায়গায় দেখা যায়।",
  },
  {
    field: "logoHorizontalUrl",
    assetKey: "horizontal",
    label: "হরাইজন্টাল লোগো (আড়াআড়ি)",
    hint: "ফুটার ও চওড়া জায়গায় দেখা যায়।",
  },
  {
    field: "logoStackedUrl",
    assetKey: "stacked",
    label: "স্ট্যাকড লোগো (উপর-নিচ)",
    hint: "লগইন, সাইনআপ ও আমাদের সম্পর্কে পেজে দেখা যায়।",
  },
  {
    field: "faviconUrl",
    assetKey: "favicon",
    label: "ফ্যাভিকন (ব্রাউজার ট্যাব আইকন)",
    hint: "ব্রাউজারের ট্যাবে দেখা ছোট আইকন।",
  },
];

const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/svg+xml",
];
const IMAGE_ACCEPT = ALLOWED_IMAGE_TYPES.join(",");
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

// "/" + site path OR an absolute http(s) URL
const URL_PATTERN = /^(?:https?:\/\/\S+|\/(?!\/)\S*)$/i;

const inputClass =
  "hind-siliguri-regular mt-1.5 w-full rounded-xl border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-ink outline-none transition placeholder:text-brand-neutral-600/50 focus:border-brand-forest focus:ring-2 focus:ring-brand-gold/30";
const inputErrorClass =
  "border-red-400 focus:border-red-500 focus:ring-red-200";
const labelClass = "hind-siliguri-medium block text-sm text-brand-ink";
const hintClass =
  "hind-siliguri-regular mt-1 block text-xs leading-5 text-brand-neutral-600";
const errorClass =
  "hind-siliguri-regular mt-1 flex items-start gap-1 text-xs leading-5 text-red-600";

const Spinner = ({ className = "h-4 w-4" }) => (
  <span
    aria-hidden="true"
    className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
  />
);

const FieldError = ({ id, children }) =>
  children ? (
    <p id={id} role="alert" className={errorClass}>
      <FiAlertCircle className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  ) : null;

const buildFormState = (source, fallback) => {
  const next = {};
  SETTING_KEYS.forEach((key) => {
    const value = source ? source[key] : undefined;
    next[key] = typeof value === "string" ? value : fallback[key] ?? "";
  });
  if (next.heroMediaType !== "video") next.heroMediaType = "image";
  return next;
};

// Only currently visible media fields are validated; hidden media fields are
// sanitized before sending so an unseen input can never block saving.
const getActiveUrlFields = (values) =>
  URL_FIELDS.filter((field) => {
    if (field === "heroVideoUrl" || field === "heroVideoPosterUrl") {
      return values.heroMediaType === "video";
    }
    if (field === "heroImageUrl") {
      return values.heroMediaType !== "video";
    }
    return true;
  });

const validateForm = (values) => {
  const next = {};

  if (!(values.brandNameBn || "").trim()) {
    next.brandNameBn = "ব্র্যান্ডের নাম (বাংলা) অবশ্যই দিতে হবে।";
  }

  getActiveUrlFields(values).forEach((key) => {
    const val = (values[key] || "").trim();
    if (val && !URL_PATTERN.test(val)) {
      next[key] =
        "লিংক অবশ্যই / দিয়ে শুরু হতে হবে অথবা http:// বা https:// দিয়ে পূর্ণ হতে হবে।";
    }
  });

  if (values.heroMediaType !== "image" && values.heroMediaType !== "video") {
    next.heroMediaType = "মিডিয়ার ধরন ছবি অথবা ভিডিও হতে হবে।";
  }

  if (values.heroMediaType === "video" && !(values.heroVideoUrl || "").trim()) {
    next.heroVideoUrl = "ভিডিও মোডে ভিডিও URL অবশ্যই দিতে হবে।";
  }

  return next;
};

const TextField = ({
  id,
  name,
  label,
  value,
  onChange,
  error,
  hint,
  placeholder,
  required = false,
  textarea = false,
  rows = 3,
  wrapperClassName = "",
}) => {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const common = {
    id,
    name,
    value,
    onChange,
    placeholder,
    required: required || undefined,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: `${inputClass} ${error ? inputErrorClass : ""}`,
  };

  return (
    <div className={wrapperClassName}>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && (
          <span className="text-red-600" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {textarea ? (
        <textarea
          {...common}
          rows={rows}
          className={`${common.className} resize-y`}
        />
      ) : (
        <input {...common} type="text" />
      )}
      {hint && (
        <p id={hintId} className={hintClass}>
          {hint}
        </p>
      )}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
};

const ImageSourceRow = ({
  id,
  urlInputId,
  label,
  hint,
  value,
  previewSrc,
  previewAlt,
  uploading,
  uploadError,
  error,
  urlOpen,
  onToggleUrl,
  onUrlChange,
  onUrlFocus,
  onClear,
  onFileSelect,
}) => {
  const urlFieldId = urlInputId || `${id}-url`;
  const errorId = `${id}-error`;
  const showUrl = urlOpen || Boolean(value);

  return (
    <div className="rounded-2xl border border-brand-border bg-brand-cream/50 p-3.5 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-brand-border bg-brand-surface p-1.5">
          <img
            src={previewSrc}
            alt={previewAlt}
            className="h-full w-full object-contain"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="hind-siliguri-semibold text-sm text-brand-ink">
            {label}
          </p>
          <p className="hind-siliguri-regular mt-0.5 text-xs leading-5 text-brand-neutral-600">
            {hint}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <input
              id={id}
              type="file"
              accept={IMAGE_ACCEPT}
              className="peer sr-only"
              disabled={uploading}
              aria-label={`${label} ছবি আপলোড`}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) onFileSelect(file);
              }}
            />
            <label
              htmlFor={id}
              className={`hind-siliguri-medium inline-flex items-center gap-1.5 rounded-lg border border-brand-forest/20 bg-brand-surface px-3 py-1.5 text-xs text-brand-forest transition peer-focus-visible:ring-2 peer-focus-visible:ring-brand-gold peer-focus-visible:ring-offset-2 ${
                uploading
                  ? "pointer-events-none opacity-70"
                  : "cursor-pointer hover:bg-brand-secondary"
              }`}
            >
              {uploading ? (
                <Spinner className="h-3.5 w-3.5" />
              ) : (
                <FiUpload aria-hidden="true" />
              )}
              {uploading ? "আপলোড হচ্ছে…" : "ছবি আপলোড"}
            </label>

            <button
              type="button"
              onClick={onClear}
              disabled={uploading || !value}
              title={
                value
                  ? "বিল্ট-ইন ডিফল্ট ব্যবহার করুন"
                  : "বিল্ট-ইন ডিফল্ট ব্যবহৃত হচ্ছে"
              }
              className="hind-siliguri-medium rounded-lg border border-brand-border bg-brand-surface px-3 py-1.5 text-xs text-brand-neutral-600 transition hover:bg-brand-secondary hover:text-brand-forest disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            >
              ডিফল্ট
            </button>

            {!value && (
              <button
                type="button"
                onClick={onToggleUrl}
                aria-expanded={urlOpen}
                aria-controls={urlOpen ? urlFieldId : undefined}
                className="hind-siliguri-medium rounded-lg px-2 py-1.5 text-xs text-brand-forest underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
              >
                {urlOpen ? "URL লুকান" : "URL দিয়ে যোগ করুন"}
              </button>
            )}
          </div>
        </div>
      </div>

      {showUrl && (
        <div className="mt-3">
          <label
            htmlFor={urlFieldId}
            className="hind-siliguri-medium block text-xs text-brand-neutral-600"
          >
            ছবির URL <span className="font-normal">(ঐচ্ছিক)</span>
          </label>
          <input
            id={urlFieldId}
            type="text"
            inputMode="url"
            value={value}
            onChange={(e) => onUrlChange(e.target.value)}
            onFocus={onUrlFocus}
            placeholder="https://... অথবা /images/logo.svg"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={`${inputClass} mt-1 ${error ? inputErrorClass : ""}`}
          />
          <p className={hintClass}>খালি রাখলে বিল্ট-ইন ডিফল্ট ব্যবহৃত হবে।</p>
          <FieldError id={errorId}>{error}</FieldError>
        </div>
      )}

      {uploadError && (
        <p role="alert" className={`${errorClass} mt-2`}>
          <FiAlertCircle className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{uploadError}</span>
        </p>
      )}
    </div>
  );
};

const MEDIA_OPTIONS = [
  {
    value: "image",
    label: "ছবি",
    description: "একটি স্থির ছবি দেখাবে",
    icon: <FiImage aria-hidden="true" />,
  },
  {
    value: "video",
    label: "ভিডিও",
    description: "ভিডিও চালাবে (mp4 / webm)",
    icon: <FiVideo aria-hidden="true" />,
  },
];

const BrandingSettings = () => {
  const { branding, assets, defaults, loading, error, refresh } = useBranding();
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();

  const makeForm = useCallback(
    (source) => buildFormState(source, defaults),
    [defaults]
  );

  const [form, setForm] = useState(() => buildFormState(branding, defaults));
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingFields, setUploadingFields] = useState({});
  const [uploadErrors, setUploadErrors] = useState({});
  const [urlOpen, setUrlOpen] = useState({});

  const hydratedRef = useRef(false);
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);

  const markDirty = useCallback((value) => {
    dirtyRef.current = value;
    setDirty(value);
  }, []);

  // Sync from context on first load, and afterwards only when the user has no
  // unsaved edits (so background refresh never overwrites what they typed).
  useEffect(() => {
    if (loading) return;
    if (hydratedRef.current && dirtyRef.current) return;
    setForm(makeForm(branding));
    hydratedRef.current = true;
  }, [branding, loading, makeForm]);

  const isUploading = Object.values(uploadingFields).some(Boolean);

  const clearFieldError = (name) => {
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const setFieldValue = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    markDirty(true);
    clearFieldError(name);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFieldValue(name, value);
  };

  const handleFileUpload = async (field, file) => {
    if (!file) return;
    setUploadErrors((prev) => ({ ...prev, [field]: "" }));

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      const message = "শুধু PNG, JPG, WebP, GIF বা SVG ছবি আপলোড করুন।";
      setUploadErrors((prev) => ({ ...prev, [field]: message }));
      toast.error(message);
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      const message = "ছবির সাইজ ৩MB-এর কম হতে হবে।";
      setUploadErrors((prev) => ({ ...prev, [field]: message }));
      toast.error(message);
      return;
    }

    setUploadingFields((prev) => ({ ...prev, [field]: true }));
    try {
      const url = await imageUpload(file);
      if (!url) throw new Error("Upload failed");
      setFieldValue(field, url);
      toast.success("ছবি আপলোড হয়েছে");
    } catch {
      const message = "ছবি আপলোড করা যায়নি। আবার চেষ্টা করুন।";
      setUploadErrors((prev) => ({ ...prev, [field]: message }));
      toast.error(message);
    } finally {
      setUploadingFields((prev) => ({ ...prev, [field]: false }));
    }
  };

  const handleClearField = (field) => {
    setFieldValue(field, "");
    setUrlOpen((prev) => ({ ...prev, [field]: false }));
    setUploadErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleToggleUrl = (field) => {
    setUrlOpen((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleUrlFocus = (field) => {
    setUrlOpen((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const handleRefresh = async () => {
    if (refreshing || saving || isUploading) return;
    if (
      dirtyRef.current &&
      !window.confirm("সেভ না করা পরিবর্তন মুছে যাবে। রিফ্রেশ করতে চান?")
    ) {
      return;
    }

    setRefreshing(true);
    try {
      const settings = await refresh();
      if (!settings) {
        toast.error("সেটিংস লোড করা যায়নি। আবার চেষ্টা করুন।");
        return;
      }
      setForm(makeForm(settings));
      markDirty(false);
      setErrors({});
      setUploadErrors({});
      setUrlOpen({});
      hydratedRef.current = true;
      toast.success("সর্বশেষ সেটিংস লোড হয়েছে");
    } finally {
      setRefreshing(false);
    }
  };

  const handleResetDefaults = () => {
    if (saving || refreshing || isUploading) return;
    const confirmed = window.confirm(
      "সব ঘর ডিফল্ট মানে রিসেট করতে চান? সেভ করার আগ পর্যন্ত সাইটে কোনো পরিবর্তন হবে না।"
    );
    if (!confirmed) return;

    setForm(makeForm(defaults));
    setErrors({});
    setUploadErrors({});
    setUrlOpen({});
    markDirty(true);
    toast("ডিফল্ট মান বসানো হয়েছে — এখন “সেভ করুন” চাপুন।");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (savingRef.current || isUploading) return;

    const validationErrors = validateForm(form);
    const errorKeys = Object.keys(validationErrors);
    if (errorKeys.length > 0) {
      setErrors(validationErrors);
      toast.error(validationErrors[errorKeys[0]]);
      const firstEl = document.getElementById(`branding-${errorKeys[0]}`);
      if (firstEl && typeof firstEl.focus === "function") {
        firstEl.focus();
      }
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const activeUrlFields = getActiveUrlFields(form);
      const payload = {};
      SETTING_KEYS.forEach((key) => {
        let value =
          typeof form[key] === "string" ? form[key].trim() : form[key];
        if (
          URL_FIELDS.includes(key) &&
          !activeUrlFields.includes(key) &&
          value &&
          !URL_PATTERN.test(value)
        ) {
          value = "";
        }
        payload[key] = value;
      });
      payload.heroMediaType =
        payload.heroMediaType === "video" ? "video" : "image";

      const response = await axiosSecure.put("/settings", payload);
      const savedSettings = {
        ...payload,
        ...(response?.data?.settings || {}),
      };

      // Refresh the global context; fall back to the saved payload if GET fails
      const refreshedSettings = await refresh();
      setForm(makeForm(refreshedSettings || savedSettings));
      markDirty(false);
      setErrors({});
      setUploadErrors({});
      setUrlOpen({});
      hydratedRef.current = true;

      try {
        await queryClient.invalidateQueries();
      } catch {
        // Cache invalidation is best-effort only
      }

      toast.success("ব্র্যান্ডিং আপডেট হয়েছে");
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "সেটিংস সেভ করা যায়নি। আবার চেষ্টা করুন।";
      toast.error(message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-3xl border border-brand-border bg-brand-surface p-8 text-center shadow-sm">
          <Spinner className="h-9 w-9 text-brand-forest" />
          <p
            role="status"
            className="hind-siliguri-medium text-sm text-brand-forest"
          >
            ব্র্যান্ডিং সেটিংস লোড হচ্ছে…
          </p>
        </div>
      </div>
    );
  }

  const previewHeroImage = form.heroImageUrl.trim() || assets.heroImage;
  const previewPoster = form.heroVideoPosterUrl.trim() || assets.heroImage;
  const previewVideoUrl = form.heroVideoUrl.trim();

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto w-full max-w-6xl text-brand-ink"
    >
      {/* Page header */}
      <div className="mb-5">
        <p className="hind-siliguri-semibold text-xs uppercase tracking-wide text-brand-gold">
          অ্যাডমিন সেটিংস
        </p>
        <h1 className="noto-serif-bengali-normal mt-1 text-2xl text-brand-forest sm:text-3xl">
          ব্র্যান্ডিং ও হিরো সেটিংস
        </h1>
        <p className="hind-siliguri-regular mt-1.5 max-w-2xl text-sm leading-6 text-brand-neutral-600">
          এখানে ব্র্যান্ডের নাম, লোগো ও হিরো সেকশনের তথ্য বদলাতে পারবেন। নিচের
          পরিবর্তনগুলো করে{" "}
          <span className="hind-siliguri-semibold text-brand-forest">
            সেভ করুন
          </span>{" "}
          চাপলেই পুরো সাইটে দেখা যাবে।
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="hind-siliguri-regular flex items-start gap-2 text-sm leading-6">
            <FiAlertCircle aria-hidden="true" className="mt-1 shrink-0" />
            <span>
              সর্বশেষ সেটিংস লোড করা যায়নি — ডিফল্ট মান দেখানো হচ্ছে।
              <span className="mt-0.5 block text-xs opacity-80">{error}</span>
            </span>
          </p>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || saving}
            className="hind-siliguri-medium inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3.5 py-2 text-xs text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:text-sm"
          >
            {refreshing ? (
              <Spinner className="h-3.5 w-3.5" />
            ) : (
              <FiRefreshCw aria-hidden="true" />
            )}
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
        <div className="space-y-5">
          {/* ============ 1. Brand identity ============ */}
          <section
            aria-labelledby="brand-section-heading"
            className="rounded-3xl border border-brand-border bg-brand-surface p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="hind-siliguri-semibold inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-secondary text-sm text-brand-forest"
              >
                ১
              </span>
              <div>
                <h2
                  id="brand-section-heading"
                  className="noto-serif-bengali-normal text-xl text-brand-forest sm:text-2xl"
                >
                  ব্র্যান্ড পরিচিতি
                </h2>
                <p className="hind-siliguri-regular mt-1 text-sm leading-6 text-brand-neutral-600">
                  এখানে নাম বা পরিচিতি পরিবর্তন করলে পুরো সাইটে নতুন নাম দেখা
                  যাবে।
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <TextField
                id="branding-brandNameBn"
                name="brandNameBn"
                label="ব্র্যান্ডের নাম (বাংলা)"
                required
                value={form.brandNameBn}
                onChange={handleChange}
                error={errors.brandNameBn}
                placeholder="যেমন: আদি স্বাদ"
                hint="নেভবার, ফুটার ও অন্যান্য জায়গায় এই নাম দেখাবে।"
              />
              <TextField
                id="branding-brandNameEn"
                name="brandNameEn"
                label="ব্র্যান্ডের নাম (ইংরেজি)"
                value={form.brandNameEn}
                onChange={handleChange}
                error={errors.brandNameEn}
                placeholder="যেমন: Aadi Swad"
                hint="ব্রাউজার ট্যাবের শিরোনামে ব্যবহৃত হয়।"
              />
              <TextField
                wrapperClassName="sm:col-span-2"
                id="branding-taglineBn"
                name="taglineBn"
                label="ট্যাগলাইন"
                value={form.taglineBn}
                onChange={handleChange}
                error={errors.taglineBn}
                placeholder="যেমন: গ্রামীণ স্বাদ, খাঁটি পণ্য"
                hint="ব্র্যান্ডের সংক্ষিপ্ত পরিচয় বা স্লোগান।"
              />
              <TextField
                wrapperClassName="sm:col-span-2"
                id="branding-footerDescription"
                name="footerDescription"
                label="ফুটারের বর্ণনা"
                textarea
                rows={3}
                value={form.footerDescription}
                onChange={handleChange}
                error={errors.footerDescription}
                placeholder="ফুটারে ব্র্যান্ডের নিচে দেখানো সংক্ষিপ্ত বর্ণনা"
                hint="ওয়েবসাইটের ফুটারে লোগোর নিচে এই লেখা দেখা যাবে।"
              />
            </div>
          </section>

          {/* ============ 2. Logos ============ */}
          <section
            aria-labelledby="logo-section-heading"
            className="rounded-3xl border border-brand-border bg-brand-surface p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="hind-siliguri-semibold inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-secondary text-sm text-brand-forest"
              >
                ২
              </span>
              <div>
                <h2
                  id="logo-section-heading"
                  className="noto-serif-bengali-normal text-xl text-brand-forest sm:text-2xl"
                >
                  লোগো
                </h2>
                <p className="hind-siliguri-regular mt-1 text-sm leading-6 text-brand-neutral-600">
                  লোগো না বদলাতে চাইলে খালি রাখুন — বিল্ট-ইন ডিফল্ট লোগো
                  ব্যবহৃত হবে। ছবি আপলোড করুন (সর্বোচ্চ ৩MB) অথবা চাইলে URL
                  দিন।
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {LOGO_FIELDS.map((item) => (
                <ImageSourceRow
                  key={item.field}
                  id={`branding-${item.field}-file`}
                  urlInputId={`branding-${item.field}`}
                  label={item.label}
                  hint={item.hint}
                  value={form[item.field]}
                  previewSrc={form[item.field] || assets[item.assetKey]}
                  previewAlt={`${branding.brandNameBn} — ${item.label} প্রিভিউ`}
                  uploading={Boolean(uploadingFields[item.field])}
                  uploadError={uploadErrors[item.field]}
                  error={errors[item.field]}
                  urlOpen={Boolean(urlOpen[item.field])}
                  onToggleUrl={() => handleToggleUrl(item.field)}
                  onUrlChange={(value) => setFieldValue(item.field, value)}
                  onUrlFocus={() => handleUrlFocus(item.field)}
                  onClear={() => handleClearField(item.field)}
                  onFileSelect={(file) => handleFileUpload(item.field, file)}
                />
              ))}
            </div>
          </section>

          {/* ============ 3. Hero section ============ */}
          <section
            aria-labelledby="hero-section-heading"
            className="rounded-3xl border border-brand-border bg-brand-surface p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="hind-siliguri-semibold inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-secondary text-sm text-brand-forest"
              >
                ৩
              </span>
              <div>
                <h2
                  id="hero-section-heading"
                  className="noto-serif-bengali-normal text-xl text-brand-forest sm:text-2xl"
                >
                  হিরো সেকশন
                </h2>
                <p className="hind-siliguri-regular mt-1 text-sm leading-6 text-brand-neutral-600">
                  হিরো সেকশনের লেখা, ছবি বা ভিডিও এখান থেকে পরিবর্তন করুন।
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-6">
              {/* Main copy */}
              <div>
                <h3 className="hind-siliguri-semibold flex items-center gap-2 text-sm text-brand-forest">
                  <span
                    aria-hidden="true"
                    className="h-4 w-1 rounded-full bg-brand-gold"
                  />
                  মূল লেখা
                </h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <TextField
                    id="branding-heroTitlePrefix"
                    name="heroTitlePrefix"
                    label="শিরোনামের প্রথম অংশ"
                    value={form.heroTitlePrefix}
                    onChange={handleChange}
                    error={errors.heroTitlePrefix}
                    placeholder="যেমন: গ্রামীণ স্বাদের"
                  />
                  <TextField
                    id="branding-heroTitleHighlight"
                    name="heroTitleHighlight"
                    label="শিরোনামের হাইলাইট অংশ"
                    value={form.heroTitleHighlight}
                    onChange={handleChange}
                    error={errors.heroTitleHighlight}
                    placeholder="যেমন: আসল ঠিকানা"
                    hint="এই অংশটি সোনালি আন্ডারলাইনসহ হাইলাইট হবে।"
                  />
                  <TextField
                    wrapperClassName="sm:col-span-2"
                    id="branding-heroEyebrow"
                    name="heroEyebrow"
                    label="উপরের ছোট লেখা (আইব্রো)"
                    value={form.heroEyebrow}
                    onChange={handleChange}
                    error={errors.heroEyebrow}
                    placeholder="যেমন: গ্রাম থেকে আপনার ঘরে — খাঁটি ও নিরাপদ"
                    hint="শিরোনামের উপরে ছোট ব্যাজে দেখা যায়।"
                  />
                  <TextField
                    wrapperClassName="sm:col-span-2"
                    id="branding-heroSubtitle"
                    name="heroSubtitle"
                    label="সংক্ষিপ্ত বর্ণনা"
                    textarea
                    rows={2}
                    value={form.heroSubtitle}
                    onChange={handleChange}
                    error={errors.heroSubtitle}
                    placeholder="হিরোর নিচে দেখানো সংক্ষিপ্ত বর্ণনা"
                  />
                </div>
              </div>

              {/* Badge + live label */}
              <div>
                <h3 className="hind-siliguri-semibold flex items-center gap-2 text-sm text-brand-forest">
                  <span
                    aria-hidden="true"
                    className="h-4 w-1 rounded-full bg-brand-gold"
                  />
                  ব্যাজ ও লাইভ লেবেল
                </h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <TextField
                    id="branding-heroBadgeTitle"
                    name="heroBadgeTitle"
                    label="ব্যাজের শিরোনাম"
                    value={form.heroBadgeTitle}
                    onChange={handleChange}
                    error={errors.heroBadgeTitle}
                    placeholder="যেমন: ১০০% খাঁটি পণ্য"
                  />
                  <TextField
                    id="branding-heroBadgeSubtitle"
                    name="heroBadgeSubtitle"
                    label="ব্যাজের উপশিরোনাম"
                    value={form.heroBadgeSubtitle}
                    onChange={handleChange}
                    error={errors.heroBadgeSubtitle}
                    placeholder="যেমন: বিশ্বস্ত উৎস থেকে সংগ্রহ"
                  />
                  <TextField
                    id="branding-heroLiveLabel"
                    name="heroLiveLabel"
                    label="লাইভ লেবেল"
                    value={form.heroLiveLabel}
                    onChange={handleChange}
                    error={errors.heroLiveLabel}
                    placeholder="যেমন: ভোরের উঠান"
                    hint="হিরোর ছবি/ভিডিওর উপরে ছোট লেবেলে দেখা যায়।"
                  />
                  <TextField
                    id="branding-heroLiveBadge"
                    name="heroLiveBadge"
                    label="লাইভ ব্যাজ"
                    value={form.heroLiveBadge}
                    onChange={handleChange}
                    error={errors.heroLiveBadge}
                    placeholder="যেমন: লাইভ"
                  />
                </div>
              </div>

              {/* CTA buttons */}
              <div>
                <h3 className="hind-siliguri-semibold flex items-center gap-2 text-sm text-brand-forest">
                  <span
                    aria-hidden="true"
                    className="h-4 w-1 rounded-full bg-brand-gold"
                  />
                  বাটন (CTA)
                </h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <TextField
                    id="branding-heroPrimaryCtaLabel"
                    name="heroPrimaryCtaLabel"
                    label="প্রধান বাটনের লেখা"
                    value={form.heroPrimaryCtaLabel}
                    onChange={handleChange}
                    error={errors.heroPrimaryCtaLabel}
                    placeholder="যেমন: এখনই কিনুন"
                  />
                  <TextField
                    id="branding-heroPrimaryCtaHref"
                    name="heroPrimaryCtaHref"
                    label="প্রধান বাটনের লিংক"
                    value={form.heroPrimaryCtaHref}
                    onChange={handleChange}
                    error={errors.heroPrimaryCtaHref}
                    placeholder="/all-products"
                    hint="/ দিয়ে সাইটের পেজ অথবা https:// দিয়ে পূর্ণ লিংক দিন।"
                  />
                  <TextField
                    id="branding-heroSecondaryCtaLabel"
                    name="heroSecondaryCtaLabel"
                    label="দ্বিতীয় বাটনের লেখা"
                    value={form.heroSecondaryCtaLabel}
                    onChange={handleChange}
                    error={errors.heroSecondaryCtaLabel}
                    placeholder="যেমন: আমাদের সম্পর্কে জানুন"
                  />
                  <TextField
                    id="branding-heroSecondaryCtaHref"
                    name="heroSecondaryCtaHref"
                    label="দ্বিতীয় বাটনের লিংক"
                    value={form.heroSecondaryCtaHref}
                    onChange={handleChange}
                    error={errors.heroSecondaryCtaHref}
                    placeholder="/about"
                    hint="/ দিয়ে সাইটের পেজ অথবা https:// দিয়ে পূর্ণ লিংক দিন।"
                  />
                </div>
              </div>

              {/* Media */}
              <div>
                <h3 className="hind-siliguri-semibold flex items-center gap-2 text-sm text-brand-forest">
                  <span
                    aria-hidden="true"
                    className="h-4 w-1 rounded-full bg-brand-gold"
                  />
                  মিডিয়া (ছবি বা ভিডিও)
                </h3>

                <fieldset className="mt-3">
                  <legend className="hind-siliguri-medium text-sm text-brand-ink">
                    হিরোতে কী দেখাবে?
                  </legend>
                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {MEDIA_OPTIONS.map((option) => {
                      const checked = form.heroMediaType === option.value;
                      return (
                        <label
                          key={option.value}
                          htmlFor={`branding-heroMediaType-${option.value}`}
                          className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition ${
                            checked
                              ? "border-brand-forest bg-brand-secondary/70 ring-2 ring-brand-gold/40"
                              : "border-brand-border bg-brand-cream/40 hover:bg-brand-secondary/40"
                          }`}
                        >
                          <input
                            id={`branding-heroMediaType-${option.value}`}
                            type="radio"
                            name="heroMediaType"
                            value={option.value}
                            checked={checked}
                            onChange={handleChange}
                            className="mt-1 h-4 w-4 shrink-0 accent-[#14532D]"
                          />
                          <span className="min-w-0">
                            <span className="hind-siliguri-semibold flex items-center gap-1.5 text-sm text-brand-forest">
                              {option.icon}
                              {option.label}
                            </span>
                            <span className="hind-siliguri-regular mt-0.5 block text-xs leading-5 text-brand-neutral-600">
                              {option.description}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <FieldError id="branding-heroMediaType-error">
                    {errors.heroMediaType}
                  </FieldError>
                </fieldset>

                {form.heroMediaType === "video" ? (
                  <div className="mt-4 space-y-3">
                    <TextField
                      id="branding-heroVideoUrl"
                      name="heroVideoUrl"
                      label="ভিডিও URL"
                      value={form.heroVideoUrl}
                      onChange={handleChange}
                      error={errors.heroVideoUrl}
                      placeholder="https://.../video.mp4"
                      hint="সরাসরি ভিডিও ফাইলের লিংক দিন (mp4 বা webm)।"
                    />
                    <ImageSourceRow
                      id="branding-heroVideoPosterUrl-file"
                      urlInputId="branding-heroVideoPosterUrl"
                      label="ভিডিওর পোস্টার ছবি (ঐচ্ছিক)"
                      hint="ভিডিও লোড হওয়ার আগে বা না চললে এই ছবি দেখা যাবে। খালি রাখলে ডিফল্ট হিরো ছবি ব্যবহৃত হবে।"
                      value={form.heroVideoPosterUrl}
                      previewSrc={previewPoster}
                      previewAlt={`${branding.brandNameBn} — ভিডিও পোস্টার প্রিভিউ`}
                      uploading={Boolean(uploadingFields.heroVideoPosterUrl)}
                      uploadError={uploadErrors.heroVideoPosterUrl}
                      error={errors.heroVideoPosterUrl}
                      urlOpen={Boolean(urlOpen.heroVideoPosterUrl)}
                      onToggleUrl={() => handleToggleUrl("heroVideoPosterUrl")}
                      onUrlChange={(value) =>
                        setFieldValue("heroVideoPosterUrl", value)
                      }
                      onUrlFocus={() => handleUrlFocus("heroVideoPosterUrl")}
                      onClear={() => handleClearField("heroVideoPosterUrl")}
                      onFileSelect={(file) =>
                        handleFileUpload("heroVideoPosterUrl", file)
                      }
                    />
                  </div>
                ) : (
                  <div className="mt-4">
                    <ImageSourceRow
                      id="branding-heroImageUrl-file"
                      urlInputId="branding-heroImageUrl"
                      label="হিরোর ছবি"
                      hint="হিরো সেকশনের মূল ছবি। খালি রাখলে ডিফল্ট ছবি ব্যবহৃত হবে।"
                      value={form.heroImageUrl}
                      previewSrc={previewHeroImage}
                      previewAlt={`${branding.brandNameBn} — হিরো ছবির প্রিভিউ`}
                      uploading={Boolean(uploadingFields.heroImageUrl)}
                      uploadError={uploadErrors.heroImageUrl}
                      error={errors.heroImageUrl}
                      urlOpen={Boolean(urlOpen.heroImageUrl)}
                      onToggleUrl={() => handleToggleUrl("heroImageUrl")}
                      onUrlChange={(value) =>
                        setFieldValue("heroImageUrl", value)
                      }
                      onUrlFocus={() => handleUrlFocus("heroImageUrl")}
                      onClear={() => handleClearField("heroImageUrl")}
                      onFileSelect={(file) =>
                        handleFileUpload("heroImageUrl", file)
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* ============ Live preview ============ */}
        <aside className="xl:sticky xl:top-6" aria-labelledby="hero-preview-heading">
          <div className="rounded-3xl border border-brand-border bg-brand-surface p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="hero-preview-heading"
                className="noto-serif-bengali-normal flex items-center gap-2 text-lg text-brand-forest"
              >
                <FiEye aria-hidden="true" className="text-brand-gold" />
                লাইভ প্রিভিউ
              </h2>
              <span className="hind-siliguri-medium rounded-full border border-brand-gold/30 bg-brand-secondary px-2.5 py-0.5 text-[11px] text-brand-forest">
                হিরো
              </span>
            </div>

            <div className="mt-3 overflow-hidden rounded-2xl border border-brand-border bg-brand-cream">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-brand-secondary">
                {form.heroMediaType === "video" ? (
                  previewVideoUrl ? (
                    <video
                      key={`${previewVideoUrl}-${form.heroVideoPosterUrl.trim()}`}
                      src={previewVideoUrl}
                      poster={previewPoster}
                      controls
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <img
                        src={previewPoster}
                        alt=""
                        className="h-full w-full object-cover opacity-70"
                      />
                      <span className="hind-siliguri-semibold absolute inset-0 flex items-center justify-center bg-brand-forest/55 px-4 text-center text-sm text-white">
                        ভিডিও URL যুক্ত করুন
                      </span>
                    </>
                  )
                ) : (
                  <img
                    src={previewHeroImage}
                    alt="হিরো সেকশনের প্রিভিউ"
                    className="h-full w-full object-cover"
                  />
                )}

                {(form.heroLiveBadge.trim() || form.heroLiveLabel.trim()) && (
                  <span className="hind-siliguri-semibold absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-brand-surface/95 px-2.5 py-1 text-[11px] text-brand-forest shadow-sm">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500"
                    />
                    {form.heroLiveBadge.trim() && (
                      <span className="text-red-600">
                        {form.heroLiveBadge.trim()}
                      </span>
                    )}
                    {form.heroLiveLabel.trim() && (
                      <span>{form.heroLiveLabel.trim()}</span>
                    )}
                  </span>
                )}
              </div>

              <div className="p-4">
                {form.heroEyebrow.trim() && (
                  <p className="hind-siliguri-semibold inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-secondary/70 px-2.5 py-1 text-[11px] text-brand-forest">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-brand-gold"
                    />
                    {form.heroEyebrow.trim()}
                  </p>
                )}

                {(form.heroTitlePrefix.trim() ||
                  form.heroTitleHighlight.trim()) && (
                  <h3 className="noto-serif-bengali-normal mt-2.5 text-xl leading-snug text-brand-forest">
                    {form.heroTitlePrefix.trim()}{" "}
                    {form.heroTitleHighlight.trim() && (
                      <span className="relative inline-block">
                        {form.heroTitleHighlight.trim()}
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-0.5 left-0 h-1.5 w-full rounded-full bg-brand-gold/50"
                        />
                      </span>
                    )}
                  </h3>
                )}

                {form.heroSubtitle.trim() && (
                  <p className="hind-siliguri-regular mt-2 text-sm leading-6 text-brand-neutral-600">
                    {form.heroSubtitle.trim()}
                  </p>
                )}

                {(form.heroPrimaryCtaLabel.trim() ||
                  form.heroSecondaryCtaLabel.trim()) && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {form.heroPrimaryCtaLabel.trim() && (
                      <span className="hind-siliguri-semibold rounded-xl bg-brand-forest px-3.5 py-2 text-xs text-white shadow-sm">
                        {form.heroPrimaryCtaLabel.trim()}
                      </span>
                    )}
                    {form.heroSecondaryCtaLabel.trim() && (
                      <span className="hind-siliguri-semibold rounded-xl border border-brand-border bg-brand-surface px-3.5 py-2 text-xs text-brand-forest">
                        {form.heroSecondaryCtaLabel.trim()}
                      </span>
                    )}
                  </div>
                )}

                {(form.heroBadgeTitle.trim() ||
                  form.heroBadgeSubtitle.trim()) && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-brand-gold/30 bg-brand-secondary/60 p-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-forest text-brand-gold-light"
                    >
                      <FiCheckCircle />
                    </span>
                    <span className="min-w-0">
                      {form.heroBadgeTitle.trim() && (
                        <span className="hind-siliguri-semibold block text-xs text-brand-forest">
                          {form.heroBadgeTitle.trim()}
                        </span>
                      )}
                      {form.heroBadgeSubtitle.trim() && (
                        <span className="hind-siliguri-regular mt-0.5 block text-[11px] leading-5 text-brand-neutral-600">
                          {form.heroBadgeSubtitle.trim()}
                        </span>
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <p className="hind-siliguri-regular mt-3 flex items-start gap-1.5 text-xs leading-5 text-brand-neutral-600">
              <FiAlertCircle
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-brand-gold"
              />
              এটি শুধু প্রিভিউ — পরিবর্তনগুলো সেভ করার পর সাইটে দেখা যাবে।
            </p>
          </div>
        </aside>
      </div>

      {/* ============ Sticky action bar ============ */}
      <div className="sticky bottom-3 z-20 mt-6 rounded-2xl border border-brand-border bg-brand-surface/95 p-3 shadow-[0_14px_34px_-16px_rgba(20,83,45,0.45)] backdrop-blur sm:p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p
            aria-live="polite"
            className="hind-siliguri-medium flex items-center gap-2 text-xs text-brand-neutral-600 sm:text-sm"
          >
            {isUploading ? (
              <>
                <Spinner className="h-3.5 w-3.5 text-brand-forest" />
                <span>ছবি আপলোড হচ্ছে…</span>
              </>
            ) : saving ? (
              <>
                <Spinner className="h-3.5 w-3.5 text-brand-forest" />
                <span>সেভ হচ্ছে…</span>
              </>
            ) : dirty ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-brand-gold"
                />
                <span className="text-brand-forest">
                  সেভ না করা পরিবর্তন আছে
                </span>
              </>
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-brand-leaf"
                />
                <span>সব পরিবর্তন সেভ করা আছে</span>
              </>
            )}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetDefaults}
              disabled={saving || refreshing || isUploading}
              title="সব ঘর ডিফল্ট মানে রিসেট করুন (সেভ করার আগে সাইটে পরিবর্তন হবে না)"
              className="hind-siliguri-medium order-4 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs text-brand-neutral-600 transition hover:bg-brand-cream hover:text-brand-forest disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:order-1 sm:text-sm"
            >
              <FiRotateCcw aria-hidden="true" />
              ডিফল্টে রিসেট
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={saving || refreshing || isUploading}
              className="hind-siliguri-medium order-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-brand-border bg-brand-surface px-3.5 py-2 text-xs text-brand-forest transition hover:bg-brand-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:order-2 sm:text-sm"
            >
              {refreshing ? (
                <Spinner className="h-3.5 w-3.5" />
              ) : (
                <FiRefreshCw aria-hidden="true" />
              )}
              {refreshing ? "রিফ্রেশ হচ্ছে…" : "রিফ্রেশ"}
            </button>
            <button
              type="submit"
              disabled={saving || isUploading}
              aria-busy={saving}
              className="hind-siliguri-semibold order-first inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-forest px-5 py-2.5 text-sm text-white shadow-sm transition hover:bg-brand-forest/90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:order-3 sm:w-auto"
            >
              {saving ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <FiSave aria-hidden="true" />
              )}
              {saving ? "সেভ হচ্ছে…" : "সেভ করুন"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};

export default BrandingSettings;
