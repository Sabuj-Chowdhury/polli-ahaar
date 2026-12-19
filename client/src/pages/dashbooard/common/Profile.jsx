import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FiEdit2,
  FiMail,
  FiPhone,
  FiMapPin,
  FiRefreshCw,
  FiAlertTriangle,
  FiUser,
  FiLock,
} from "react-icons/fi";
import useAuth from "../../../hooks/useAuth";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import LoadingSpinner from "../../../components/spinner/LoadingSpinner";
import SectionTitle from "../../../components/sectionTitle/SectionTitle";
import UpdateProfileModal from "../../../components/modal/UpdateProfileModal";
import ChangePasswordModal from "../../../components/modal/ChangePasswordModal";

const ROLE_LABELS = {
  admin: "অ্যাডমিন",
  user: "ইউজার",
};

const getInitials = (name, email) => {
  const source = String(name || "").trim() || String(email || "").trim();
  if (!source) return "?";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

const Avatar = ({ src, name, email }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className="grid h-36 w-36 place-items-center rounded-full border-4 border-[#D99A1A] bg-[#14532D] text-4xl font-semibold text-white shadow-md"
      >
        {getInitials(name, email)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name || "প্রোফাইল ছবি"}
      onError={() => setFailed(true)}
      referrerPolicy="no-referrer"
      className="h-36 w-36 rounded-full border-4 border-[#D99A1A] object-cover shadow-md sm:h-40 sm:w-40"
    />
  );
};

