import { create } from "zustand";
import { persist } from "zustand/middleware";

const MAX_QUANTITY = 99;

const safeQuantity = (value) => {
  const quantity = Number(value);

  if (!Number.isFinite(quantity)) return 1;

  return Math.max(1, Math.min(MAX_QUANTITY, Math.floor(quantity)));
};

const safePrice = (value) => {
  const price = Number(value);

  return Number.isFinite(price) && price >= 0 ? price : 0;
};

// null means unlimited stock. Zero means out of stock.
const normalizeStock = (value) => {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const stock = Number(value);

  return Number.isInteger(stock) && stock >= 0 ? stock : null;
};

const getStockLimit = (variant, product) =>
  normalizeStock(variant?.stock ?? product?.stock);

const useCartStore = create(
  persist(
    (set, get) => ({
      cartItems: [],

      addToCart: (product, variant, quantity = 1) => {
        if (!product?.id) {
          return { ok: false, reason: "invalid-product" };
        }

        if (product.status && product.status !== "Active") {
          return { ok: false, reason: "unavailable" };
        }

        const productId = String(product.id);
        const variantId = String(variant?.id ?? variant?.name ?? "default");
        const requestedQuantity = safeQuantity(quantity);
        const price = safePrice(variant?.price ?? product.price);
        const stock = getStockLimit(variant, product);

        if (variant && !variant.name) {
          return { ok: false, reason: "invalid-variant" };
        }

        if (stock === 0) {
          return { ok: false, reason: "out-of-stock" };
        }

        const existingItem = get().cartItems.find(
          (item) =>
            String(item.productId) === productId &&
            String(item.variantId) === variantId,
        );

        const nextQuantity = existingItem
          ? safeQuantity(existingItem.quantity) + requestedQuantity
          : requestedQuantity;

        if (stock !== null && nextQuantity > stock) {
          return {
            ok: false,
            reason: "insufficient-stock",
            availableStock: stock,
          };
        }

        if (nextQuantity > MAX_QUANTITY) {
          return { ok: false, reason: "max-quantity" };
        }

        if (existingItem) {
          set((state) => ({
            cartItems: state.cartItems.map((item) =>
              item.cartId === existingItem.cartId
                ? { ...item, quantity: nextQuantity }
                : item,
            ),
          }));

          return { ok: true };
        }

        set((state) => ({
          cartItems: [
            ...state.cartItems,
            {
              cartId: `${productId}-${variantId}`,
              productId,
              variantId,
              name: product.name || "Product",
              category: product.category || "",
              image: product.image || "",
              variantName: variant?.name || "Default",
              sku: variant?.sku || "",
              stock,
              price,
              quantity: requestedQuantity,
            },
          ],
        }));

        return { ok: true };
      },

      removeFromCart: (cartId) =>
        set((state) => ({
          cartItems: state.cartItems.filter((item) => item.cartId !== cartId),
        })),

      updateQuantity: (cartId, quantity) => {
        const requestedQuantity = safeQuantity(quantity);
        const item = get().cartItems.find(
          (current) => current.cartId === cartId,
        );

        if (!item) return { ok: false, reason: "item-not-found" };

        const stock = normalizeStock(item.stock);

        if (stock === 0) {
          return { ok: false, reason: "out-of-stock" };
        }

        if (stock !== null && requestedQuantity > stock) {
          return {
            ok: false,
            reason: "insufficient-stock",
            availableStock: stock,
          };
        }

        set((state) => ({
          cartItems: state.cartItems.map((current) =>
            current.cartId === cartId
              ? { ...current, quantity: requestedQuantity }
              : current,
          ),
        }));

        return { ok: true };
      },

      clearCart: () => set({ cartItems: [] }),

      getCartTotal: () =>
        get().cartItems.reduce(
          (total, item) =>
            total + safePrice(item.price) * safeQuantity(item.quantity),
          0,
        ),

      getCartCount: () =>
        get().cartItems.reduce(
          (total, item) => total + safeQuantity(item.quantity),
          0,
        ),
    }),
    {
      name: "nexora-cart",
      version: 2,

      migrate: (persistedState) => ({
        ...persistedState,
        cartItems: Array.isArray(persistedState?.cartItems)
          ? persistedState.cartItems.map((item) => ({
              ...item,
              price: safePrice(item.price),
              quantity: safeQuantity(item.quantity),
              sku: item.sku || "",
              stock: normalizeStock(item.stock),
            }))
          : [],
      }),

      merge: (persistedState, currentState) => {
        const savedItems = Array.isArray(persistedState?.cartItems)
          ? persistedState.cartItems
          : [];

        return {
          ...currentState,
          ...persistedState,
          cartItems: savedItems
            .filter((item) => item?.productId && item?.cartId)
            .map((item) => ({
              ...item,
              price: safePrice(item.price),
              quantity: safeQuantity(item.quantity),
              sku: item.sku || "",
              stock: normalizeStock(item.stock),
            })),
        };
      },
    },
  ),
);

export default useCartStore;
