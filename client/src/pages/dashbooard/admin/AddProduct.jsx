import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { FiArrowLeft, FiPlus, FiTrash2, FiImage, FiX } from "react-icons/fi";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import { imageUpload } from "../../../utils/imageBBApi";
import SectionTitle from "../../../components/sectionTitle/SectionTitle";
import {
  CATEGORY_OPTIONS,
  TYPE_BY_CATEGORY,
  ORIGIN_OPTIONS,
  UNIT_OPTIONS,
} from "../../../utils/productOptions";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const inputClass =
  "mt-1 w-full rounded-xl border border-[#14532D]/15 bg-white px-3.5 py-2.5 text-sm text-[#14532D] outline-none transition placeholder:text-[#14532D]/35 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25";
const labelClass = "block text-sm font-medium text-[#14532D]/80";
const errorClass = "mt-1 text-sm text-red-600";

const FieldError = ({ children }) =>
  children ? (
    <p role="alert" className={errorClass}>
      {children}
    </p>
  ) : null;

const AddProduct = () => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
    reset,
  } = useForm({
    defaultValues: {
      name: "",
      category: "",
      type: "",
      brand: "",
      originDistrict: "",
      description: "",
      variants: [
        { label: "১ কেজি", unit: "কেজি", qty: 1, price: "", stock: 0 },
      ],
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

  // Clear stale type when category changes
  useEffect(() => {
    const currentType = watch("type");
    if (currentType && !typeOptions.includes(currentType)) {
      setValue("type", "");
    }
  }, [typeOptions, setValue, watch]);

  // Single image handling
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [fileName, setFileName] = useState("");
  const [imageError, setImageError] = useState("");

  const revokePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => revokePreview();
  }, []);

  const onImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) {
      setImageError(
        !ALLOWED_IMAGE_TYPES.includes(file.type)
          ? "শুধু JPG, PNG বা WebP ফরম্যাটের ছবি বাছাই করুন।"
          : "ছবির সাইজ ৫ MB-এর কম হতে হবে।"
      );
      // Reset any previously selected image so preview and form state match
      revokePreview();
      setValue("imageFile", null);
      setImagePreview(null);
      setFileName("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setImageError("");
    revokePreview();
    const blobUrl = URL.createObjectURL(file);
    previewUrlRef.current = blobUrl;
    setImagePreview(blobUrl);
    setFileName(file.name);
    setValue("imageFile", file);
  };

  const clearImage = () => {
    revokePreview();
    setValue("imageFile", null);
    setImagePreview(null);
    setFileName("");
    setImageError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onSubmit = async (data) => {
    try {
      // Upload the single image (if provided)
      let imageUrl = "";
      if (data.imageFile) {
        imageUrl = await imageUpload(data.imageFile);
        if (!imageUrl) {
          setImageError("ছবি আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।");
          toast.error("ছবি আপলোড ব্যর্থ হয়েছে।");
          return;
        }
      } else {
        setImageError("একটি পণ্যের ছবি যুক্ত করুন।");
        toast.error("একটি পণ্যের ছবি যুক্ত করুন।");
        return;
      }

      // Sanitize variants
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
        toast.error("অন্তত ১টি ভ্যারিয়েন্ট যোগ করুন (সঠিক দামসহ)।");
        return;
      }

      const payload = {
        name: data.name.trim(),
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

      await axiosSecure.post("/add-product", payload);

      toast.success("পণ্য সফলভাবে যোগ হয়েছে!");
      queryClient.invalidateQueries({ queryKey: ["products-admin"] });
      queryClient.invalidateQueries({ queryKey: ["public-products"] });
      queryClient.invalidateQueries({ queryKey: ["weekly-picks"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });

      revokePreview();
      reset();
      setImagePreview(null);
      setFileName("");
      setImageError("");
      navigate("/dashboard/manage-products");
    } catch (err) {
      console.error(err);
      toast.error(
        err?.response?.data?.message ||
          "পণ্য যোগ করতে ব্যর্থ হয়েছে। আবার চেষ্টা করুন।"
      );
    }
  };

  const handleRemoveVariant = (idx) => {
    if (fields.length <= 1) return;
    remove(idx);
  };

  return (
    <div className="mx-auto w-full max-w-7xl">
      <SectionTitle heading="পণ্য যোগ করুন" />

      <div className="mb-4">
        <Link
          to="/dashboard/manage-products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] transition hover:underline"
        >
          <FiArrowLeft aria-hidden="true" />
          পণ্য তালিকায় ফিরে যান
        </Link>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 rounded-2xl border border-[#14532D]/10 bg-white p-5 shadow-sm sm:p-6"
        noValidate
      >
        {/* Basic info */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Name */}
          <div>
            <label htmlFor="add-name" className={labelClass}>
              পণ্যের নাম <span className="text-red-500">*</span>
            </label>
            <input
              id="add-name"
              {...register("name", {
                required: "পণ্যের নাম দিন",
                validate: (v) =>
                  String(v || "").trim() ? true : "পণ্যের নাম দিন",
              })}
              aria-invalid={!!errors.name}
              className={inputClass}
              placeholder="যেমন: কাটারিভোগ চাল"
            />
            <FieldError>{errors.name?.message}</FieldError>
          </div>

          {/* Brand */}
          <div>
            <label htmlFor="add-brand" className={labelClass}>
              ব্র্যান্ড/উৎপাদক (ঐচ্ছিক)
            </label>
            <input
              id="add-brand"
              {...register("brand")}
              className={inputClass}
              placeholder="যেমন: পুষ্টি"
            />
          </div>

          {/* Category */}
          <div>
            <label htmlFor="add-category" className={labelClass}>
              ক্যাটাগরি <span className="text-red-500">*</span>
            </label>
            <select
              id="add-category"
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

          {/* Type */}
          <div>
            <label htmlFor="add-type" className={labelClass}>
              টাইপ/ভ্যারিয়েন্ট ধরণ (ঐচ্ছিক)
            </label>
            <select
              id="add-type"
              {...register("type")}
              disabled={!selectedCategory}
              className={`${inputClass} disabled:cursor-not-allowed disabled:bg-gray-100`}
            >
              <option value="">নির্বাচন করুন</option>
              {typeOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Origin */}
          <div>
            <label htmlFor="add-origin" className={labelClass}>
              উৎস জেলা (ঐচ্ছিক)
            </label>
            <select
              id="add-origin"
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

          {/* Status & Featured */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="add-status" className={labelClass}>
                স্ট্যাটাস
              </label>
              <select
                id="add-status"
                {...register("status")}
                className={inputClass}
              >
                <option value="active">সক্রিয়</option>
                <option value="draft">খসড়া</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2 pt-1 sm:mt-7 sm:pt-0">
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
        </div>

        {/* Description */}
        <div>
          <label htmlFor="add-description" className={labelClass}>
            বিবরণ (ঐচ্ছিক)
          </label>
          <textarea
            id="add-description"
            {...register("description")}
            rows={3}
            className={inputClass}
            placeholder="পণ্যের সংক্ষিপ্ত বিবরণ…"
          />
        </div>

        {/* Single Image */}
        <div>
          <span
            id="productImageLabel"
            className={`${labelClass} mb-1.5`}
          >
            পণ্যের ছবি <span className="text-red-500">*</span>
          </span>

          {/* Upload trigger (single button, no duplicate label association) */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-labelledby="productImageLabel"
            aria-describedby="productImageHelp"
            className="flex w-full items-center gap-3 rounded-xl border border-dashed border-[#14532D]/25 bg-[#FAF6EC]/60 p-4 text-left transition hover:border-[#14532D]/45 hover:bg-[#FAF6EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
          >
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#14532D]/10 text-[#14532D]"
            >
              <FiImage size={18} />
            </span>

            <span className="min-w-0 flex-1">
              <span className="hind-siliguri-medium block text-[#14532D]">
                ছবি বাছাই করুন{" "}
                <span className="font-normal text-[#14532D]/50">
                  (JPG/PNG/WebP, সর্বোচ্চ 5MB)
                </span>
              </span>
              <span
                id="productImageHelp"
                className="block text-xs text-[#14532D]/55"
              >
                {fileName
                  ? `নির্বাচিত ফাইল: ${fileName}`
                  : "ক্লিক করে ছবি বাছাই করুন। আপলোডের পর নিচে প্রিভিউ দেখাবে।"}
              </span>
            </span>

            <span className="inline-flex shrink-0 items-center rounded-lg bg-[#14532D] px-3 py-1.5 text-sm text-white">
              ফাইল বাছাই
            </span>
          </button>

          <input
            ref={fileInputRef}
            id="productImage"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onImageChange}
            className="sr-only"
            aria-labelledby="productImageLabel"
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
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50"
                >
                  <FiX size={14} aria-hidden="true" />
                  ছবি সরান
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Variants */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="noto-serif-bengali-normal text-lg text-[#14532D]">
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
              className="inline-flex items-center gap-1 rounded-xl border border-[#14532D]/20 px-3 py-1.5 text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5"
            >
              <FiPlus aria-hidden="true" />
              নতুন ভ্যারিয়েন্ট
            </button>
          </div>

          {fields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#14532D]/20 bg-[#FAF6EC]/60 p-6 text-center text-sm text-[#14532D]/55">
              কোনো ভ্যারিয়েন্ট নেই। অন্তত একটি ভ্যারিয়েন্ট যোগ করুন।
            </div>
          ) : (
            <div className="space-y-3">
              {fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 items-start gap-3 rounded-xl border border-[#14532D]/10 bg-[#FAF6EC]/40 p-3 md:grid-cols-12"
                >
                  <div className="md:col-span-3">
                    <label
                      htmlFor={`variant-label-${idx}`}
                      className="text-sm text-[#14532D]/70"
                    >
                      লেবেল <span className="text-red-500">*</span>
                    </label>
                    <input
                      id={`variant-label-${idx}`}
                      {...register(`variants.${idx}.label`, {
                        required: "লেবেল দিন",
                        validate: (v) =>
                          String(v || "").trim() ? true : "লেবেল দিন",
                      })}
                      placeholder="যেমন: ১ কেজি / ৫ লিটার"
                      aria-invalid={!!errors?.variants?.[idx]?.label}
                      className="mt-1 w-full rounded-lg border border-[#14532D]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
                    />
                    <FieldError>
                      {errors?.variants?.[idx]?.label?.message}
                    </FieldError>
                  </div>

                  <div className="md:col-span-2">
                    <label
                      htmlFor={`variant-unit-${idx}`}
                      className="text-sm text-[#14532D]/70"
                    >
                      ইউনিট
                    </label>
                    <select
                      id={`variant-unit-${idx}`}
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
                      htmlFor={`variant-qty-${idx}`}
                      className="text-sm text-[#14532D]/70"
                    >
                      পরিমাণ <span className="text-red-500">*</span>
                    </label>
                    <input
                      id={`variant-qty-${idx}`}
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
                      htmlFor={`variant-price-${idx}`}
                      className="text-sm text-[#14532D]/70"
                    >
                      দাম (৳) <span className="text-red-500">*</span>
                    </label>
                    <input
                      id={`variant-price-${idx}`}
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
                      aria-invalid={!!errors?.variants?.[idx]?.price}
                      className="mt-1 w-full rounded-lg border border-[#14532D]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
                    />
                    <FieldError>
                      {errors?.variants?.[idx]?.price?.message}
                    </FieldError>
                  </div>

                  <div className="md:col-span-2">
                    <label
                      htmlFor={`variant-stock-${idx}`}
                      className="text-sm text-[#14532D]/70"
                    >
                      স্টক <span className="text-red-500">*</span>
                    </label>
                    <input
                      id={`variant-stock-${idx}`}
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
                      aria-invalid={!!errors?.variants?.[idx]?.stock}
                      className="mt-1 w-full rounded-lg border border-[#14532D]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/25"
                    />
                    <FieldError>
                      {errors?.variants?.[idx]?.stock?.message}
                    </FieldError>
                  </div>

                  <div className="flex justify-end md:col-span-1 md:pt-6">
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(idx)}
                      disabled={fields.length <= 1}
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

        {/* Submit */}
        <div className="flex flex-col-reverse items-center justify-end gap-3 border-t border-[#14532D]/10 pt-4 sm:flex-row">
          <Link
            to="/dashboard/manage-products"
            className="w-full rounded-xl border border-[#14532D]/20 px-5 py-2.5 text-center text-sm font-medium text-[#14532D] transition hover:bg-[#14532D]/5 sm:w-auto"
          >
            বাতিল
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="hind-siliguri-medium inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] px-6 py-2.5 text-white transition hover:bg-[#14532D]/90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] sm:w-auto"
          >
            {isSubmitting && (
              <span
                aria-hidden="true"
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            )}
            {isSubmitting ? "যোগ হচ্ছে…" : "পণ্য যোগ করুন"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;