const Profile = () => {
  const { user } = useAuth();
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  const email = user?.email || "";
  const queryKey = ["profile", email];

  // Fetch profile data
  const {
    data: profile,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      const { data } = await axiosSecure.get(`/user/${email}`);
      return data;
    },
    enabled: !!email,
    retry: 1,
  });

  const handleModalOpen = () => {
    if (!profile?._id) return;
    setIsModalOpen(true);
  };

  const handleModalClose = () => setIsModalOpen(false);

  const handleProfileRefresh = () => {
    if (email) {
      queryClient.invalidateQueries({ queryKey: ["profile", email] });
    }
    refetch();
  };

  // Fallback identity from auth user while profile is missing/incomplete
  const name =
    profile?.name || user?.name || user?.displayName || "";
  const image =
    profile?.image || user?.image || user?.photoURL || "";
  const displayEmail = profile?.email || email;
  const phone = profile?.phone || user?.phone || "";
  const address = profile?.address || user?.address || "";
  const roleRaw = String(profile?.role || user?.role || "user").toLowerCase();
  const roleLabel = ROLE_LABELS[roleRaw] || "ইউজার";
  const profileId = profile?._id;
  const canEdit = !!profileId;

  const errorMessage =
    error?.response?.data?.message || error?.message || "ত্রুটি";

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-4xl">
        <div className="rounded-2xl border border-[#14532D]/10 bg-white">
          <LoadingSpinner smallHeight />
        </div>
      </div>
    );
  }

  if (!email) {
    return (
      <div className="mx-auto w-full max-w-4xl">
        <SectionTitle heading="প্রোফাইল" />
        <div className="rounded-2xl border border-[#14532D]/10 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-[#FAF6EC] text-[#14532D]/45">
            <FiUser size={24} aria-hidden="true" />
          </div>
          <p className="text-[#14532D]/65">
            প্রোফাইল দেখতে অনুগ্রহ করে লগইন করুন।
          </p>
          <Link
            to="/login"
            className="mt-4 inline-block rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90"
          >
            লগইন করুন
          </Link>
        </div>
      </div>
    );
  }

  const hasProfileData =
    profile && typeof profile === "object" && Object.keys(profile).length > 0;

  // Hard error without any profile data
  if (isError && !hasProfileData) {
    return (
      <div className="mx-auto w-full max-w-4xl">
        <SectionTitle heading="প্রোফাইল" />
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>প্রোফাইল লোড করা যায়নি — {errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90"
          >
            <FiRefreshCw size={15} aria-hidden="true" />
            আবার চেষ্টা করুন
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <SectionTitle heading="প্রোফাইল" />

      {/* Soft error banner (stale data still visible) */}
      {isError && hasProfileData && (
        <div
          role="alert"
          className="mb-4 flex flex-col items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>প্রোফাইল রিফ্রেশ ব্যর্থ হয়েছে — সর্বশেষ তথ্য দেখানো হচ্ছে।</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-lg border border-amber-300 px-3 py-1.5 font-medium hover:bg-amber-100"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {/* Missing/empty profile notice (auth fallback still shown) */}
      {!isError && !hasProfileData && (
        <div
          role="status"
          className="mb-4 flex flex-col items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>
            প্রোফাইলের সম্পূর্ণ তথ্য পাওয়া যায়নি। নিচে আপনার লগইন তথ্য দেখানো হচ্ছে।
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-lg border border-amber-300 px-3 py-1.5 font-medium hover:bg-amber-100 disabled:opacity-60"
          >
            {isFetching ? "লোড হচ্ছে…" : "আবার চেষ্টা করুন"}
          </button>
        </div>
      )}

      {/* Main content */}
      <div className="rounded-2xl border border-[#14532D]/10 bg-white p-6 shadow-sm sm:p-8 md:p-10">
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:gap-8">
          {/* Profile Picture */}
          <div className="shrink-0">
            <Avatar src={image} name={name} email={displayEmail} />
          </div>

          {/* User Info */}
          <div className="min-w-0 flex-1 text-center md:text-left">
            <div className="mb-4 flex flex-col items-center gap-2 md:flex-row md:items-center">
              <h2 className="noto-serif-bengali-normal break-words text-2xl text-[#14532D] sm:text-3xl">
                {name || "নাম দেওয়া হয়নি"}
              </h2>
              <span
                className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  roleRaw === "admin"
                    ? "border-[#D99A1A]/40 bg-[#D99A1A]/15 text-[#8a5f0a]"
                    : "border-[#14532D]/15 bg-[#FAF6EC] text-[#14532D]/70"
                }`}
              >
                {roleLabel}
              </span>
            </div>

            <div className="space-y-2.5 text-sm sm:text-base">
              <div className="flex flex-col items-center gap-1 text-[#14532D]/80 sm:flex-row sm:items-start sm:gap-2 md:text-left">
                <FiMail
                  className="mt-0.5 shrink-0 text-[#D99A1A]"
                  aria-hidden="true"
                />
                <span className="break-all">
                  <span className="font-medium text-[#14532D]">ই-মেইল: </span>
                  {displayEmail || "—"}
                </span>
              </div>

              <div className="flex flex-col items-center gap-1 text-[#14532D]/80 sm:flex-row sm:items-start sm:gap-2">
                <FiPhone
                  className="mt-0.5 shrink-0 text-[#D99A1A]"
                  aria-hidden="true"
                />
                <span className="break-words">
                  <span className="font-medium text-[#14532D]">ফোন: </span>
                  {phone || "দেওয়া হয়নি"}
                </span>
              </div>

              <div className="flex flex-col items-center gap-1 text-[#14532D]/80 sm:flex-row sm:items-start sm:gap-2">
                <FiMapPin
                  className="mt-0.5 shrink-0 text-[#D99A1A]"
                  aria-hidden="true"
                />
                <span className="break-words">
                  <span className="font-medium text-[#14532D]">ঠিকানা: </span>
                  {address || "দেওয়া হয়নি"}
                </span>
              </div>
            </div>

            {/* Update Buttons */}
            <div className="mt-5 flex flex-col items-center gap-2 sm:flex-row sm:justify-center md:justify-start">
              <button
                type="button"
                onClick={handleModalOpen}
                disabled={!canEdit || isFetching}
                title={
                  canEdit
                    ? "প্রোফাইল আপডেট করুন"
                    : "প্রোফাইল তথ্য লোড না হওয়া পর্যন্ত আপডেট করা যাবে না"
                }
                className="hind-siliguri-medium inline-flex items-center justify-center gap-2 rounded-xl bg-[#14532D] px-6 py-2.5 text-white shadow-sm transition hover:bg-[#14532D]/90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
              >
                <FiEdit2 size={16} aria-hidden="true" />
                প্রোফাইল আপডেট করুন
              </button>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(true)}
                title="পাসওয়ার্ড পরিবর্তন করুন"
                className="hind-siliguri-medium inline-flex items-center justify-center gap-2 rounded-xl border border-[#14532D]/15 bg-white px-6 py-2.5 text-[#14532D] shadow-sm transition hover:bg-[#FAF6EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
              >
                <FiLock size={15} aria-hidden="true" />
                পাসওয়ার্ড পরিবর্তন করুন
              </button>
            </div>
            {!canEdit && (
              <p className="mt-2 text-xs text-[#14532D]/50">
                প্রোফাইল তথ্য পাওয়া গেলে আপডেট করা যাবে।
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Update modal (Headless UI implementation) */}
      <UpdateProfileModal
        open={isModalOpen && canEdit}
        onClose={handleModalClose}
        profile={profile}
        refetch={handleProfileRefresh}
      />

      <ChangePasswordModal
        open={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </div>
  );
};

export default Profile;
