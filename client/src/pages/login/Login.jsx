import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";
import useBranding from "../../hooks/useBranding";

const Login = () => {
  const { signIn } = useAuth();
  const { branding, assets } = useBranding();
  const navigate = useNavigate();
  const location = useLocation();

  const fromLocation = location.state?.from;
  const fromPath = fromLocation?.pathname;
  const from =
    fromPath && fromPath !== "/login" && fromPath !== "/signup"
      ? `${fromPath}${fromLocation?.search || ""}${fromLocation?.hash || ""}`
      : "/";

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = form.email.trim();
    if (!email || !form.password) {
      toast.error("ই-মেইল ও পাসওয়ার্ড দিন।");
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, form.password);
      toast.success("সফলভাবে লগইন হয়েছে!");
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          "লগইন ব্যর্থ হয়েছে। ই-মেইল বা পাসওয়ার্ড সঠিক নয়।"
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
                গ্রামের খাঁটি স্বাদ, এখন আপনার ঘরেই
              </p>
              <p className="hind-siliguri-regular mt-2 text-sm text-green-50/90">
                মধু, ঘি, দেশি চাল ও মসলা—বিশ্বস্ত উৎস থেকে সংগ্রহ করা।
              </p>
            </div>
          </div>
        </div>

        {/* Right: login card */}
        <div className="mx-auto w-full max-w-md rounded-3xl border border-green-100 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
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
              অ্যাকাউন্টে লগইন করুন
            </h1>
            <p className="hind-siliguri-regular mt-2 text-sm text-gray-600">
              খাঁটি পণ্যের দ্রুত অর্ডারের জন্য লগইন করুন
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="hind-siliguri-medium text-sm text-gray-800"
              >
                ই-মেইল ঠিকানা
              </label>
              <input
                id="login-email"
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

            <div>
              <label
                htmlFor="login-password"
                className="hind-siliguri-medium text-sm text-gray-800"
              >
                পাসওয়ার্ড
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPass ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  autoComplete="current-password"
                  className="hind-siliguri-regular w-full rounded-xl border border-green-200 bg-white px-4 py-2.5 pr-20 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  placeholder="পাসওয়ার্ড দিন"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={
                    showPass ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"
                  }
                  aria-pressed={showPass}
                  className="hind-siliguri-medium absolute inset-y-0 right-2 my-1 rounded-lg px-3 text-sm text-green-800 transition hover:bg-green-50"
                >
                  {showPass ? "লুকান" : "দেখুন"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="hind-siliguri-medium w-full rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 px-4 py-3 text-white shadow-sm transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "লগইন হচ্ছে..." : "লগইন করুন"}
            </button>
          </form>

          <p className="hind-siliguri-regular mt-6 text-center text-sm text-gray-600">
            নতুন ব্যবহারকারী?{" "}
            <Link
              to="/signup"
              state={location.state}
              className="hind-siliguri-medium text-green-700 hover:underline"
            >
              রেজিস্ট্রেশন করুন
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
};

export default Login;
