// providers/CartProvider.jsx
import { useEffect, useReducer } from "react";
import toast from "react-hot-toast";
import CartContext from "../context/CartContext";

const CART_KEY = "aadi-swad:cart:v1";

const initialState = { items: [] };

/**
 * Validate + normalise cart items coming from localStorage or another tab.
 * Drops malformed entries and clamps quantities to available stock.
 */
function sanitizeItems(raw) {
  if (!Array.isArray(raw)) return [];

  const merged = new Map();

  raw.forEach((entry) => {
    if (!entry || typeof entry !== "object") return;

    const id = typeof entry.id === "string" ? entry.id.trim() : "";
    const name = typeof entry.name === "string" ? entry.name.trim() : "";
    const price = Number(entry.price);
    const stock = Math.floor(Number(entry.stock));
    const qty = Math.floor(Number(entry.qty));
    const variantLabel = entry.variantLabel ?? null;

    if (!id || !name) return;
    if (!Number.isFinite(price) || price <= 0) return;
    if (!Number.isFinite(stock) || stock <= 0) return;
    if (!Number.isFinite(qty) || qty <= 0) return;
    if (variantLabel !== null && typeof variantLabel !== "string") return;

    const key = `${id}\u0000${variantLabel ?? ""}`;
    const safeQty = Math.min(Math.max(1, qty), stock);
    const existing = merged.get(key);

    if (existing) {
      existing.qty = Math.min(existing.stock, existing.qty + safeQty);
    } else {
      merged.set(key, {
        id,
        name,
        image: typeof entry.image === "string" ? entry.image : "",
        variantLabel,
        unit: typeof entry.unit === "string" ? entry.unit : "",
        price,
        stock,
        qty: safeQty,
      });
    }
  });

  return Array.from(merged.values());
}

function cartReducer(state, action) {
  switch (action.type) {
    case "HYDRATE":
      return {
        ...state,
        items: sanitizeItems(action.payload),
      };

    case "ADD_ITEM": {
      const item = action.item;
      if (!item || !item.id) return state;

      const stock = Math.floor(Number(item.stock));
      if (!Number.isFinite(stock) || stock <= 0) return state;

      const requestedQty = Math.floor(Number(item.qty) || 1);
      const safeQty = Math.min(Math.max(1, requestedQty), stock);
      if (safeQty <= 0) return state;

      const idx = state.items.findIndex(
        (i) => i.id === item.id && i.variantLabel === item.variantLabel
      );

      if (idx !== -1) {
        const cur = state.items[idx];
        const newQty = Math.min(
          (Number(cur.qty) || 0) + safeQty,
          stock
        );
        const updated = { ...cur, ...item, stock, qty: newQty };
        return {
          ...state,
          items: [
            ...state.items.slice(0, idx),
            updated,
            ...state.items.slice(idx + 1),
          ],
        };
      }

      return {
        ...state,
        items: [...state.items, { ...item, stock, qty: safeQty }],
      };
    }

    case "REMOVE_ITEM":
      return {
        ...state,
        items: state.items.filter(
          (i) => !(i.id === action.id && i.variantLabel === action.variantLabel)
        ),
      };

    case "SET_QTY": {
      const { id, variantLabel, qty } = action;
      return {
        ...state,
        items: state.items.flatMap((i) => {
          if (!(i.id === id && i.variantLabel === variantLabel)) return [i];

          const stock = Math.floor(Number(i.stock) || 0);
          // Remove the line entirely when stock is gone
          if (stock <= 0) return [];

          const numericQty = Number(qty);
          const baseQty = Number.isFinite(numericQty)
            ? Math.floor(numericQty)
            : 1;
          const safeQty = Math.min(Math.max(baseQty, 1), stock);
          return [{ ...i, stock, qty: safeQty }];
        }),
      };
    }

    case "CLEAR":
      return { ...state, items: [] };

    default:
      return state;
  }
}

// Lazy initializer reads + validates localStorage synchronously (no race)
function initFromStorage() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw);
    return { items: sanitizeItems(parsed) };
  } catch {
    return initialState;
  }
}

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(
    cartReducer,
    initialState,
    initFromStorage
  );

  // Persist whenever items change (always writes the sanitised shape)
  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.items));
    } catch {
      /* ignore quota errors */
    }
  }, [state.items]);

  // Cross-tab sync (if another tab modifies the cart)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== CART_KEY) return;
      try {
        const next = e.newValue ? JSON.parse(e.newValue) : [];
        dispatch({ type: "HYDRATE", payload: next });
      } catch {
        /* ignore malformed payloads */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Derived values
  const count = state.items.reduce(
    (sum, i) => sum + (Number(i.qty) || 0),
    0
  );
  const subtotal = state.items.reduce(
    (sum, i) =>
      sum + (Number(i.qty) || 0) * (Number(i.price) || 0),
    0
  );

  // Actions
  const addItem = (product, variant, qty = 1) => {
    if (!product?._id) {
      toast.error("পণ্যের তথ্য পাওয়া যায়নি।");
      return false;
    }
    if (!variant) {
      toast.error("ভ্যারিয়েন্ট নির্বাচন করুন।");
      return false;
    }

    const stock = Math.floor(Number(variant.stock) || 0);
    if (stock <= 0) {
      toast.error("স্টক নেই — কার্টে যোগ করা যাবে না।");
      return false;
    }

    const price = Number(variant.price);
    if (!Number.isFinite(price) || price <= 0) {
      toast.error("পণ্যের দাম সঠিক নয়।");
      return false;
    }

    const requestedQty = Math.floor(Number(qty) || 1);
    const safeQty = Math.min(Math.max(1, requestedQty), stock);

    dispatch({
      type: "ADD_ITEM",
      item: {
        id: product._id,
        name: product.name,
        image: product.image || "",
        variantLabel: variant.label ?? null,
        unit: variant.unit || "",
        price,
        stock,
        qty: safeQty,
      },
    });

    const label =
      variant.label ||
      (variant.qty && variant.unit ? `${variant.qty} ${variant.unit}` : "");
    toast.success(
      `${product.name}${label ? ` (${label})` : ""} কার্টে যোগ হয়েছে!`
    );
    return true;
  };

  const removeItem = (id, variantLabel) => {
    dispatch({ type: "REMOVE_ITEM", id, variantLabel });
    toast("কার্ট থেকে মুছে ফেলা হয়েছে");
  };

  const setQty = (id, variantLabel, qty) => {
    const item = state.items.find(
      (i) => i.id === id && i.variantLabel === variantLabel
    );
    if (!item) return;

    const n = Math.floor(Number(qty) || 1);
    if (item.stock > 0 && n > item.stock) {
      toast.error(`স্টকে আছে মাত্র ${item.stock} টি।`);
    }
    dispatch({ type: "SET_QTY", id, variantLabel, qty: n });
  };

  const clearCart = ({ silent } = {}) => {
    if (state.items.length === 0) return;
    dispatch({ type: "CLEAR" });
    if (!silent) toast("কার্ট খালি করা হয়েছে");
  };

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        count,
        subtotal,
        addItem,
        removeItem,
        setQty,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export default CartProvider;
