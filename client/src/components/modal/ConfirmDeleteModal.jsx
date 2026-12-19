// src/components/orders/ConfirmDeleteModal.jsx
import { Fragment } from "react";
import {
  Dialog,
  DialogBackdrop,
  DialogDescription,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { FiTrash2 } from "react-icons/fi";

const ConfirmDeleteModal = ({
  open = false,
  onClose,
  onConfirm,
  orderId,
  submitting = false,
}) => {
  const shortId = String(orderId || "").slice(-8);
  const requestClose = () => {
    if (submitting) return;
    onClose?.();
  };

  return (
    <Transition show={open} as={Fragment}>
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
              enterFrom="opacity-0 translate-y-2 sm:scale-95"
              enterTo="opacity-100 translate-y-0 sm:scale-100"
              leave="ease-in duration-150"
              leaveFrom="opacity-100 translate-y-0 sm:scale-100"
              leaveTo="opacity-0 translate-y-2 sm:scale-95"
            >
              <DialogPanel className="w-full max-w-md overflow-hidden rounded-2xl border border-red-200 bg-white p-5 text-left align-middle shadow-2xl">
                <div className="flex items-start gap-3">
                  <div
                    className="mt-0.5 rounded-full bg-red-50 p-2 text-red-600"
                    aria-hidden="true"
                  >
                    <FiTrash2 size={20} />
                  </div>
                  <div className="min-w-0">
                    <DialogTitle className="hind-siliguri-semibold text-lg text-[#14532D]">
                      অর্ডার ডিলিট নিশ্চিতকরণ
                    </DialogTitle>
                    <DialogDescription className="mt-1 text-sm text-[#14532D]/65">
                      আপনি কি নিশ্চিতভাবে{" "}
                      <span className="font-medium text-[#14532D]">
                        অর্ডার #{shortId}
                      </span>{" "}
                      ডিলিট করতে চান? এটি স্থায়ীভাবে মুছে যাবে এবং ফিরিয়ে আনা
                      যাবে না।
                    </DialogDescription>
                  </div>
                </div>

                <div className="mt-5 flex flex-col-reverse justify-end gap-2 sm:flex-row">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={requestClose}
                    className="rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    ফিরে যান
                  </button>
                  <button
                    type="button"
                    onClick={onConfirm}
                    disabled={submitting}
                    aria-busy={submitting}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
                  >
                    {submitting && (
                      <span
                        aria-hidden="true"
                        className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                      />
                    )}
                    {submitting ? "ডিলিট হচ্ছে…" : "ডিলিট করুন"}
                  </button>
                </div>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default ConfirmDeleteModal;
