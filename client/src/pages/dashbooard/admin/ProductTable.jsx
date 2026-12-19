import { useState } from "react";
import { FiEdit2, FiTrash2, FiImage } from "react-icons/fi";
import Swal from "sweetalert2";
import { formatTaka } from "../../../utils/format";

const STATUS_LABELS = {
  active: "সক্রিয়",
  draft: "খসড়া",
};

const ProductImage = ({ src, name }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-[#14532D]/10 bg-[#FAF6EC] text-[#14532D]/35"
      >
        <FiImage size={18} />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name || "পণ্য"}
      loading="lazy"
      onError={() => setFailed(true)}
      referrerPolicy="no-referrer"
      className="h-12 w-12 shrink-0 rounded-lg border border-[#14532D]/10 object-cover"
    />
  );
};

const RowSpinner = () => (
  <span
    aria-hidden="true"
    className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
  />
);

const ProductTable = ({
  items = [],
  page = 1,
  limit = 10,
  computeMinPrice,
  totalStock,
  onEdit,
  onDelete, // parent provides deletion (returns a Promise)
  isDeleting = false,
}) => {
  const [deletingId, setDeletingId] = useState(null);
  const deletingAny = deletingId !== null || isDeleting;

  const handleCustomDelete = async (id) => {
    if (deletingAny) return;

    const result = await Swal.fire({
      title: "আপনি কি নিশ্চিত?",
      text: "এই পণ্যটি স্থায়ীভাবে মুছে ফেলা হবে। এটি ফিরিয়ে আনা যাবে না।",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#B91C1C",
      cancelButtonColor: "#6B7280",
      confirmButtonText: "হ্যাঁ, মুছে ফেলুন",
      cancelButtonText: "বাতিল",
    });

    if (!result.isConfirmed) return;

    try {
      setDeletingId(id);
      await onDelete?.(id);
    } catch {
      // Error toast is handled by the parent mutation
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#14532D]/10 bg-white shadow-sm">
      <table className="min-w-[860px] w-full text-left">
        <thead className="bg-[#14532D] text-white">
          <tr>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
              #
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
              পণ্য
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
              ক্যাটাগরি/টাইপ
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
              স্ট্যাটাস
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
              দাম (সর্বনিম্ন)
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
              স্টক
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/85">
              ফিচার্ড
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-white/85">
              অ্যাকশন
            </th>
          </tr>
        </thead>

        <tbody>
          {items.length === 0 ? (
            <tr>
              <td
                colSpan={8}
                className="px-4 py-10 text-center text-[#14532D]/50"
              >
                কোনো পণ্য পাওয়া যায়নি।
              </td>
            </tr>
          ) : (
            items.map((p, idx) => {
              const rowNumber = (page - 1) * limit + idx + 1;
              const isRowDeleting = deletingId === p._id;
              const status = String(p.status || "").toLowerCase();
              const minPrice = computeMinPrice?.(p);
              const hasPrice =
                typeof minPrice === "number" && Number.isFinite(minPrice);
              const stock = totalStock?.(p) ?? 0;

              return (
                <tr
                  key={p._id}
                  className={`border-t border-[#14532D]/10 align-middle transition-opacity hover:bg-[#FAF6EC]/60 ${
                    isRowDeleting ? "opacity-50" : ""
                  } ${deletingAny && !isRowDeleting ? "opacity-75" : ""}`}
                  aria-busy={isRowDeleting}
                >
                  <td className="px-4 py-3 text-sm text-[#14532D]/80">
                    {rowNumber.toLocaleString("bn-BD")}
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProductImage src={p.image} name={p.name} />
                      <div className="min-w-0">
                        <div
                          className="hind-siliguri-medium truncate text-[#14532D]"
                          title={p.name || "—"}
                        >
                          {p.name || "—"}
                        </div>
                        {p.brand && (
                          <div className="text-xs text-[#14532D]/55">
                            {p.brand}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <div className="text-sm text-[#14532D]/80">
                      {p.category || "—"}
                      {p.type ? ` / ${p.type}` : ""}
                    </div>
                    {p.originDistrict && (
                      <div className="text-xs text-[#14532D]/55">
                        উৎস: {p.originDistrict}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        status === "active"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : status === "draft"
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : "border-gray-200 bg-gray-100 text-gray-600"
                      }`}
                    >
                      {STATUS_LABELS[status] || p.status || "—"}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-sm text-[#14532D]/80">
                    {hasPrice ? formatTaka(minPrice) : "—"}
                  </td>

                  <td className="px-4 py-3 text-sm text-[#14532D]/80">
                    {Number(stock).toLocaleString("bn-BD")}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      aria-label={p.featured ? "ফিচার্ড পণ্য" : "ফিচার্ড নয়"}
                      title={p.featured ? "ফিচার্ড পণ্য" : "ফিচার্ড নয়"}
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        p.featured
                          ? "bg-[#D99A1A]/15 text-[#8a5f0a]"
                          : "bg-[#14532D]/5 text-[#14532D]/50"
                      }`}
                    >
                      {p.featured ? "হ্যাঁ" : "না"}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit?.(p)}
                        disabled={deletingAny}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#14532D]/20 px-3 py-1.5 text-sm text-[#14532D] transition hover:bg-[#14532D]/5 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label={`${p.name || "পণ্য"} সম্পাদনা করুন`}
                        title="সম্পাদনা"
                      >
                        <FiEdit2 size={15} aria-hidden="true" />
                        <span>সম্পাদনা</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCustomDelete(p._id)}
                        disabled={deletingAny}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label={`${p.name || "পণ্য"} মুছুন`}
                        title="মুছুন"
                      >
                        {isRowDeleting ? (
                          <>
                            <span className="grid h-5 w-5 place-items-center rounded-md bg-red-600">
                              <RowSpinner />
                            </span>
                            <span>মুছছে…</span>
                          </>
                        ) : (
                          <>
                            <FiTrash2 size={15} aria-hidden="true" />
                            <span>মুছুন</span>
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ProductTable;
