export const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
];

export const STATUS_LABELS = {
  pending: "পেন্ডিং",
  processing: "প্রসেস হচ্ছে",
  shipped: "শিপড",
  delivered: "ডেলিভার্ড",
  completed: "সম্পন্ন",
  cancelled: "বাতিল",
};

export const STATUS_BADGE = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  processing: "bg-sky-50 text-sky-700 border-sky-200",
  shipped: "bg-indigo-50 text-indigo-700 border-indigo-200",
  delivered: "bg-green-50 text-green-700 border-green-200",
  completed: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

export const STATUS_COLORS = {
  pending: "#D99A1A",
  processing: "#0EA5E9",
  shipped: "#6366F1",
  delivered: "#16A34A",
  completed: "#14532D",
  cancelled: "#DC2626",
};
