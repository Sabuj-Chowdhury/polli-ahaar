// src/pages/cart/Checkout.jsx
import { Link, useNavigate } from "react-router";
import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
  FiShoppingBag,
  FiLock,
  FiPhone,
  FiMapPin,
  FiUser,
  FiMail,
} from "react-icons/fi";
import toast from "react-hot-toast";
import useCart from "../../hooks/useCart";
import useAdmin from "../../hooks/useAdmin";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import useAuth from "../../hooks/useAuth";
import { formatNumber, formatTaka } from "../../utils/format";

const MotionH1 = motion.h1;
const MotionForm = motion.form;
const MotionAside = motion.aside;
const MotionButton = motion.button;

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

const toAsciiDigits = (value) =>
  String(value ?? "").replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));

// Accepts 01XXXXXXXXX, 8801XXXXXXXXX or +8801XXXXXXXXX (also Bangla digits)
const normalizeBdPhone = (raw) => {
  const cleaned = toAsciiDigits(raw).replace(/[\s\-()]/g, "");
  if (!/^(?:\+?880|0)1[3-9]\d{8}$/.test(cleaned)) return null;
  if (cleaned.startsWith("+880")) return cleaned;
  if (cleaned.startsWith("880")) return `+${cleaned}`;
  return `+880${cleaned.slice(1)}`;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Checkout = () => {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const { isAdmin } = useAdmin();
  const axiosSecure = useAxiosSecure();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const hasItems = items.length > 0;
  const isLoggedIn = !!user?.email;

  // ---------- Prefill profile ----------
  const {
    data: profile,
    isLoading: profileQueryLoading,
    isError: profileQueryError,
    refetch: refetchProfile,
  } = useQuery({
    queryKey: ["profile", user?.email],
    enabled: isLoggedIn,
    queryFn: async () => {
      const { data } = await axiosSecure.get(`/user/${user.email}`);
      return data; // { name, phone, email, address, ... }
    },
  });

  // Guests do not have a profile query; avoid loading/error UI for them.
  const profileLoading = isLoggedIn && profileQueryLoading;
  const profileError = isLoggedIn && profileQueryError;

  // Use `||` (not `??`) so empty strings from the profile also fall back
  const initial = useMemo(
    () => ({
      name: isLoggedIn
        ? profile?.name || user?.displayName || user?.name || ""
        : "",
      phone: isLoggedIn
        ? profile?.phone || user?.phoneNumber || user?.phone || ""
        : "",
      email: isLoggedIn ? profile?.email || user?.email || "" : "",
      address: isLoggedIn ? profile?.address || "" : "",
      note: "",
    }),
    [profile, user, isLoggedIn]
  );

  // Detect missing essentials (phone or address) to nudge profile update
  const missingPhone =
    isLoggedIn && !profileLoading && !(initial.phone || "").trim();
  const missingAddress =
    isLoggedIn && !profileLoading && !(initial.address || "").trim();
  const needsProfileUpdate = missingPhone || missingAddress;

  if (!hasItems) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-secondary text-brand-forest">
            <FiShoppingBag aria-hidden="true" size={28} />
          </div>
          <h1 className="noto-serif-bengali-normal mb-2 text-xl text-brand-forest sm:text-2xl">
            কার্ট খালি
          </h1>
          <p className="hind-siliguri-regular mb-6 text-brand-neutral-600">
            অর্ডার করার আগে কিছু পণ্য কার্টে যোগ করুন।
          </p>
          <Link
            to="/all-products"
            className="hind-siliguri-semibold inline-flex items-center gap-2 rounded-xl bg-brand-forest px-4 py-2.5 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            কেনাকাটা শুরু করুন
          </Link>
        </div>
      </div>
    );
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (isAdmin || profileLoading) return;
    // Guard against double submit (state + ref for rapid repeated clicks)
    if (submittingRef.current) return;

    const fd = new FormData(e.currentTarget);
    const name = fd.get("name")?.toString().trim() || "";
    const phoneRaw = fd.get("phone")?.toString().trim() || "";
    const email = fd.get("email")?.toString().trim() || "";
    const address = fd.get("address")?.toString().trim() || "";
    const note = fd.get("note")?.toString().trim() || "";

    if (!name) {
      toast.error("অনুগ্রহ করে আপনার নাম লিখুন।");
      return;
    }
    if (!phoneRaw) {
      toast.error("অনুগ্রহ করে মোবাইল নম্বর দিন।");
      return;
    }
    const phone = normalizeBdPhone(phoneRaw);
    if (!phone) {
      toast.error("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: ০১৭XXXXXXXX)।");
      return;
    }
    if (isLoggedIn && !email) {
      toast.error("ইমেইল ঠিকানা পাওয়া যায়নি। প্রোফাইল আপডেট করুন।");
      return;
    }
    // Guests may leave email empty, but validate it whenever provided.
    if (email && !EMAIL_RE.test(email)) {
      toast.error("সঠিক ইমেইল ঠিকানা প্রয়োজন।");
      return;
    }
    if (!address) {
      toast.error("অনুগ্রহ করে সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন।");
      return;
    }
    if (address.length < 10) {
      toast.error("ঠিকানাটি আরও বিস্তারিত লিখুন (কমপক্ষে ১০ অক্ষর)।");
      return;
    }

    // --- Build line items (server recomputes prices/stock) ---
    const itemsForBackend = items.map((i) => ({
      productId: i.id,
      name: i.name,
      label: i.variantLabel || null,
      imageUrl: i.imageUrl || i.image || null,
      unit: i.unit || null,
      price: i.price,
      qty: i.qty,
    }));

    // --- Aggregate total quantity by product (across variants/lines) ---
    const totalsByProductMap = items.reduce((acc, i) => {
      const key = i.id;
      if (!acc[key]) {
        acc[key] = {
          productId: i.id,
          name: i.name,
          imageUrl: i.imageUrl || i.image || null,
          totalQty: 0,
        };
      }
      acc[key].totalQty += Number(i.qty) || 0;
      return acc;
    }, {});
    const productsSummary = Object.values(totalsByProductMap);

    const shippingPayload = { name, phone, address, note };
    if (email) shippingPayload.email = email;

    const orderPayload = {
      items: itemsForBackend,
      productsSummary,
      shipping: shippingPayload,
      payment: { method: "COD" },
    };

    submittingRef.current = true;
    setSubmitting(true);

    try {
      toast.loading("অর্ডার সাবমিট হচ্ছে…", { id: "place-order" });
      const { data } = await axiosSecure.post("/orders", orderPayload);
      toast.success("অর্ডার সফলভাবে গ্রহণ করা হয়েছে!", {
        id: "place-order",
      });

      const orderId = data?.orderId ? String(data.orderId) : "";

      // Lightweight snapshot so the success page works for guests (no auth).
      try {
        const lastOrderSummary = {
          orderId,
          items: items.map((i) => ({
            productId: i.id,
            name: i.name,
            label: i.variantLabel || null,
            imageUrl: i.imageUrl || i.image || null,
            price: Number(i.price) || 0,
            qty: Number(i.qty) || 0,
          })),
          subtotal: Number(subtotal) || 0,
          grandTotal: Number(subtotal) || 0,
          shipping: { name, phone, address, email },
          payment: { method: "COD" },
          createdAt: new Date().toISOString(),
        };
        sessionStorage.setItem(
          "aadi-swad:last-order",
          JSON.stringify(lastOrderSummary)
        );
      } catch {
        // sessionStorage may be unavailable; success navigation still works.
      }

      // Refresh order + product queries (any page/limit)
      queryClient.invalidateQueries({ queryKey: ["my-orders"], exact: false });
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["order"] });
      queryClient.invalidateQueries({ queryKey: ["public-products"] });
      queryClient.invalidateQueries({ queryKey: ["weekly-picks"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });

      clearCart({ silent: true });

      navigate(`/order-success?id=${encodeURIComponent(orderId)}`, {
        replace: true,
      });
    } catch (err) {
      submittingRef.current = false;
      setSubmitting(false);
      console.error("Place order failed:", err);
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.message ||
        (isLoggedIn && (status === 401 || status === 403)
          ? "লগইন করুন তারপর চেষ্টা করুন।"
          : "অর্ডার সম্পন্ন করা যায়নি, পরে আবার চেষ্টা করুন।");
      toast.error(msg, { id: "place-order" });
    }
  };

  const submitDisabled = isAdmin || profileLoading || submitting;

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
        <MotionH1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="noto-serif-bengali-normal mb-5 text-2xl text-brand-forest sm:text-3xl"
        >
          চেকআউট
        </MotionH1>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT */}
          <MotionForm
            onSubmit={handlePlaceOrder}
            noValidate
            aria-busy={submitting || undefined}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm sm:p-6 lg:col-span-8"
          >
            <h2 className="hind-siliguri-semibold text-lg text-brand-ink">
              ডেলিভারি তথ্য
            </h2>

            {!isLoggedIn && (
              <p className="hind-siliguri-regular mt-2 rounded-xl border border-brand-border bg-brand-secondary/60 px-3 py-2 text-xs leading-6 text-brand-ink">
                লগইন ছাড়াও ক্যাশ অন ডেলিভারিতে অর্ডার করতে পারবেন।
              </p>
            )}

            {/* Profile update hint */}
            {isLoggedIn && !profileLoading && needsProfileUpdate && (
              <div className="mt-3 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <div className="mt-0.5 shrink-0" aria-hidden="true">
                  {missingPhone ? <FiPhone /> : <FiMapPin />}
                </div>
                <div>
                  <p className="hind-siliguri-regular leading-6">
                    আপনার {missingPhone && "মোবাইল নম্বর"}
                    {missingPhone && missingAddress && " ও "}
                    {missingAddress && "ঠিকানা"} প্রোফাইলে যোগ করা নেই। মসৃণ
                    অভিজ্ঞতার জন্য প্রোফাইল আপডেট করুন।
                  </p>
                  <Link
                    to="/dashboard/profile"
                    className="hind-siliguri-semibold mt-2 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-white transition-colors hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                  >
                    প্রোফাইল আপডেট করুন
                  </Link>
                </div>
              </div>
            )}

            {profileLoading && (
              <div
                role="status"
                aria-busy="true"
                aria-label="প্রোফাইলের তথ্য লোড হচ্ছে"
                className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <div className="h-11 animate-pulse rounded-xl bg-brand-secondary/70 motion-reduce:animate-none" />
                <div className="h-11 animate-pulse rounded-xl bg-brand-secondary/70 motion-reduce:animate-none" />
                <div className="h-11 animate-pulse rounded-xl bg-brand-secondary/70 motion-reduce:animate-none sm:col-span-2" />
                <div className="h-11 animate-pulse rounded-xl bg-brand-secondary/70 motion-reduce:animate-none sm:col-span-2" />
                <span className="sr-only">প্রোফাইলের তথ্য লোড হচ্ছে…</span>
              </div>
            )}

            {profileError && !profileLoading && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                প্রোফাইল ডেটা লোড করা যায়নি। তথ্যগুলো নিজে পূরণ করুন।{" "}
                <button
                  type="button"
                  className="hind-siliguri-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                  onClick={() => refetchProfile()}
                >
                  আবার চেষ্টা করুন
                </button>
              </div>
            )}

            {!profileLoading && (
              <>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    icon={<FiUser />}
                    label="নাম"
                    placeholder="আপনার নাম"
                    name="name"
                    defaultValue={initial.name}
                    autoComplete="name"
                    required
                  />
                  <Field
                    icon={<FiPhone />}
                    label="মোবাইল নম্বর"
                    placeholder="যেমন: ০১৭XXXXXXXX"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    defaultValue={initial.phone}
                    autoComplete="tel"
                    required
                  />
                </div>

                {/* EMAIL: read-only for logged-in users; optional/editable for guests */}
                <Field
                  icon={<FiMail />}
                  label={isLoggedIn ? "ইমেইল" : "ইমেইল (ঐচ্ছিক)"}
                  placeholder={isLoggedIn ? "ইমেইল" : "ইমেইল (ঐচ্ছিক)"}
                  name="email"
                  type="email"
                  className="mt-4"
                  defaultValue={initial.email}
                  autoComplete="email"
                  required={isLoggedIn}
                  readOnly={isLoggedIn}
                />

                <Field
                  icon={<FiMapPin />}
                  label="সম্পূর্ণ ঠিকানা"
                  placeholder="বাসা/গ্রাম, রোড, থানা, জেলা"
                  name="address"
                  className="mt-4"
                  defaultValue={initial.address}
                  autoComplete="shipping street-address"
                  required
                />

                <Textarea
                  label="অতিরিক্ত নির্দেশনা (ঐচ্ছিক)"
                  placeholder="যেমন: ডেলিভারির সময় বা বিশেষ নির্দেশনা"
                  name="note"
                  className="mt-4"
                  defaultValue={initial.note}
                />
              </>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <Chip>ক্যাশ অন ডেলিভারি</Chip>
              <Chip>চট্টগ্রামে দ্রুত ডেলিভারি</Chip>
              <Chip>৭ দিনের রিটার্ন</Chip>
            </div>

            <MotionButton
              type="submit"
              whileHover={!submitDisabled ? { y: -1 } : undefined}
              whileTap={!submitDisabled ? { scale: 0.98 } : undefined}
              disabled={submitDisabled}
              aria-disabled={submitDisabled}
              className={`hind-siliguri-semibold group relative mt-5 inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl px-6 py-3 shadow-sm transition-[background-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 ${
                submitDisabled
                  ? "cursor-not-allowed border border-brand-border bg-brand-secondary/80 text-brand-neutral-600"
                  : "bg-gradient-to-r from-brand-forest to-brand-leaf text-white hover:shadow-md"
              }`}
            >
              {!submitDisabled && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
                >
                  <span className="absolute -left-1/3 top-0 h-full w-1/3 bg-white/20 blur-sm transition-transform duration-700 ease-out group-hover:translate-x-[450%] motion-reduce:hidden" />
                </span>
              )}
              {submitting ? (
                <span
                  aria-hidden="true"
                  className="relative z-10 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                />
              ) : (
                <FiLock aria-hidden="true" className="relative z-10" />
              )}
              <span className="relative z-10">
                {isAdmin
                  ? "অ্যাডমিন অর্ডার করতে পারবেন না"
                  : profileLoading
                  ? "লোড হচ্ছে…"
                  : submitting
                  ? "অর্ডার সাবমিট হচ্ছে…"
                  : "অর্ডার সম্পন্ন করুন"}
              </span>
            </MotionButton>

            <span className="sr-only" aria-live="polite">
              {submitting ? "অর্ডার সাবমিট হচ্ছে, অপেক্ষা করুন…" : ""}
            </span>

            {isAdmin && (
              <p className="hind-siliguri-regular mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-sm text-amber-800">
                আপনি অ্যাডমিন হিসেবে লগইন করেছেন—অর্ডার সাবমিট নিষ্ক্রিয়।
              </p>
            )}
          </MotionForm>

          {/* RIGHT */}
          <MotionAside
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            aria-label="অর্ডার সারাংশ"
            className="lg:col-span-4"
          >
            <div className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm lg:sticky lg:top-20">
              <h2 className="hind-siliguri-semibold mb-4 text-lg text-brand-ink">
                অর্ডার সারাংশ
              </h2>

              <ul className="space-y-2.5 text-sm">
                {items.map((i) => (
                  <li
                    key={`${i.id}-${i.variantLabel ?? ""}`}
                    className="flex justify-between gap-3"
                  >
                    <span className="hind-siliguri-regular text-brand-ink/90">
                      <span className="line-clamp-2">
                        {i.name}{" "}
                        {i.variantLabel || i.unit
                          ? `(${i.variantLabel || i.unit})`
                          : ""}{" "}
                        × {formatNumber(i.qty)}
                      </span>
                    </span>
                    <span className="hind-siliguri-semibold shrink-0 text-brand-ink">
                      {formatTaka(i.qty * i.price)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex justify-between border-t border-brand-border pt-3 text-base">
                <span className="hind-siliguri-semibold text-brand-ink">
                  মোট
                </span>
                <span className="hind-siliguri-semibold text-brand-forest">
                  {formatTaka(subtotal)}
                </span>
              </div>

              <p className="hind-siliguri-regular mt-3 text-xs leading-6 text-brand-neutral-600">
                অর্ডার পাওয়ার পর আমাদের টিম যাচাই করে দ্রুত যোগাযোগ করবে।
              </p>

              <div className="hind-siliguri-regular mt-3 rounded-xl border border-brand-border bg-brand-secondary/60 p-3 text-xs leading-6 text-brand-ink">
                নিরাপদ চেকআউট – আপনার তথ্য গোপন রাখা হয়।
              </div>

              <p className="hind-siliguri-regular mt-3 text-xs leading-6 text-brand-neutral-600">
                পণ্য হাতে পেয়ে টাকা পরিশোধ করুন (ক্যাশ অন ডেলিভারি)।
              </p>
            </div>
          </MotionAside>
        </div>
      </div>
    </MotionConfig>
  );
};

const Field = ({ icon, label, className = "", ...props }) => (
  <label className={`block ${className}`}>
    {label && (
      <span className="hind-siliguri-medium mb-1 block text-xs text-brand-neutral-600">
        {label}
      </span>
    )}
    <span className="relative block">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-forest/70"
      >
        {icon}
      </span>
      <input
        {...props}
        aria-label={
          label ? undefined : props["aria-label"] || props.placeholder
        }
        className="hind-siliguri-regular w-full rounded-xl border border-brand-border bg-brand-surface py-2.5 pl-10 pr-3 text-sm text-brand-ink outline-none transition-colors placeholder:text-brand-neutral-600/60 focus:border-brand-forest focus:ring-2 focus:ring-brand-gold/30 read-only:bg-brand-secondary/40 read-only:text-brand-neutral-600"
      />
    </span>
  </label>
);

const Textarea = ({ label, className = "", ...props }) => (
  <label className={`block ${className}`}>
    {label && (
      <span className="hind-siliguri-medium mb-1 block text-xs text-brand-neutral-600">
        {label}
      </span>
    )}
    <textarea
      {...props}
      rows={3}
      aria-label={
        label ? undefined : props["aria-label"] || props.placeholder
      }
      className="hind-siliguri-regular w-full rounded-xl border border-brand-border bg-brand-surface px-3 py-2.5 text-sm text-brand-ink outline-none transition-colors placeholder:text-brand-neutral-600/60 focus:border-brand-forest focus:ring-2 focus:ring-brand-gold/30"
    />
  </label>
);

const Chip = ({ children }) => (
  <span className="hind-siliguri-regular rounded-full border border-brand-border bg-brand-cream px-3 py-1 text-xs text-brand-ink/85">
    {children}
  </span>
);

export default Checkout;
