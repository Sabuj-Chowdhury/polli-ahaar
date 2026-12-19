import { Fragment, useEffect, useRef, useState } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { TbFidgetSpinner } from "react-icons/tb";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAuth from "../../hooks/useAuth";
import { imageUpload } from "../../utils/imageBBApi";
import toast from "react-hot-toast";

/**
 * Props:
 * - open, onClose
 * - profile: {_id, name, image, phone, address, email ...}
 * - refetch?: optional parent refetch
 */

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/;

const withCacheBust = (url, bust) =>
  /^https?:\/\//i.test(url)
    ? `${url}${url.includes("?") ? "&" : "?"}t=${bust}`
    : url;

const UpdateProfileModal = ({ open, onClose, profile, refetch }) => {
  const { updateUserProfile, user } = useAuth();
  const queryClient = useQueryClient();

  const userId = profile?._id || user?._id;
  const userEmail = user?.email || profile?.email;

  // ---- Local form state ----
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [baseline, setBaseline] = useState({
    name: "",
    phone: "",
    address: "",
    image: "",
  });

  // `imageUrl` is the hosted URL we'll save to DB
  const [imageUrl, setImageUrl] = useState("");
  // `imagePreview` is what <img> uses (can be blob: or http(s))
  const [imagePreview, setImagePreview] = useState("");
  const [cacheBust, setCacheBust] = useState(() => Date.now());
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // keep track of last blob to revoke and latest upload
  const lastBlobRef = useRef(null);
  const uploadSeqRef = useRef(0);
  const fileInputRef = useRef(null);

  const revokeBlob = () => {
    if (lastBlobRef.current) {
      URL.revokeObjectURL(lastBlobRef.current);
      lastBlobRef.current = null;
    }
  };

  // Sync when opened / profile changes; refresh preview cache-bust on open
  useEffect(() => {
    if (!open) {
      uploadSeqRef.current += 1;
      revokeBlob();
      setUploadingImg(false);
      return;
    }

    const next = {
      name: profile?.name || "",
      phone: profile?.phone || "",
      address: profile?.address || "",
      image: profile?.image || "",
    };

    revokeBlob();
    uploadSeqRef.current += 1;
    setForm({ name: next.name, phone: next.phone, address: next.address });
    setBaseline(next);
    setImageUrl(next.image);
    setImagePreview(next.image);
    setCacheBust(Date.now());
    setUploadingImg(false);
    setSubmitError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [
    open,
    profile?._id,
    profile?.name,
    profile?.phone,
    profile?.address,
    profile?.image,
  ]);

  // Revoke any leftover blob on unmount
  useEffect(() => {
    return () => {
      revokeBlob();
    };
  }, []);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("শুধু JPG, PNG বা WebP ফরম্যাটের ছবি ব্যবহার করুন।");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("ছবির সাইজ ২MB এর কম হতে হবে।");
      return;
    }

    const seq = uploadSeqRef.current + 1;
    uploadSeqRef.current = seq;
    const previousPreview = imagePreview;

    // Create preview blob and revoke the old one
    const blobUrl = URL.createObjectURL(file);
    revokeBlob();
    lastBlobRef.current = blobUrl;
    setImagePreview(blobUrl);

    try {
      setUploadingImg(true);
      const hosted = await imageUpload(file); // must return http(s) URL
      if (seq !== uploadSeqRef.current) return;
      setImageUrl(hosted);
      // show the hosted image with a fresh cache-bust query
      setImagePreview(hosted);
      setCacheBust(Date.now());
      // we can now revoke the temp blob
      revokeBlob();
    } catch (err) {
      console.error(err);
      if (seq !== uploadSeqRef.current) return;
      toast.error("ছবি আপলোড করা যায়নি। আবার চেষ্টা করুন।");
      revokeBlob();
      setImagePreview(previousPreview);
    } finally {
      if (seq === uploadSeqRef.current) {
        setUploadingImg(false);
      }
    }
  };

  // ---- Mutation: update profile ----
  const mutation = useMutation({
    mutationFn: (payload) => updateUserProfile(payload),
    onSuccess: (updated) => {
      const updatedUser = updated || {};
      const updatedId = updatedUser._id || userId;

      // Update caches so UI reflects instantly
      queryClient.setQueryData(["profile", userEmail], (old) => ({
        ...(old || {}),
        ...updatedUser,
      }));
      queryClient.setQueryData(["user", updatedId], (old) => ({
        ...(old || {}),
        ...updatedUser,
      }));

      // Invalidate any other consumers of the profile
      queryClient.invalidateQueries({
        queryKey: ["profile", userEmail],
        exact: false,
      });
      queryClient.invalidateQueries({
        queryKey: ["user", userId],
        exact: false,
      });
      queryClient.invalidateQueries({
        queryKey: ["user", updatedId],
        exact: false,
      });
      queryClient.invalidateQueries({ queryKey: ["me"], exact: false });

      refetch?.(); // in case parent holds other derived data

      toast.success("প্রোফাইল আপডেট হয়েছে!");
      onClose();
    },
    onError: (err) => {
      console.error(err);
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "প্রোফাইল আপডেট ব্যর্থ হয়েছে।";
      setSubmitError(message);
      toast.error(message);
    },
  });

  const busy = mutation.isPending || uploadingImg;

  const isDirty =
    form.name !== baseline.name ||
    form.phone !== baseline.phone ||
    form.address !== baseline.address ||
    imageUrl !== baseline.image;

  const handleUpdate = (e) => {
    e.preventDefault();
    if (uploadingImg) {
      toast("ছবি আপলোড হচ্ছে… একটু অপেক্ষা করুন।");
      return;
    }
    if (mutation.isPending) return;

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      toast.error("নাম অবশ্যই দিতে হবে।");
      return;
    }

    const phoneForCheck = form.phone.replace(/[\s-]/g, "");
    if (phoneForCheck && !BD_PHONE_REGEX.test(phoneForCheck)) {
      toast.error("সঠিক বাংলাদেশি ফোন নম্বর দিন (যেমন: 017XXXXXXXX)।");
      return;
    }

    setSubmitError("");
    mutation.mutate({
      name: trimmedName,
      image: imageUrl,
      phone: form.phone.trim(),
      address: form.address.trim(),
    });
  };

  return (
    <Transition show={open} as={Fragment}>
      <Dialog
        as="div"
        className="relative z-[100]"
        onClose={() => {
          if (!busy) onClose();
        }}
      >
        {/* Backdrop */}
        <Transition.Child
          as={Fragment}
          enter="transition-opacity duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="transition-opacity duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px]" />
        </Transition.Child>

        {/* Panel wrapper */}
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            {/* Panel */}
            <Transition.Child
              as={Fragment}
              enter="transition-all duration-200"
              enterFrom="opacity-0 translate-y-2 sm:scale-95"
              enterTo="opacity-100 translate-y-0 sm:scale-100"
              leave="transition-all duration-150"
              leaveFrom="opacity-100 translate-y-0 sm:scale-100"
              leaveTo="opacity-0 translate-y-2 sm:scale-95"
            >
              <Dialog.Panel className="w-full max-w-lg rounded-2xl border border-green-200 bg-white shadow-xl">
                {/* Header */}
                <div className="px-5 pt-5">
                  <Dialog.Title className="noto-serif-bengali-normal text-xl text-green-800">
                    প্রোফাইল আপডেট করুন
                  </Dialog.Title>
                </div>

                {/* Body */}
                <form onSubmit={handleUpdate} className="px-5 pb-5 pt-4">
                  <div className="space-y-5">
                    {/* Avatar + uploader */}
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-24 w-24 overflow-hidden rounded-full border bg-gray-100 shadow">
                        {imagePreview ? (
                          <img
                            src={withCacheBust(imagePreview, cacheBust)}
                            alt="প্রোফাইল ছবির প্রিভিউ"
                            className="h-full w-full object-cover"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              // fallback (keeps circle)
                              e.currentTarget.src =
                                "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><rect width='100%' height='100%' fill='%23eee'/></svg>";
                            }}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-sm text-gray-400">
                            ছবি নেই
                          </div>
                        )}
                      </div>

                      <label
                        htmlFor="update-profile-photo"
                        className={`hind-siliguri-medium rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition hover:border-green-400 hover:bg-green-50 ${
                          busy
                            ? "cursor-not-allowed opacity-60"
                            : "cursor-pointer"
                        }`}
                      >
                        {uploadingImg ? "আপলোড হচ্ছে…" : "ছবি বাছাই করুন"}
                      </label>
                      <input
                        ref={fileInputRef}
                        id="update-profile-photo"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageChange}
                        disabled={busy}
                        className="sr-only"
                      />
                      <p className="hind-siliguri-regular text-xs text-gray-500">
                        JPG/PNG/WebP • সর্বোচ্চ ২MB
                      </p>
                    </div>

                    {/* Name */}
                    <div>
                      <label
                        htmlFor="update-profile-name"
                        className="hind-siliguri-medium text-sm text-gray-800"
                      >
                        নাম
                      </label>
                      <input
                        id="update-profile-name"
                        name="name"
                        value={form.name}
                        onChange={onChange}
                        disabled={busy}
                        required
                        autoComplete="name"
                        className="hind-siliguri-regular mt-1 w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 outline-none focus:border-green-600 disabled:bg-gray-50"
                        placeholder="আপনার নাম"
                      />
                    </div>

                    {/* Phone + Address */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="update-profile-phone"
                          className="hind-siliguri-medium text-sm text-gray-800"
                        >
                          ফোন
                        </label>
                        <input
                          id="update-profile-phone"
                          name="phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          value={form.phone}
                          onChange={onChange}
                          disabled={busy}
                          className="hind-siliguri-regular mt-1 w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 outline-none focus:border-green-600 disabled:bg-gray-50"
                          placeholder="017XXXXXXXX"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="update-profile-address"
                          className="hind-siliguri-medium text-sm text-gray-800"
                        >
                          ঠিকানা
                        </label>
                        <input
                          id="update-profile-address"
                          name="address"
                          autoComplete="street-address"
                          value={form.address}
                          onChange={onChange}
                          disabled={busy}
                          className="hind-siliguri-regular mt-1 w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 outline-none focus:border-green-600 disabled:bg-gray-50"
                          placeholder="আপনার ঠিকানা"
                        />
                      </div>
                    </div>

                    {submitError && (
                      <p
                        role="alert"
                        className="hind-siliguri-regular rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                      >
                        {submitError}
                      </p>
                    )}
                  </div>

                  {/* Footer actions */}
                  <div className="mt-6 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="hind-siliguri-medium rounded-xl border border-gray-300 px-4 py-2 hover:bg-gray-50 disabled:opacity-60"
                      disabled={busy}
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      disabled={busy || !isDirty}
                      className="hind-siliguri-medium inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busy ? (
                        <>
                          <TbFidgetSpinner className="animate-spin" />
                          সেভ হচ্ছে...
                        </>
                      ) : (
                        "সেভ করুন"
                      )}
                    </button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default UpdateProfileModal;
