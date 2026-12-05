import { create } from "zustand";
import { persist } from "zustand/middleware";

const MAX_QUANTITY = 99;

// Safely normalize quantity
const safeQuantity = (value) => {
  const quantity = Number(value);

  if (!Number.isFinite(quantity)) return 1;

  return Math.max(1, Math.min(MAX_QUANTITY, Math.floor(quantity)));
};

// Safely normalize price
const safePrice = (value) => {
  const price = Number(value);

  return Number.isFinite(price) && price >= 0 ? price : 0;
};

// null means unlimited stock.
// 0 means out of stock.
// Positive integer means available stock.
const normalizeStock = (value) => {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const stock = Number(value);

  return Number.isInteger(stock) && stock >= 0 ? stock : null;
};

// Important:
// If variant explicitly has stock: null,
// it means unlimited stock.
// Only fall back to product stock when
// the variant does not have its own stock property.
const getStockLimit = (variant, product) => {
  if (variant && Object.prototype.hasOwnProperty.call(variant, "stock")) {
    return normalizeStock(variant.stock);
  }

  return normalizeStock(product?.stock);
};

// Create unique cart item ID
const createCartId = (productId, variantId) => `${productId}-${variantId}`;

const useCartStore = create(
  persist(
    (set, get) => ({
      cartItems: [],

      // Add product to cart
      addToCart: (product, variant, quantity = 1) => {
        if (!product?.id) {
          return {
            ok: false,
            reason: "invalid-product",
          };
        }

        if (product.status && product.status !== "Active") {
          return {
            ok: false,
            reason: "unavailable",
          };
        }

        const productId = String(product.id);

        const variantId = String(variant?.id ?? variant?.name ?? "default");

        const cartId = createCartId(productId, variantId);

        const requestedQuantity = safeQuantity(quantity);

        const price = safePrice(variant?.price ?? product.price);

        const stock = getStockLimit(variant, product);

        // Validate variant
        if (variant && !variant.name) {
          return {
            ok: false,
            reason: "invalid-variant",
          };
        }

        // Check stock availability
        if (stock === 0) {
          return {
            ok: false,
            reason: "out-of-stock",
          };
        }

        const existingItem = get().cartItems.find(
          (item) =>
            String(item.productId) === productId &&
            String(item.variantId) === variantId,
        );

        const currentQuantity = existingItem
          ? safeQuantity(existingItem.quantity)
          : 0;

        const nextQuantity = currentQuantity + requestedQuantity;

        // Maximum cart quantity
        if (nextQuantity > MAX_QUANTITY) {
          return {
            ok: false,
            reason: "max-quantity",
          };
        }

        // Stock validation
        if (stock !== null && nextQuantity > stock) {
          return {
            ok: false,
            reason: "insufficient-stock",
            availableStock: stock,
          };
        }

        // Update existing cart item
        if (existingItem) {
          set((state) => ({
            cartItems: state.cartItems.map((item) =>
              item.cartId === existingItem.cartId
                ? {
                    ...item,
                    quantity: nextQuantity,

                    // Refresh stock and price snapshot
                    stock,
                    price,
                  }
                : item,
            ),
          }));

          return {
            ok: true,
          };
        }

        // Add new cart item
        set((state) => ({
          cartItems: [
            ...state.cartItems,
            {
              cartId,
              productId,
              variantId,

              name: product.name || "Product",
              category: product.category || "",
              image: product.image || "",

              variantName: variant?.name || "Default",

              sku: variant?.sku || product.sku || "",

              stock,
              price,
              quantity: requestedQuantity,
            },
          ],
        }));

        return {
          ok: true,
        };
      },

      // Remove cart item
      removeFromCart: (cartId) =>
        set((state) => ({
          cartItems: state.cartItems.filter((item) => item.cartId !== cartId),
        })),

      // Update cart quantity
      updateQuantity: (cartId, quantity) => {
        const requestedQuantity = safeQuantity(quantity);

        const item = get().cartItems.find(
          (current) => current.cartId === cartId,
        );

        if (!item) {
          return {
            ok: false,
            reason: "item-not-found",
          };
        }

        const stock = normalizeStock(item.stock);

        if (stock === 0) {
          return {
            ok: false,
            reason: "out-of-stock",
          };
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
              ? {
                  ...current,
                  quantity: requestedQuantity,
                }
              : current,
          ),
        }));

        return {
          ok: true,
        };
      },

      // Clear cart
      clearCart: () =>
        set({
          cartItems: [],
        }),

      // Get cart subtotal
      getCartTotal: () =>
        get().cartItems.reduce(
          (total, item) =>
            total + safePrice(item.price) * safeQuantity(item.quantity),
          0,
        ),

      // Get total cart item quantity
      getCartCount: () =>
        get().cartItems.reduce(
          (total, item) => total + safeQuantity(item.quantity),
          0,
        ),
    }),

    {
      // IMPORTANT: Keep existing LocalStorage key
      name: "nexora-cart",

      version: 2,

      // Migrate existing cart data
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

      // Safely merge persisted cart data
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
