// src/components/modal/ReviewModal.jsx
import { Fragment, useEffect, useState } from "react";
import {
  Dialog,
  DialogBackdrop,
  DialogDescription,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { FiStar, FiX } from "react-icons/fi";
import useAuth from "../../hooks/useAuth";

const MAX_COMMENT = 1000;
const STARS = [1, 2, 3, 4, 5];

const ReviewModal = ({
  open,
  order,
  onClose,
  onSubmit,
  submitting = false,
  defaultName,
}) => {
  const { user } = useAuth();
  const isOpen = open ?? !!order;

  const orderId = order?._id || order?.id || order?.orderId || "";
  const shortId = String(orderId).slice(-8);
  const authName = user?.name || user?.displayName || "";

  const [name, setName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [stars, setStars] = useState(5);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setName(defaultName || authName || "");
    setAnonymous(false);
    setStars(5);
    setText("");
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, orderId]);

  const requestClose = () => {
    if (submitting) return;
    onClose?.();
  };

  const submit = (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!anonymous && !name.trim()) {
      setError("নাম দিন অথবা গোপন নাম (Anonymous) নির্বাচন করুন।");
      return;
    }
    setError("");

    const finalName = anonymous
      ? "Anonymous"
      : name.trim() || authName || "Anonymous";
    const rating = Math.max(1, Math.min(5, Math.round(Number(stars) || 5)));

    onSubmit?.({
      orderId,
      name: finalName,
      stars: rating,
      rating,
      text: text.trim().slice(0, MAX_COMMENT),
      anonymous: !!anonymous,
      userEmail: user?.email || null,
    });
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
              <DialogPanel className="w-full max-w-md overflow-hidden rounded-2xl border border-[#D99A1A]/30 bg-white p-5 text-left align-middle shadow-2xl sm:p-6">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <DialogTitle className="hind-siliguri-semibold text-lg text-[#14532D]">
                      রিভিউ দিন{shortId ? ` — অর্ডার #${shortId}` : ""}
                    </DialogTitle>
                    <DialogDescription className="mt-0.5 text-xs text-[#14532D]/55">
                      আপনার মতামত অন্য গ্রাহকদের সাহায্য করবে।
                    </DialogDescription>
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

                <form onSubmit={submit} className="space-y-4" noValidate>
                  {/* Name */}
                  <div>
                    <label
                      htmlFor="review-name"
                      className="mb-1 block text-sm font-medium text-[#14532D]/80"
                    >
                      নাম
                    </label>
                    <input
                      id="review-name"
                      type="text"
                      name="name"
                      value={anonymous ? "" : name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (error) setError("");
                      }}
                      disabled={anonymous || submitting}
                      placeholder={anonymous ? "Anonymous" : "আপনার নাম"}
                      autoComplete="name"
                      className="w-full rounded-xl border border-[#14532D]/15 bg-white px-3 py-2 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-[#14532D]/50"
                    />
                  </div>

                  {/* Anonymous option */}
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-[#14532D]/80">
                    <input
                      type="checkbox"
                      checked={anonymous}
                      onChange={(e) => {
                        setAnonymous(e.target.checked);
                        if (error) setError("");
                      }}
                      disabled={submitting}
                      className="h-4 w-4 rounded border-[#14532D]/25 accent-[#14532D]"
                    />
                    গোপন নাম (Anonymous) ব্যবহার করুন
                  </label>

                  {/* Rating */}
                  <fieldset disabled={submitting}>
                    <legend className="mb-1.5 block text-sm font-medium text-[#14532D]/80">
                      রেটিং{" "}
                      <span className="font-normal text-[#14532D]/50">
                        ({stars.toLocaleString("bn-BD")} / ৫)
                      </span>
                    </legend>
                    <div
                      className="flex items-center gap-1.5"
                      role="radiogroup"
                      aria-label="রেটিং নির্বাচন করুন"
                    >
                      {STARS.map((n) => (
                        <label
                          key={n}
                          className="cursor-pointer rounded-lg p-0.5 focus-within:ring-2 focus-within:ring-[#D99A1A]"
                          title={`${n.toLocaleString("bn-BD")} স্টার`}
                        >
                          <input
                            type="radio"
                            name="review-rating"
                            value={n}
                            checked={stars === n}
                            onChange={() => setStars(n)}
                            disabled={submitting}
                            className="peer sr-only"
                            aria-label={`${n.toLocaleString(
                              "bn-BD"
                            )} স্টার`}
                          />
                          <FiStar
                            size={28}
                            aria-hidden="true"
                            className={`transition ${
                              n <= stars
                                ? "fill-[#D99A1A] text-[#D99A1A]"
                                : "fill-transparent text-[#14532D]/25"
                            } peer-focus-visible:ring-2 peer-focus-visible:ring-[#D99A1A]`}
                          />
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {/* Comment */}
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="review-comment"
                        className="text-sm font-medium text-[#14532D]/80"
                      >
                        মতামত (ঐচ্ছিক)
                      </label>
                      <span className="text-xs text-[#14532D]/45">
                        {text.length.toLocaleString("bn-BD")} /{" "}
                        {MAX_COMMENT.toLocaleString("bn-BD")}
                      </span>
                    </div>
                    <textarea
                      id="review-comment"
                      name="comment"
                      rows={3}
                      maxLength={MAX_COMMENT}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      disabled={submitting}
                      placeholder="আপনার অভিজ্ঞতা লিখুন…"
                      className="w-full rounded-xl border border-[#14532D]/15 bg-white px-3 py-2 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25 disabled:cursor-not-allowed disabled:bg-gray-100"
                    />
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                    >
                      {error}
                    </p>
                  )}

                  {/* Buttons */}
                  <div className="flex flex-col-reverse justify-end gap-2 pt-1 sm:flex-row">
                    <button
                      type="button"
                      onClick={requestClose}
                      disabled={submitting}
                      className="rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      বন্ধ করুন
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
                      {submitting ? "সাবমিট হচ্ছে…" : "রিভিউ জমা দিন"}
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

export default ReviewModal;
