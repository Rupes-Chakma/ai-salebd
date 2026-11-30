import { create } from "zustand";
import { persist } from "zustand/middleware";

import initialProducts from "../data/products";

const defaultProducts = initialProducts.map((product, index) => ({
  ...product,
  id: product.id || index + 1,
  status: product.status || "Active",
}));

const mergeProducts = (savedProducts) => {
  if (!Array.isArray(savedProducts)) {
    return defaultProducts;
  }

  const defaultMap = new Map(
    defaultProducts.map((product) => [String(product.id), product]),
  );

  const savedIds = new Set();

  // Preserve existing products and their saved changes.
  const existingProducts = savedProducts.map((savedProduct) => {
    const id = String(savedProduct.id);
    savedIds.add(id);

    const defaultProduct = defaultMap.get(id);

    return defaultProduct
      ? { ...defaultProduct, ...savedProduct }
      : savedProduct;
  });

  // Add only new products that do not exist in LocalStorage.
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
            {
              ...product,
              id: Date.now(),
              status: product.status || "Active",
            },
            ...state.products,
          ],
        })),

      updateProduct: (id, updatedData) =>
        set((state) => ({
          products: state.products.map((product) =>
            String(product.id) === String(id)
              ? { ...product, ...updatedData }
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

      // Run migration once for existing LocalStorage data.
      version: 1,

      migrate: (persistedState) => ({
        ...persistedState,
        products: mergeProducts(persistedState?.products),
      }),

      merge: (persistedState, currentState) => ({
        ...currentState,
        ...persistedState,
        products: Array.isArray(persistedState?.products)
          ? persistedState.products
          : currentState.products,
      }),
    },
  ),
);

export default useProductStore;
