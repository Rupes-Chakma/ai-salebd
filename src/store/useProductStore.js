import { create } from "zustand";
import { persist } from "zustand/middleware";

import initialProducts from "../data/products";

const createVariantId = () =>
  `variant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeStock = (value) => {
  if (value === "" || value === null || value === undefined) {
    return null; // Unlimited stock
  }

  const stock = Number(value);

  return Number.isInteger(stock) && stock >= 0 ? stock : null;
};

const normalizeVariants = (variants = [], previousVariants = []) => {
  if (!Array.isArray(variants)) return [];

  return variants.map((variant, index) => {
    const previous = previousVariants.find((item) => {
      if (variant.id && item.id) {
        return String(variant.id) === String(item.id);
      }

      if (variant.sku && item.sku) {
        return variant.sku.trim() === item.sku.trim();
      }

      return (
        variant.name?.trim().toLowerCase() === item.name?.trim().toLowerCase()
      );
    });

    return {
      ...variant,
      id: variant.id || previous?.id || createVariantId(),
      name: String(variant.name || "").trim(),
      price: Number(variant.price || 0),
      stock: normalizeStock(variant.stock),
      sku: String(variant.sku || "").trim(),
    };
  });
};

const normalizeProduct = (product, previousProduct = null) => ({
  ...product,
  variants: normalizeVariants(
    product.variants,
    previousProduct?.variants || [],
  ),
});

const defaultProducts = initialProducts.map((product, index) =>
  normalizeProduct({
    ...product,
    id: product.id || index + 1,
    status: product.status || "Active",
  }),
);

const mergeProducts = (savedProducts) => {
  if (!Array.isArray(savedProducts)) return defaultProducts;

  const defaultMap = new Map(
    defaultProducts.map((product) => [String(product.id), product]),
  );

  const savedIds = new Set();

  const existingProducts = savedProducts.map((savedProduct) => {
    const id = String(savedProduct.id);
    savedIds.add(id);

    const defaultProduct = defaultMap.get(id);

    return normalizeProduct(
      defaultProduct ? { ...defaultProduct, ...savedProduct } : savedProduct,
      defaultProduct,
    );
  });

  const newProducts = defaultProducts.filter(
    (product) => !savedIds.has(String(product.id)),
  );

  return [...existingProducts, ...newProducts];
};

const useProductStore = create(
  persist(
    (set) => ({
      products: defaultProducts,

      addProduct: (product) =>
        set((state) => ({
          products: [
            normalizeProduct({
              ...product,
              id: product.id || Date.now(),
              status: product.status || "Active",
            }),
            ...state.products,
          ],
        })),

      updateProduct: (id, updatedData) =>
        set((state) => ({
          products: state.products.map((product) =>
            String(product.id) === String(id)
              ? normalizeProduct({ ...product, ...updatedData }, product)
              : product,
          ),
        })),

      deleteProduct: (id) =>
        set((state) => ({
          products: state.products.filter(
            (product) => String(product.id) !== String(id),
          ),
        })),

      toggleProductStatus: (id) =>
        set((state) => ({
          products: state.products.map((product) =>
            String(product.id) === String(id)
              ? {
                  ...product,
                  status: product.status === "Active" ? "Inactive" : "Active",
                }
              : product,
          ),
        })),
    }),
    {
      name: "nexora-products",
      version: 2,

      migrate: (persistedState) => ({
        ...persistedState,
        products: mergeProducts(persistedState?.products),
      }),

      merge: (persistedState, currentState) => ({
        ...currentState,
        ...persistedState,
        products: mergeProducts(persistedState?.products),
      }),
    },
  ),
);

export default useProductStore;
