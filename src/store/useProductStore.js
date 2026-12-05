import { create } from "zustand";
import { persist } from "zustand/middleware";

import initialProducts from "../data/products";

// ========================================
// Generate Unique Variant ID
// ========================================

const createVariantId = () =>
  `variant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

// ========================================
// Normalize Stock
// null = Unlimited
// 0 = Out of Stock
// number = Available Stock
// ========================================

const normalizeStock = (value) => {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const stock = Number(value);

  if (!Number.isInteger(stock) || stock < 0) {
    return null;
  }

  return stock;
};

// ========================================
// Normalize Variants
// ========================================

const normalizeVariants = (variants = [], previousVariants = []) => {
  if (!Array.isArray(variants)) return [];

  return variants.map((variant) => {
    const currentVariant = variant || {};

    const previous = previousVariants.find((item) => {
      if (
        currentVariant.id &&
        item.id &&
        String(currentVariant.id) === String(item.id)
      ) {
        return true;
      }

      if (
        currentVariant.sku?.trim() &&
        item.sku?.trim() &&
        currentVariant.sku.trim() === item.sku.trim()
      ) {
        return true;
      }

      return (
        currentVariant.name?.trim().toLowerCase() &&
        item.name?.trim().toLowerCase() &&
        currentVariant.name.trim().toLowerCase() ===
          item.name.trim().toLowerCase()
      );
    });

    return {
      ...currentVariant,

      id: currentVariant.id || previous?.id || createVariantId(),

      name: String(currentVariant.name || "").trim(),

      price: Number(currentVariant.price || 0),

      stock: normalizeStock(currentVariant.stock),

      sku: String(currentVariant.sku || "").trim(),
    };
  });
};

// ========================================
// Normalize Product
// ========================================

const normalizeProduct = (product, previousProduct = null) => {
  const safeProduct = product || {};

  const variants = normalizeVariants(
    safeProduct.variants,
    previousProduct?.variants || [],
  );

  const isVariantProduct =
    safeProduct.productType === "variant" || variants.length > 0;

  return {
    ...safeProduct,

    productType: isVariantProduct ? "variant" : "default",

    // Variant products manage stock per package.
    // Default products manage stock at product level.
    stock: isVariantProduct ? null : normalizeStock(safeProduct.stock),

    sku: String(safeProduct.sku || "").trim(),

    variants,
  };
};

// ========================================
// Normalize Initial Products
// ========================================

const defaultProducts = initialProducts.map((product, index) =>
  normalizeProduct({
    ...product,
    id: product.id || index + 1,
    status: product.status || "Active",
  }),
);

// ========================================
// Merge LocalStorage Products
// Preserve Existing User Data
// ========================================

const mergeProducts = (savedProducts) => {
  if (!Array.isArray(savedProducts)) {
    return defaultProducts;
  }

  const defaultMap = new Map(
    defaultProducts.map((product) => [String(product.id), product]),
  );

  const savedIds = new Set();

  const existingProducts = savedProducts.map((savedProduct) => {
    const id = String(savedProduct.id);

    savedIds.add(id);

    const defaultProduct = defaultMap.get(id);

    const mergedProduct = defaultProduct
      ? {
          ...defaultProduct,
          ...savedProduct,
        }
      : savedProduct;

    return normalizeProduct(mergedProduct, defaultProduct);
  });

  // Add new initial products without deleting existing saved products.
  const newProducts = defaultProducts.filter(
    (product) => !savedIds.has(String(product.id)),
  );

  return [...existingProducts, ...newProducts];
};

// ========================================
// Product Store
// ========================================

const useProductStore = create(
  persist(
    (set) => ({
      products: defaultProducts,

      // ========================================
      // Add Product
      // ========================================

      addProduct: (product) =>
        set((state) => {
          const newProduct = normalizeProduct({
            ...product,
            id: product.id || Date.now(),
            status: product.status || "Active",
          });

          return {
            products: [newProduct, ...state.products],
          };
        }),

      // ========================================
      // Update Product
      // ========================================

      updateProduct: (id, updatedData) =>
        set((state) => ({
          products: state.products.map((product) => {
            if (String(product.id) !== String(id)) {
              return product;
            }

            const updatedProduct = {
              ...product,
              ...updatedData,
            };

            return normalizeProduct(updatedProduct, product);
          }),
        })),

      // ========================================
      // Delete Product
      // ========================================

      deleteProduct: (id) =>
        set((state) => ({
          products: state.products.filter(
            (product) => String(product.id) !== String(id),
          ),
        })),

      // ========================================
      // Toggle Product Status
      // ========================================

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

    // ========================================
    // Persist Configuration
    // ========================================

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
