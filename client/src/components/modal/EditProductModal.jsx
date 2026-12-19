import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import toast from "react-hot-toast";
import { FiX, FiPlus, FiTrash2, FiImage } from "react-icons/fi";
import {
  CATEGORY_OPTIONS,
  TYPE_BY_CATEGORY,
  ORIGIN_OPTIONS,
  UNIT_OPTIONS,
} from "../../utils/productOptions";
import { imageUpload } from "../../utils/imageBBApi";
import useAxiosSecure from "../../hooks/useAxiosSecure";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const inputClass =
  "mt-1 w-full rounded-xl border border-[#14532D]/15 bg-white px-3 py-2 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25 disabled:cursor-not-allowed disabled:bg-gray-100";
const labelClass = "block text-sm font-medium text-[#14532D]/75";
const errorClass = "mt-1 text-xs text-red-600";

const FieldError = ({ children }) =>
  children ? (
    <p role="alert" className={errorClass}>
      {children}
    </p>
  ) : null;

const EditProductModal = ({ product, isOpen, onClose }) => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();

  const [imagePreview, setImagePreview] = useState(null);
  const [fileName, setFileName] = useState("");
  const [imageError, setImageError] = useState("");
  const [formError, setFormError] = useState("");
  const fileInputRef = useRef(null);
  const lastBlobRef = useRef(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: "",
      category: "",
      type: "",
      brand: "",
      originDistrict: "",
      description: "",
      variants: [],
      status: "active",
      featured: false,
      imageFile: null,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "variants",
  });

  const selectedCategory = watch("category");
  const typeOptions = useMemo(
    () => (selectedCategory ? TYPE_BY_CATEGORY[selectedCategory] || [] : []),
    [selectedCategory]
  );
  const selectedImageFile = watch("imageFile");

  // Prefill when modal opens / product changes
  useEffect(() => {
    if (!product || !isOpen) return;

    reset({
      name: product.name || "",
      category: product.category || "",
      type: product.type || "",
      brand: product.brand || "",
      originDistrict: product.originDistrict || "",
      description: product.description || "",
      variants: (product.variants || []).map((v) => ({
        label: v.label ?? "",
        unit: v.unit ?? "কেজি",
        qty: Number.isFinite(Number(v.qty)) ? Number(v.qty) : 1,
        price: Number.isFinite(Number(v.price)) ? Number(v.price) : "",
        stock: Number.isFinite(Number(v.stock)) ? Number(v.stock) : 0,
      })),
      status: product.status || "active",
      featured: !!product.featured,
      imageFile: null,
    });

    if (lastBlobRef.current) {
      URL.revokeObjectURL(lastBlobRef.current);
      lastBlobRef.current = null;
    }
    setImagePreview(product.image || null);
    setFileName("");
    setImageError("");
    setFormError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [product, isOpen, reset]);

  // Clear stale type when category changes
  useEffect(() => {
    if (!isOpen) return;
    const currentType = watch("type");
    if (currentType && !typeOptions.includes(currentType)) {
      setValue("type", "");
    }
  }, [typeOptions, isOpen, setValue, watch]);

  // Revoke blob URL on unmount
  useEffect(() => {
    return () => {
      if (lastBlobRef.current) {
        URL.revokeObjectURL(lastBlobRef.current);
        lastBlobRef.current = null;
      }
    };
  }, []);

  // -------- image handling ----------
  const onImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) {
      setImageError(
        !ALLOWED_IMAGE_TYPES.includes(file.type)
          ? "শুধু JPG, PNG বা WebP ফরম্যাটের ছবি বাছাই করুন।"
          : "ছবির সাইজ ৫ MB-এর কম হতে হবে।"
      );
      // Drop any newly selected blob and restore the product's existing image
      if (lastBlobRef.current) {
        URL.revokeObjectURL(lastBlobRef.current);
        lastBlobRef.current = null;
      }
      setValue("imageFile", null);
      setFileName("");
      setImagePreview(product?.image || null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setImageError("");
    setValue("imageFile", file);
    setFileName(file.name);

    if (lastBlobRef.current) URL.revokeObjectURL(lastBlobRef.current);
    const blobUrl = URL.createObjectURL(file);
    lastBlobRef.current = blobUrl;
    setImagePreview(blobUrl);
  };

  // Removes the newly selected file and restores the existing product image
  const clearSelectedImage = () => {
    if (lastBlobRef.current) {
      URL.revokeObjectURL(lastBlobRef.current);
      lastBlobRef.current = null;
    }
    setValue("imageFile", null);
    setFileName("");
    setImageError("");
    setImagePreview(product?.image || null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ---------- MUTATION ----------
  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      const { data } = await axiosSecure.put(`/product/${id}`, payload);
      const doc = data?.value || data?.product || data;
      if (doc && typeof doc === "object") {
        return { ...payload, ...doc, _id: doc._id || id };
      }
      return { ...payload, _id: id };
    },
    onMutate: async ({ id, payload }) => {
      const queries = queryClient.getQueriesData({
        queryKey: ["products-admin"],
      });
      await Promise.all(
        queries.map(([key]) => queryClient.cancelQueries({ queryKey: key }))
      );
      const snapshots = queries.map(([key, old]) => ({ key, old }));

      queries.forEach(([key, old]) => {
        if (!old?.items) return;
        const items = old.items.map((p) => {
          if (p._id !== id) return p;
          let minPrice = p.minPrice;
          if (Array.isArray(payload.variants)) {
            const prices = payload.variants
              .map((v) => Number(v.price))
              .filter((v) => Number.isFinite(v) && v > 0);
            minPrice = prices.length ? Math.min(...prices) : null;
          }
          return { ...p, ...payload, minPrice };
        });
        queryClient.setQueryData(key, { ...old, items });
      });

      return { snapshots };
    },
    onError: (err, _vars, ctx) => {
      ctx?.snapshots?.forEach(({ key, old }) => {
        queryClient.setQueryData(key, old);
      });
      toast.error(
        err?.response?.data?.message ||
          "পণ্য আপডেট ব্যর্থ হয়েছে। আবার চেষ্টা করুন।"
      );
    },
    onSuccess: (updated) => {
      const queries = queryClient.getQueriesData({
        queryKey: ["products-admin"],
      });
      queries.forEach(([key, old]) => {
        if (!old?.items) return;
        const items = old.items.map((p) =>
          p._id === updated._id ? { ...p, ...updated } : p
        );
        queryClient.setQueryData(key, { ...old, items });
      });
      toast.success("পণ্য সফলভাবে আপডেট হয়েছে!");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["products-admin"] });
      queryClient.invalidateQueries({ queryKey: ["public-products"] });
      queryClient.invalidateQueries({ queryKey: ["weekly-picks"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  const submitting = isSubmitting || updateMutation.isPending;

  const requestClose = () => {
    if (submitting) return;
    onClose?.();
  };

  const onSubmit = async (data) => {
    setFormError("");

    // Upload new image if selected
    let imageUrl = product?.image || "";
    if (data.imageFile) {
      const url = await imageUpload(data.imageFile);
      if (!url) {
        setImageError("ছবি আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।");
        toast.error("ছবি আপলোড ব্যর্থ হয়েছে।");
        return;
      }
      imageUrl = url;
    }
    if (!imageUrl) {
      setImageError("একটি পণ্যের ছবি যুক্ত করুন।");
      return;
    }

    const variants = (data.variants || [])
      .map((v) => ({
        label: String(v.label || "").trim(),
        unit: v.unit,
        qty: Number(v.qty) || 0,
        price: Number(v.price) || 0,
        stock: Number(v.stock) || 0,
      }))
      .filter((v) => v.label && v.price > 0);

    if (!variants.length) {
      setFormError("অন্তত ১টি সঠিক ভ্যারিয়েন্ট যোগ করুন।");
      return;
    }

    const payload = {
      name: String(data.name || "").trim(),
      category: data.category,
      type: data.type || null,
      brand: data.brand?.trim() || null,
      originDistrict: data.originDistrict || null,
      description: data.description?.trim() || "",
      image: imageUrl,
      variants,
      status: data.status,
      featured: !!data.featured,
    };

    try {
      await updateMutation.mutateAsync({ id: product._id, payload });
      onClose?.();
    } catch (err) {
      // Error toast is handled by updateMutation.onError
      console.error(err);
    }
  };

  const handleRemoveVariant = (idx) => {
    if (fields.length <= 1) return;
    remove(idx);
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
              <DialogPanel className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#14532D]/10 bg-white p-5 shadow-2xl sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#14532D]/10 pb-3">
                  <DialogTitle className="noto-serif-bengali-normal text-xl text-[#14532D]">
                    পণ্য সম্পাদনা করুন
                  </DialogTitle>
                  <button
                    type="button"
                    onClick={requestClose}
                    disabled={submitting}
                    aria-label="মোডাল বন্ধ করুন"
                    className="rounded-lg p-2 text-[#14532D]/60 transition hover:bg-[#14532D]/5 hover:text-[#14532D] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FiX aria-hidden="true" />
                  </button>
                </div>

                <form
                  onSubmit={handleSubmit(onSubmit)}
                  className="space-y-5"
                  noValidate
                >
                  {/* Basic info */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <label htmlFor="edit-name" className={labelClass}>
                        পণ্যের নাম <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="edit-name"
                        {...register("name", {
                          required: "পণ্যের নাম দিন",
                          validate: (v) =>
                            String(v || "").trim() ? true : "পণ্যের নাম দিন",
                        })}
                        placeholder="যেমন: কাটারিভোগ চাল"
                        aria-invalid={!!errors.name}
                        className={inputClass}
                      />
                      <FieldError>{errors.name?.message}</FieldError>
                    </div>

                    <div>
                      <label htmlFor="edit-brand" className={labelClass}>
                        ব্র্যান্ড/উৎপাদক
                      </label>
                      <input
                        id="edit-brand"
                        {...register("brand")}
                        placeholder="যেমন: পুষ্টি"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="edit-category" className={labelClass}>
                        ক্যাটাগরি <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="edit-category"
                        {...register("category", {
                          required: "ক্যাটাগরি নির্বাচন করুন",
                        })}
                        aria-invalid={!!errors.category}
                        className={inputClass}
                      >
                        <option value="">নির্বাচন করুন</option>
                        {CATEGORY_OPTIONS.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <FieldError>{errors.category?.message}</FieldError>
                    </div>

                    <div>
                      <label htmlFor="edit-type" className={labelClass}>
                        টাইপ/ভ্যারিয়েন্ট ধরণ
                      </label>
                      <select
                        id="edit-type"
                        {...register("type")}
                        disabled={!selectedCategory}
                        className={inputClass}
                      >
                        <option value="">নির্বাচন করুন</option>
                        {typeOptions.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="edit-origin" className={labelClass}>
                        উৎস জেলা
                      </label>
                      <select
                        id="edit-origin"
                        {...register("originDistrict")}
                        className={inputClass}
                      >
                        <option value="">নির্বাচন করুন</option>
                        {ORIGIN_OPTIONS.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="edit-status" className={labelClass}>
                        স্ট্যাটাস
                      </label>
                      <select
                        id="edit-status"
                        {...register("status")}
                        className={inputClass}
                      >
                        <option value="active">সক্রিয়</option>
                        <option value="draft">খসড়া</option>
                      </select>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 md:col-span-2">
                      <input
                        type="checkbox"
                        {...register("featured")}
                        className="h-4 w-4 rounded border-[#14532D]/25 accent-[#14532D]"
                      />
                      <span className="text-sm text-[#14532D]/80">
                        ফিচার্ড (হোমপেজে দেখান)
                      </span>
                    </label>
                  </div>

                  {/* Description */}
                  <div>
                    <label htmlFor="edit-description" className={labelClass}>
                      বিবরণ
                    </label>
                    <textarea
                      id="edit-description"
                      {...register("description")}
                      rows={3}
                      className={inputClass}
                      placeholder="পণ্যের সংক্ষিপ্ত বিবরণ…"
                    />
                  </div>

                  {/* Image */}
                  <div>
                    <span className={`${labelClass} mb-1.5`}>
                      পণ্যের ছবি
                    </span>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full items-center gap-3 rounded-xl border border-dashed border-[#14532D]/25 bg-[#FAF6EC]/60 p-4 text-left transition hover:border-[#14532D]/45 hover:bg-[#FAF6EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#14532D]/10 text-[#14532D]"
                      >
                        <FiImage size={19} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="hind-siliguri-medium block text-sm text-[#14532D]">
                          ছবি বাছাই করুন{" "}
                          <span className="font-normal text-[#14532D]/50">
                            (JPG/PNG/WebP, সর্বোচ্চ 5MB)
                          </span>
                        </span>
                        <span className="block text-xs text-[#14532D]/55">
                          {fileName
                            ? `নির্বাচিত ফাইল: ${fileName}`
                            : "ক্লিক করে নতুন ছবি বাছাই করুন।"}
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center rounded-lg bg-[#14532D] px-3 py-1.5 text-sm text-white">
                        ফাইল বাছাই
                      </span>
                    </button>

                    <input
                      ref={fileInputRef}
                      id="editProductImage"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={onImageChange}
                      className="sr-only"
                    />

                    {imageError && (
                      <p role="alert" className={errorClass}>
                        {imageError}
                      </p>
                    )}

                    {imagePreview && (
                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        <img
                          src={imagePreview}
                          alt="পণ্যের ছবির প্রিভিউ"
                          className="h-24 w-24 rounded-xl border border-[#14532D]/10 object-cover"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="rounded-lg border border-[#14532D]/20 px-3 py-1.5 text-sm text-[#14532D] transition hover:bg-[#14532D]/5"
                          >
                            পরিবর্তন করুন
                          </button>
                          {selectedImageFile && (
                            <button
                              type="button"
                              onClick={clearSelectedImage}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50"
                            >
                              <FiX size={14} aria-hidden="true" />
                              নির্বাচিত ছবি সরান
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Variants */}
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <h3 className="font-semibold text-[#14532D]">
                        ভ্যারিয়েন্টসমূহ
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          append({
                            label: "",
                            unit: "কেজি",
                            qty: 1,
                            price: "",
                            stock: 0,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#14532D]/20 px-3 py-1.5 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5"
                      >
                        <FiPlus aria-hidden="true" />
                        নতুন ভ্যারিয়েন্ট
                      </button>
                    </div>

                    {fields.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#14532D]/20 bg-[#FAF6EC]/60 p-5 text-center text-sm text-[#14532D]/55">
                        কোনো ভ্যারিয়েন্ট নেই। অন্তত একটি ভ্যারিয়েন্ট যোগ করুন।
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {fields.map((field, idx) => (
                          <div
                            key={field.id}
                            className="grid grid-cols-1 items-start gap-2.5 rounded-xl border border-[#14532D]/10 bg-[#FAF6EC]/40 p-3 md:grid-cols-12"
                          >
                            <div className="md:col-span-3">
                              <label
                                htmlFor={`edit-variant-label-${idx}`}
                                className="text-xs text-[#14532D]/70"
                              >
                                লেবেল <span className="text-red-500">*</span>
                              </label>
                              <input
                                id={`edit-variant-label-${idx}`}
                                {...register(`variants.${idx}.label`, {
                                  required: "লেবেল দিন",
                                  validate: (v) =>
                                    String(v || "").trim()
                                      ? true
                                      : "লেবেল দিন",
                                })}
                                placeholder="১ কেজি / ৫ লিটার / ২৫ কেজি বস্তা"
                                aria-invalid={
                                  !!errors?.variants?.[idx]?.label
                                }
                                className="mt-1 w-full rounded-lg border border-[#14532D]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
                              />
                              <FieldError>
                                {errors?.variants?.[idx]?.label?.message}
                              </FieldError>
                            </div>

                            <div className="md:col-span-2">
                              <label
                                htmlFor={`edit-variant-unit-${idx}`}
                                className="text-xs text-[#14532D]/70"
                              >
                                ইউনিট
                              </label>
                              <select
                                id={`edit-variant-unit-${idx}`}
                                {...register(`variants.${idx}.unit`)}
                                className="mt-1 w-full rounded-lg border border-[#14532D]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
                              >
                                {UNIT_OPTIONS.map((u) => (
                                  <option key={u} value={u}>
                                    {u}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="md:col-span-2">
                              <label
                                htmlFor={`edit-variant-qty-${idx}`}
                                className="text-xs text-[#14532D]/70"
                              >
                                পরিমাণ <span className="text-red-500">*</span>
                              </label>
                              <input
                                id={`edit-variant-qty-${idx}`}
                                type="number"
                                step="any"
                                {...register(`variants.${idx}.qty`, {
                                  valueAsNumber: true,
                                  required: "পরিমাণ দিন",
                                  min: {
                                    value: 0,
                                    message: "পরিমাণ ০ বা তার বেশি হতে হবে",
                                  },
                                })}
                                placeholder="1 / 0.5 / 25"
                                aria-invalid={!!errors?.variants?.[idx]?.qty}
                                className="mt-1 w-full rounded-lg border border-[#14532D]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
                              />
                              <FieldError>
                                {errors?.variants?.[idx]?.qty?.message}
                              </FieldError>
                            </div>

                            <div className="md:col-span-2">
                              <label
                                htmlFor={`edit-variant-price-${idx}`}
                                className="text-xs text-[#14532D]/70"
                              >
                                দাম (৳) <span className="text-red-500">*</span>
                              </label>
                              <input
                                id={`edit-variant-price-${idx}`}
                                type="number"
                                step="any"
                                {...register(`variants.${idx}.price`, {
                                  valueAsNumber: true,
                                  required: "দাম দিন",
                                  min: {
                                    value: 1,
                                    message: "দাম কমপক্ষে ১ টাকা হতে হবে",
                                  },
                                })}
                                placeholder="135"
                                aria-invalid={
                                  !!errors?.variants?.[idx]?.price
                                }
                                className="mt-1 w-full rounded-lg border border-[#14532D]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
                              />
                              <FieldError>
                                {errors?.variants?.[idx]?.price?.message}
                              </FieldError>
                            </div>

                            <div className="md:col-span-2">
                              <label
                                htmlFor={`edit-variant-stock-${idx}`}
                                className="text-xs text-[#14532D]/70"
                              >
                                স্টক <span className="text-red-500">*</span>
                              </label>
                              <input
                                id={`edit-variant-stock-${idx}`}
                                type="number"
                                step="1"
                                {...register(`variants.${idx}.stock`, {
                                  valueAsNumber: true,
                                  required: "স্টক দিন",
                                  min: {
                                    value: 0,
                                    message: "স্টক ০ বা তার বেশি হতে হবে",
                                  },
                                })}
                                placeholder="50"
                                aria-invalid={
                                  !!errors?.variants?.[idx]?.stock
                                }
                                className="mt-1 w-full rounded-lg border border-[#14532D]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
                              />
                              <FieldError>
                                {errors?.variants?.[idx]?.stock?.message}
                              </FieldError>
                            </div>

                            <div className="flex justify-end md:col-span-1 md:pt-5">
                              <button
                                type="button"
                                onClick={() => handleRemoveVariant(idx)}
                                disabled={fields.length <= 1 || submitting}
                                title={
                                  fields.length <= 1
                                    ? "অন্তত একটি ভ্যারিয়েন্ট থাকতে হবে"
                                    : "ভ্যারিয়েন্ট মুছুন"
                                }
                                aria-label={`ভ্যারিয়েন্ট ${idx + 1} মুছুন`}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-sm text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                              >
                                <FiTrash2 size={14} aria-hidden="true" />
                                মুছুন
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                    >
                      {formError}
                    </p>
                  )}

                  {/* Submit */}
                  <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#14532D]/10 pt-4 sm:flex-row">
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
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14532D] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#14532D]/90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
                    >
                      {submitting && (
                        <span
                          aria-hidden="true"
                          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                        />
                      )}
                      {submitting ? "আপডেট হচ্ছে…" : "আপডেট করুন"}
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

export default EditProductModal;
