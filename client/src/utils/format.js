// Shared number / currency formatters for আদি স্বাদ (Bangla locale)

const toFiniteNumber = (value) => {
  if (value === null || value === undefined || value === "") return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export const formatNumber = (value) =>
  toFiniteNumber(value).toLocaleString("bn-BD");

export const formatTaka = (value) => `৳ ${formatNumber(value)}`;

export default formatTaka;
