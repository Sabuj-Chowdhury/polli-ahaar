import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";
import useBranding from "../../hooks/useBranding";
import { imageUpload } from "../../utils/imageBBApi";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const SignUp = () => {
  const { createUser } = useAuth();
  const { branding, assets } = useBranding();
  const navigate = useNavigate();
  const location = useLocation();

  const fromLocation = location.state?.from;
  const fromPath = fromLocation?.pathname;
  const from =
    fromPath && fromPath !== "/login" && fromPath !== "/signup"
      ? `${fromPath}${fromLocation?.search || ""}${fromLocation?.hash || ""}`
      : "/";

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [selectedImage, setSelectedImage] = useState("");
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const blobUrlRef = useRef(null);
  const fileInputRef = useRef(null);

  const revokePreview = () => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokePreview();
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const applyFile = (f) => {
    if (!f) return;
    if (!ALLOWED_IMAGE_TYPES.includes(f.type)) {
      toast.error("শুধু JPG, PNG বা WebP ফরম্যাটের ছবি ব্যবহার করুন।");
      return;
    }
    if (f.size > MAX_IMAGE_SIZE) {
      toast.error("ছবির সাইজ ২MB এর কম হতে হবে।");
      return;
    }
    revokePreview();
    const previewUrl = URL.createObjectURL(f);
    blobUrlRef.current = previewUrl;
    setFile(f);
    setSelectedImage(previewUrl);
    setFileName(f.name);
  };

  const handleImageChange = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    applyFile(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer?.files?.[0];
    applyFile(f);
  };

  const handleRemoveImage = () => {
    revokePreview();
    setFile(null);
    setSelectedImage("");
    setFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = form.name.trim();
    const email = form.email.trim();

    if (!name || !email || !form.password) {
      toast.error("সব ঘর পূরণ করুন।");
      return;
    }
    if (form.password.length < 6) {
      toast.error("পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।");
      return;
    }
    if (form.password !== form.confirm) {
      toast.error("পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মেলেনি।");
      return;
    }

    setSubmitting(true);
    try {
      let photoURL = "";
      if (file) {
        try {
          photoURL = await imageUpload(file);
        } catch {
          toast.error("ছবি আপলোড করা যায়নি। আবার চেষ্টা করুন।");
          return;
        }
      }

      await createUser(name, email, form.password, photoURL);
      toast.success("রেজিস্ট্রেশন সফল! আপনাকে স্বাগতম।");
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          "রেজিস্ট্রেশন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative min-h-screen overflow-hidden bg-[#FAF6EC]">
      {/* Soft decorative shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-green-200/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-amber-200/40 blur-3xl"
      />

      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-8 px-4 py-8 lg:grid-cols-2 lg:gap-12">
        {/* Left: brand illustration */}
        <div className="hidden flex-col gap-6 lg:flex">
          <Link
            to="/"
            className="inline-flex w-fit items-center rounded-2xl bg-white/80 px-3 py-2 shadow-sm ring-1 ring-green-100 transition hover:bg-white"
            aria-label={`${branding.brandNameBn} হোমপেজ`}
          >
            <img
              src={assets.horizontal}
              alt={branding.brandNameBn}
              className="h-10 w-auto"
            />
          </Link>

          <div className="relative overflow-hidden rounded-3xl shadow-xl ring-1 ring-green-100">
            <img
              src={assets.heroImage}
              alt={`${branding.brandNameBn} — ভোরের উঠানে গ্রামীণ খাদ্যপণ্য`}
              className="h-[420px] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-green-950/90 via-green-950/40 to-transparent p-6 pt-20">
              <p className="noto-serif-bengali-normal text-2xl leading-snug text-white">
                খাঁটি পণ্যের জন্য আপনার বিশ্বস্ত ঠিকানা
              </p>
              <p className="hind-siliguri-regular mt-2 text-sm text-green-50/90">
                একবার অ্যাকাউন্ট খুলুন, সহজেই অর্ডার করুন আপনার পছন্দের পণ্য।
              </p>
            </div>
          </div>
        </div>

        {/* Right: signup card */}
        <div className="mx-auto w-full max-w-lg rounded-3xl border border-green-100 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center lg:hidden"
              aria-label={`${branding.brandNameBn} হোমপেজ`}
            >
              <img
                src={assets.stacked}
                alt={branding.brandNameBn}
                className="h-16 w-auto"
              />
            </Link>
            <Link
              to="/"
              className="hind-siliguri-regular ml-auto inline-flex items-center gap-1 text-sm text-green-800 transition hover:text-green-600"
            >
              <span aria-hidden="true">←</span> হোমে ফিরুন
            </Link>
          </div>

          <div className="mt-4 lg:mt-2">
            <h1 className="noto-serif-bengali-normal text-2xl text-green-900 sm:text-3xl">
              নতুন অ্যাকাউন্ট খুলুন
            </h1>
            <p className="hind-siliguri-regular mt-2 text-sm text-gray-600">
              খাঁটি পণ্য অর্ডার করতে এখনই নিবন্ধন করুন
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {/* Name */}
            <div>
              <label
                htmlFor="signup-name"
                className="hind-siliguri-medium text-sm text-gray-800"
              >
                পূর্ণ নাম
              </label>
              <input
                id="signup-name"
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                autoComplete="name"
                className="hind-siliguri-regular mt-1.5 w-full rounded-xl border border-green-200 bg-white px-4 py-2.5 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
                placeholder="আপনার নাম লিখুন"
              />
            </div>

            {/* Profile Image (optional custom uploader) */}
            <div>
              <span
                id="signup-photo-label"
                className="hind-siliguri-medium text-sm text-gray-800"
              >
                প্রোফাইল ছবি{" "}
                <span className="hind-siliguri-regular text-xs text-gray-500">
                  (ঐচ্ছিক)
                </span>
              </span>

              <input
                ref={fileInputRef}
                id="signup-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                aria-labelledby="signup-photo-label"
                className="peer sr-only"
              />

              <label
                htmlFor="signup-photo"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="group mt-1.5 flex cursor-pointer items-center gap-3 rounded-xl border border-green-200 bg-white/80 px-3 py-2.5 transition hover:border-green-500 peer-focus-visible:ring-2 peer-focus-visible:ring-green-500 peer-focus-visible:ring-offset-2"
              >
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-green-50">
                  {selectedImage ? (
                    <img
                      src={selectedImage}
                      alt="প্রোফাইল ছবির প্রিভিউ"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      className="h-6 w-6 text-green-700/60"
                      aria-hidden="true"
                    >
                      <path
                        fill="currentColor"
                        d="M9 3l-1.5 2H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V7a2 2 0 00-2-2h-2.5L15 3H9zm3 14a4 4 0 110-8 4 4 0 010 8z"
                      />
                    </svg>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="hind-siliguri-medium truncate text-sm text-gray-800">
                    {fileName || "ছবি নির্বাচন করুন বা টেনে এনে ছেড়ে দিন"}
                  </p>
                  <p className="hind-siliguri-regular text-xs text-gray-500">
                    JPG/PNG/WebP • সর্বোচ্চ ২MB
                  </p>
                </div>

                <span className="hind-siliguri-medium shrink-0 rounded-lg border border-green-200 px-3 py-1 text-sm text-green-800 transition group-hover:bg-green-600 group-hover:text-white">
                  বাছাই করুন
                </span>
              </label>

              {selectedImage && (
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="hind-siliguri-regular truncate text-xs text-gray-500">
                    নির্বাচিত: {fileName}
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="hind-siliguri-medium shrink-0 text-xs text-red-600 hover:underline"
                  >
                    ছবি মুছুন
                  </button>
                </div>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="signup-email"
                className="hind-siliguri-medium text-sm text-gray-800"
              >
                ই-মেইল ঠিকানা
              </label>
              <input
                id="signup-email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                className="hind-siliguri-regular mt-1.5 w-full rounded-xl border border-green-200 bg-white px-4 py-2.5 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
                placeholder="আপনার ই-মেইল লিখুন"
              />
            </div>

            {/* Password + Confirm */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="signup-password"
                  className="hind-siliguri-medium text-sm text-gray-800"
                >
                  পাসওয়ার্ড
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="signup-password"
                    type={showPass ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                    className="hind-siliguri-regular w-full rounded-xl border border-green-200 bg-white px-4 py-2.5 pr-16 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    placeholder="পাসওয়ার্ড দিন"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={
                      showPass ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"
                    }
                    aria-pressed={showPass}
                    className="hind-siliguri-medium absolute inset-y-0 right-1.5 my-1 rounded-lg px-2.5 text-xs text-green-800 transition hover:bg-green-50"
                  >
                    {showPass ? "লুকান" : "দেখুন"}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-confirm"
                  className="hind-siliguri-medium text-sm text-gray-800"
                >
                  কনফার্ম পাসওয়ার্ড
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="signup-confirm"
                    type={showConfirm ? "text" : "password"}
                    name="confirm"
                    value={form.confirm}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                    className="hind-siliguri-regular w-full rounded-xl border border-green-200 bg-white px-4 py-2.5 pr-16 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    placeholder="আবার পাসওয়ার্ড দিন"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((s) => !s)}
                    aria-label={
                      showConfirm
                        ? "কনফার্ম পাসওয়ার্ড লুকান"
                        : "কনফার্ম পাসওয়ার্ড দেখান"
                    }
                    aria-pressed={showConfirm}
                    className="hind-siliguri-medium absolute inset-y-0 right-1.5 my-1 rounded-lg px-2.5 text-xs text-green-800 transition hover:bg-green-50"
                  >
                    {showConfirm ? "লুকান" : "দেখুন"}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="hind-siliguri-medium w-full rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 px-4 py-3 text-white shadow-sm transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "রেজিস্ট্রেশন হচ্ছে..." : "রেজিস্ট্রেশন করুন"}
            </button>
          </form>

          <p className="hind-siliguri-regular mt-6 text-center text-sm text-gray-600">
            ইতিমধ্যে অ্যাকাউন্ট আছে?{" "}
            <Link
              to="/login"
              state={location.state}
              className="hind-siliguri-medium text-green-700 hover:underline"
            >
              লগইন করুন
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
};

export default SignUp;
