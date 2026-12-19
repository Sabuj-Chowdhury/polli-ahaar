import { Fragment, useEffect, useState } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { FiEye, FiEyeOff, FiLock } from "react-icons/fi";
import { TbFidgetSpinner } from "react-icons/tb";
import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";

const EMPTY_FORM = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const ChangePasswordModal = ({ open, onClose }) => {
  const { changePassword } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [show, setShow] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(EMPTY_FORM);
    setShow({
      currentPassword: false,
      newPassword: false,
      confirmPassword: false,
    });
    setSubmitting(false);
    setError("");
  }, [open]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const toggleShow = (field) =>
    setShow((prev) => ({ ...prev, [field]: !prev[field] }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!form.currentPassword) {
      setError("বর্তমান পাসওয়ার্ড দিন।");
      return;
    }
    if (form.newPassword.length < 6 || form.newPassword.length > 72) {
      setError("নতুন পাসওয়ার্ড ৬–৭২ অক্ষরের হতে হবে।");
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError("নতুন পাসওয়ার্ড ও নিশ্চিতকরণ মেলেনি।");
      return;
    }
    if (form.newPassword === form.currentPassword) {
      setError("নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ড থেকে আলাদা হতে হবে।");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const res = await changePassword(
        form.currentPassword,
        form.newPassword
      );
      toast.success(res?.message || "পাসওয়ার্ড পরিবর্তন হয়েছে।");
      onClose();
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "পাসওয়ার্ড পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const renderField = ({ name, id, label, autoComplete, placeholder }) => (
    <div>
      <label
        htmlFor={id}
        className="hind-siliguri-medium text-sm text-gray-800"
      >
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          name={name}
          type={show[name] ? "text" : "password"}
          value={form[name]}
          onChange={onChange}
          disabled={submitting}
          required
          autoComplete={autoComplete}
          className="hind-siliguri-regular w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 pr-12 outline-none transition focus:border-green-600 disabled:bg-gray-50"
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={() => toggleShow(name)}
          disabled={submitting}
          aria-label={show[name] ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
          aria-pressed={show[name]}
          className="absolute inset-y-0 right-2 my-1 grid w-9 place-items-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50"
        >
          {show[name] ? (
            <FiEyeOff size={17} aria-hidden="true" />
          ) : (
            <FiEye size={17} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <Transition show={open} as={Fragment}>
      <Dialog
        as="div"
        className="relative z-[100]"
        onClose={() => {
          if (!submitting) onClose();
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

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="transition-all duration-200"
              enterFrom="opacity-0 translate-y-2 sm:scale-95"
              enterTo="opacity-100 translate-y-0 sm:scale-100"
              leave="transition-all duration-150"
              leaveFrom="opacity-100 translate-y-0 sm:scale-100"
              leaveTo="opacity-0 translate-y-2 sm:scale-95"
            >
              <Dialog.Panel className="w-full max-w-md rounded-2xl border border-green-200 bg-white shadow-xl">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-green-100 px-5 py-4">
                  <div>
                    <Dialog.Title className="noto-serif-bengali-normal flex items-center gap-2 text-xl text-[#14532D]">
                      <FiLock size={18} aria-hidden="true" />
                      পাসওয়ার্ড পরিবর্তন করুন
                    </Dialog.Title>
                    <p className="hind-siliguri-regular mt-1 text-sm text-gray-500">
                      অস্থায়ী পাসওয়ার্ড ব্যবহার করলে এখনই বদলে নিন।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    aria-label="বন্ধ করুন"
                    className="rounded-lg p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50"
                  >
                    <span aria-hidden="true" className="text-lg leading-none">
                      ✕
                    </span>
                  </button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit} className="space-y-5 px-5 py-5">
                  {renderField({
                    name: "currentPassword",
                    id: "change-password-current",
                    label: "বর্তমান পাসওয়ার্ড",
                    autoComplete: "current-password",
                    placeholder: "বর্তমান পাসওয়ার্ড দিন",
                  })}
                  {renderField({
                    name: "newPassword",
                    id: "change-password-new",
                    label: "নতুন পাসওয়ার্ড",
                    autoComplete: "new-password",
                    placeholder: "কমপক্ষে ৬ অক্ষরের নতুন পাসওয়ার্ড",
                  })}
                  {renderField({
                    name: "confirmPassword",
                    id: "change-password-confirm",
                    label: "নতুন পাসওয়ার্ড নিশ্চিত করুন",
                    autoComplete: "new-password",
                    placeholder: "নতুন পাসওয়ার্ড আবার লিখুন",
                  })}

                  {error && (
                    <p
                      role="alert"
                      className="hind-siliguri-regular rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                    >
                      {error}
                    </p>
                  )}

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={submitting}
                      className="hind-siliguri-medium rounded-xl border border-gray-300 px-4 py-2 hover:bg-gray-50 disabled:opacity-60"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="hind-siliguri-medium inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-white transition hover:bg-[#14532D]/90 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <TbFidgetSpinner className="animate-spin" />
                          আপডেট হচ্ছে...
                        </>
                      ) : (
                        "পাসওয়ার্ড আপডেট করুন"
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

export default ChangePasswordModal;
