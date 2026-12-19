import { ORDER_STATUSES, STATUS_LABELS } from "../../../utils/orderStatus";

const FALLBACK_OPTIONS = [
  { value: "pending", label: "পেন্ডিং" },
  { value: "processing", label: "প্রসেস হচ্ছে" },
  { value: "shipped", label: "শিপড" },
  { value: "delivered", label: "ডেলিভারড" },
  { value: "completed", label: "সম্পন্ন" },
  { value: "cancelled", label: "বাতিল" },
];

const FALLBACK_LABELS = Object.fromEntries(
  FALLBACK_OPTIONS.map((o) => [o.value, o.label])
);

const normalize = (v) =>
  String(v || "pending")
    .trim()
    .toLowerCase() || "pending";

const buildOptions = () => {
  const source = Array.isArray(ORDER_STATUSES)
    ? ORDER_STATUSES
    : ORDER_STATUSES && typeof ORDER_STATUSES === "object"
    ? Object.values(ORDER_STATUSES)
    : [];

  if (!source.length) return FALLBACK_OPTIONS;

  const mapped = source
    .map((item) => {
      if (typeof item === "string") {
        const value = normalize(item);
        return {
          value,
          label:
            STATUS_LABELS?.[value] ||
            FALLBACK_LABELS[value] ||
            value,
        };
      }
      const value = normalize(item?.value ?? item?.status ?? item?.key);
      return {
        value,
        label:
          item?.label ||
          STATUS_LABELS?.[value] ||
          FALLBACK_LABELS[value] ||
          value,
      };
    })
    .filter((o) => o.value);

  return mapped.length ? mapped : FALLBACK_OPTIONS;
};

const OPTIONS = buildOptions();

const StatusSelect = ({
  value,
  onChange,
  disabled = false,
  id,
  className = "",
  ariaLabel = "অর্ডার স্ট্যাটাস পরিবর্তন করুন",
}) => {
  return (
    <select
      id={id}
      value={normalize(value)}
      onChange={(e) => onChange?.(e.target.value)}
      disabled={disabled}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`rounded-lg border border-[#14532D]/20 bg-white px-2.5 py-1.5 text-sm text-[#14532D] outline-none transition hover:border-[#14532D]/40 focus:border-[#14532D] focus:ring-2 focus:ring-[#D99A1A]/30 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-70 ${className}`}
    >
      {OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
};

export default StatusSelect;
