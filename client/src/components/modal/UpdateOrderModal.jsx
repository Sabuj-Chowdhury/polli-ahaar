import { Fragment, useEffect, useState } from "react";
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { FiX } from "react-icons/fi";

const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/;

const inputBase =
  "w-full rounded-xl border bg-white px-3 py-2 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:ring-2 focus:ring-[#D99A1A]/25 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-70";
const labelClass = "mb-1 block text-sm font-medium text-[#14532D]/80";

const UpdateOrderModal = ({
  order,
  onClose,
  onSubmit,
  submitting = false,
  open,
}) => {
  const isOpen = open ?? !!order;
  const shipping = order?.shipping || {};
  const shortId = String(order?._id || order?.id || "").slice(-8);

  const [values, setValues] = useState({
    name: shipping.name || "",
    phone: shipping.phone || "",
    address: shipping.address || "",
    note: shipping.note || "",
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setValues({
      name: shipping.name || "",
      phone: shipping.phone || "",
      address: shipping.address || "",
      note: shipping.note || "",
    });
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, order]);

  const validate = (vals) => {
    const errs = {};
    if (!vals.name.trim()) {
      errs.name = "নাম দিন।";
    }
    const phone = vals.phone.replace(/[\s-]/g, "");
    if (!phone) {
      errs.phone = "মোবাইল নম্বর দিন।";
    } else if (!BD_PHONE_REGEX.test(phone)) {
      errs.phone = "সঠিক মোবাইল নম্বর দিন (যেমন: 01712345678)।";
    }
    if (!vals.address.trim()) {
      errs.address = "ঠিকানা দিন।";
    } else if (vals.address.trim().length < 5) {
      errs.address = "সম্পূর্ণ ঠিকানা লিখুন।";
    }
    return errs;
  };

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleBlur = (field) => () => {
    const errs = validate(values);
    setErrors((prev) => ({ ...prev, [field]: errs[field] }));
  };

  const requestClose = () => {
    if (submitting) return;
    onClose?.();
  };

  const submit = (e) => {
    e.preventDefault();
    if (submitting) return;
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    // Preserve existing shipping fields (including shipping.email)
    const nextShipping = {
      ...shipping,
      name: values.name.trim(),
      phone: values.phone.trim(),
      address: values.address.trim(),
      note: values.note.trim(),
    };
    onSubmit?.(nextShipping);
  };

  return (
    <Transition show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-[80]" onClose={requestClose}>
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <DialogBackdrop className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
        </TransitionChild>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <TransitionChild
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom="opacity-0 translate-y-3 sm:scale-95"
              enterTo="opacity-100 translate-y-0 sm:scale-100"
              leave="ease-in duration-150"
              leaveFrom="opacity-100 translate-y-0 sm:scale-100"
              leaveTo="opacity-0 translate-y-3 sm:scale-95"
            >
              <DialogPanel className="w-full max-w-lg rounded-2xl border border-[#14532D]/10 bg-white p-5 shadow-2xl sm:p-6">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <DialogTitle className="hind-siliguri-semibold text-lg text-[#14532D]">
                      অর্ডার আপডেট
                    </DialogTitle>
                    {shortId && (
                      <p className="mt-0.5 text-xs text-[#14532D]/50">
                        অর্ডার #{shortId}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={requestClose}
                    disabled={submitting}
                    aria-label="মোডাল বন্ধ করুন"
                    className="rounded-lg p-1.5 text-[#14532D]/55 transition hover:bg-[#14532D]/5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FiX aria-hidden="true" />
                  </button>
                </div>

                <form onSubmit={submit} className="space-y-3.5" noValidate>
                  <div>
                    <label htmlFor="update-order-name" className={labelClass}>
                      নাম <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="update-order-name"
                      name="name"
                      type="text"
                      value={values.name}
                      onChange={handleChange("name")}
                      onBlur={handleBlur("name")}
                      disabled={submitting}
                      autoComplete="name"
                      aria-invalid={!!errors.name}
                      aria-describedby={
                        errors.name ? "update-order-name-error" : undefined
                      }
                      className={`${inputBase} ${
                        errors.name
                          ? "border-red-300 focus:border-red-400"
                          : "border-[#14532D]/15 focus:border-[#14532D]"
                      }`}
                      placeholder="গ্রাহকের নাম"
                    />
                    {errors.name && (
                      <p
                        id="update-order-name-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="update-order-phone" className={labelClass}>
                      মোবাইল নম্বর <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="update-order-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      value={values.phone}
                      onChange={handleChange("phone")}
                      onBlur={handleBlur("phone")}
                      disabled={submitting}
                      autoComplete="tel"
                      aria-invalid={!!errors.phone}
                      aria-describedby={
                        errors.phone ? "update-order-phone-error" : undefined
                      }
                      className={`${inputBase} ${
                        errors.phone
                          ? "border-red-300 focus:border-red-400"
                          : "border-[#14532D]/15 focus:border-[#14532D]"
                      }`}
                      placeholder="যেমন: 01712345678"
                    />
                    {errors.phone && (
                      <p
                        id="update-order-phone-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="update-order-address"
                      className={labelClass}
                    >
                      ঠিকানা <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="update-order-address"
                      name="address"
                      rows={2}
                      value={values.address}
                      onChange={handleChange("address")}
                      onBlur={handleBlur("address")}
                      disabled={submitting}
                      autoComplete="street-address"
                      aria-invalid={!!errors.address}
                      aria-describedby={
                        errors.address
                          ? "update-order-address-error"
                          : undefined
                      }
                      className={`${inputBase} ${
                        errors.address
                          ? "border-red-300 focus:border-red-400"
                          : "border-[#14532D]/15 focus:border-[#14532D]"
                      }`}
                      placeholder="সম্পূর্ণ ডেলিভারি ঠিকানা"
                    />
                    {errors.address && (
                      <p
                        id="update-order-address-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.address}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="update-order-note" className={labelClass}>
                      অতিরিক্ত নির্দেশনা (ঐচ্ছিক)
                    </label>
                    <textarea
                      id="update-order-note"
                      name="note"
                      rows={2}
                      value={values.note}
                      onChange={handleChange("note")}
                      disabled={submitting}
                      className={`${inputBase} border-[#14532D]/15 focus:border-[#14532D]`}
                      placeholder="যেমন: বিকেলে ডেলিভারি দিন"
                    />
                  </div>

                  <div className="flex flex-col-reverse justify-end gap-2 pt-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={requestClose}
                      disabled={submitting}
                      className="rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
                    >
                      {submitting && (
                        <span
                          aria-hidden="true"
                          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                        />
                      )}
                      {submitting ? "সেভ হচ্ছে…" : "সেভ করুন"}
                    </button>
                  </div>
                </form>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default UpdateOrderModal;
