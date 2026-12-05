import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Plus,
  Trash2,
  ArrowLeft,
  Save,
  Image as ImageIcon,
  Package,
  Layers,
} from "lucide-react";
import toast from "react-hot-toast";

import useProductStore from "../../store/useProductStore";

const initialVariant = {
  name: "",
  price: "",
  stock: "",
  sku: "",
};

const initialForm = {
  name: "",
  category: "",
  brand: "",
  image: "",
  description: "",
  price: "",
  oldPrice: "",
  stock: "",
  sku: "",
  badge: "",
  status: "Active",
  deliveryType: "Manual",
  showOnSlider: false,
  productType: "default",
  variants: [],
};

const getCategoryName = (category) => {
  if (typeof category === "string") return category;
  return category?.name || category?.title || "";
};

const createSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const getStockInputValue = (stock) => {
  if (stock === null || stock === undefined || stock === "") {
    return "";
  }

  return stock;
};

const parseStock = (value) => {
  const normalizedValue = String(value ?? "").trim();

  if (normalizedValue === "") {
    return null;
  }

  const stock = Number(normalizedValue);

  if (!Number.isInteger(stock) || stock < 0) {
    return undefined;
  }

  return stock;
};

function EditProduct() {
  const navigate = useNavigate();
  const { id } = useParams();

  const products = useProductStore((state) => state.products);
  const updateProduct = useProductStore((state) => state.updateProduct);

  const safeProducts = Array.isArray(products) ? products : [];

  const product = safeProducts.find((item) => String(item.id) === String(id));

  const [form, setForm] = useState(initialForm);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load existing product information
  useEffect(() => {
    if (!product) return;

    setIsLoaded(false);

    const existingVariants = Array.isArray(product.variants)
      ? product.variants
      : [];

    // Support old products without productType
    const productType =
      product.productType === "variant" ||
      (!product.productType && existingVariants.length > 0)
        ? "variant"
        : "default";

    setForm({
      name: product.name || "",
      category: getCategoryName(product.category),
      brand: product.brand || "",
      image: product.image || "",
      description: product.description || "",
      price: product.price ?? "",
      oldPrice: product.oldPrice ?? "",

      // Variant products do not use product-level stock
      stock: productType === "default" ? getStockInputValue(product.stock) : "",

      sku: product.sku || "",
      badge: product.badge || "",
      status: product.status || "Active",
      deliveryType: product.deliveryType || "Manual",

      showOnSlider:
        product.showOnSlider === true ||
        product.showOnSlider === "true" ||
        product.showOnSlider === 1,

      productType,

      variants:
        productType === "variant"
          ? existingVariants.length > 0
            ? existingVariants.map((variant) => ({
                ...variant,
                name: variant.name || "",
                price: variant.price ?? "",
                stock: getStockInputValue(variant.stock),
                sku: variant.sku || "",
              }))
            : [{ ...initialVariant }]
          : [],
    });

    setIsLoaded(true);
  }, [product]);

  // General input change
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Switch product type
  const handleProductTypeChange = (type) => {
    if (type !== "default" && type !== "variant") return;

    setForm((prev) => ({
      ...prev,
      productType: type,

      // Variant products use independent package stock
      stock: type === "variant" ? "" : prev.stock,

      variants:
        type === "variant"
          ? prev.variants.length > 0
            ? prev.variants
            : [{ ...initialVariant }]
          : [],
    }));
  };

  // Update variant
  const handleVariantChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((variant, i) =>
        i === index
          ? {
              ...variant,
              [field]: value,
            }
          : variant,
      ),
    }));
  };

  // Add variant
  const addVariant = () => {
    setForm((prev) => ({
      ...prev,
      variants: [...prev.variants, { ...initialVariant }],
    }));
  };

  // Remove variant
  const removeVariant = (index) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }));
  };

  // Submit product
  const handleSubmit = (event) => {
    event.preventDefault();

    if (isSaving) return;

    // Basic validation
    if (
      !form.name.trim() ||
      !form.category.trim() ||
      String(form.price).trim() === ""
    ) {
      toast.error("Please fill in Product Name, Category and Price");
      return;
    }

    const productPrice = Number(form.price);

    const oldPrice =
      String(form.oldPrice).trim() === "" ? null : Number(form.oldPrice);

    if (!Number.isFinite(productPrice) || productPrice < 0) {
      toast.error("Please enter a valid Product Price");
      return;
    }

    if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0)) {
      toast.error("Please enter a valid Old Price");
      return;
    }

    // Validate default product stock
    const productStock =
      form.productType === "default" ? parseStock(form.stock) : null;

    if (form.productType === "default" && productStock === undefined) {
      toast.error("Product Stock must be a non-negative whole number");
      return;
    }

    // Validate variants
    const validVariants = [];

    if (form.productType === "variant") {
      if (form.variants.length === 0) {
        toast.error("Please add at least one package");
        return;
      }

      for (let index = 0; index < form.variants.length; index += 1) {
        const variant = form.variants[index];

        const variantName = String(variant.name || "").trim();
        const variantPriceValue = String(variant.price ?? "").trim();

        if (!variantName || variantPriceValue === "") {
          toast.error(
            `Package ${index + 1}: Package Name and Price are required`,
          );
          return;
        }

        const variantPrice = Number(variantPriceValue);
        const variantStock = parseStock(variant.stock);

        if (!Number.isFinite(variantPrice) || variantPrice < 0) {
          toast.error(`Package ${index + 1}: Invalid price`);
          return;
        }

        if (variantStock === undefined) {
          toast.error(
            `Package ${index + 1}: Stock must be a non-negative whole number`,
          );
          return;
        }

        validVariants.push({
          ...variant,
          name: variantName,
          price: variantPrice,

          // null means unlimited, 0 means out of stock
          stock: variantStock,

          sku: String(variant.sku || "").trim(),
        });
      }
    }

    const name = form.name.trim();

    const slug = createSlug(name) || product.slug || String(product.id);

    // Prepare updated product data
    const updatedData = {
      ...form,

      name,
      category: form.category.trim(),
      brand: form.brand.trim(),
      image: form.image.trim(),
      description: form.description.trim(),

      slug,
      price: productPrice,
      oldPrice,

      // Default product has its own stock.
      // Variant product always has null product-level stock.
      stock: form.productType === "default" ? productStock : null,

      // SKU is stored at product level only for default products
      sku: form.productType === "default" ? form.sku.trim() : "",

      // Each package maintains its own stock
      variants: form.productType === "variant" ? validVariants : [],

      productType: form.productType,

      path: product.path || `/category/${slug}`,

      status: form.status,
      deliveryType: form.deliveryType,

      showOnSlider: Boolean(form.showOnSlider),
    };

    try {
      setIsSaving(true);

      updateProduct(product.id, updatedData);

      toast.success("Product updated successfully!");

      navigate("/admin/products");
    } catch (error) {
      console.error("Product update error:", error);

      toast.error("Failed to update product");

      setIsSaving(false);
    }
  };

  const inputClass =
    "mt-2 w-full rounded-xl border border-white/10 bg-[#171326] px-4 py-3 text-sm text-white outline-none transition focus:border-green-500";

  const labelClass = "text-sm font-medium text-[#AAA3C1]";

  // Product not found
  if (!product) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#211B3B] p-10 text-center">
        <h2 className="text-xl font-bold">Product Not Found</h2>

        <p className="mt-2 text-sm text-[#AAA3C1]">
          This product may have been deleted or the product ID is invalid.
        </p>

        <button
          type="button"
          onClick={() => navigate("/admin/products")}
          className="mt-5 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold transition hover:bg-green-500"
        >
          Back to Products
        </button>
      </div>
    );
  }

  // Loading state
  if (!isLoaded) {
    return (
      <div className="p-10 text-center text-[#AAA3C1]">
        Loading product information...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <button
          type="button"
          onClick={() => navigate("/admin/products")}
          className="mb-3 flex items-center gap-2 text-sm text-[#AAA3C1] hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Products
        </button>

        <h1 className="text-2xl font-bold">Edit Product</h1>

        <p className="mt-1 text-sm text-[#AAA3C1]">
          Update product information in your AI-SaleBD marketplace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <section className="rounded-2xl border border-white/10 bg-[#211B3B] p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold">Basic Information</h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className={labelClass}>
              Product Name *
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Poe Premium"
                className={inputClass}
                required
              />
            </label>

            <label className={labelClass}>
              Category *
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className={inputClass}
                required
              >
                <option value="">Select Category</option>
                <option value="AI Tools">AI Tools</option>
                <option value="Subscriptions">Subscriptions</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Software">Software</option>
                <option value="Gift Cards">Gift Cards</option>
                <option value="Gaming">Gaming</option>
                <option value="Gaming Subscriptions">
                  Gaming Subscriptions
                </option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label className={labelClass}>
              Brand
              <input
                name="brand"
                value={form.brand}
                onChange={handleChange}
                placeholder="e.g. OpenAI"
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Product Image URL
              <input
                name="image"
                value={form.image}
                onChange={handleChange}
                placeholder="/images/products/product.png"
                className={inputClass}
              />
              <span className="mt-2 block text-xs text-[#817995]">
                Enter a local image path or a complete image URL.
              </span>
            </label>
          </div>

          <label className={`${labelClass} mt-5 block`}>
            Product Description
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              placeholder="Write product details..."
              className={inputClass}
            />
          </label>

          {/* Image Preview */}
          {form.image.trim() ? (
            <div className="mt-5">
              <p className={labelClass}>Image Preview</p>

              <div className="mt-3 flex items-center gap-4 rounded-xl border border-white/10 bg-[#171326] p-3">
                <img
                  key={form.image}
                  src={form.image}
                  alt={form.name || "Product preview"}
                  className="h-28 w-28 rounded-xl border border-white/10 object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                  onLoad={(event) => {
                    event.currentTarget.style.display = "block";
                  }}
                />

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">
                    {form.name || "Product Image"}
                  </p>

                  <p className="mt-1 break-all text-xs text-[#AAA3C1]">
                    {form.image}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex items-center gap-2 text-sm text-[#AAA3C1]">
              <ImageIcon size={18} />
              No product image selected.
            </div>
          )}
        </section>

        {/* Product Type */}
        <section className="rounded-2xl border border-white/10 bg-[#211B3B] p-5 sm:p-6">
          <h2 className="mb-2 text-lg font-semibold">Product Package Type</h2>

          <p className="mb-5 text-sm text-[#AAA3C1]">
            Choose whether this product has one default package or multiple
            packages.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Default Product */}
            <button
              type="button"
              onClick={() => handleProductTypeChange("default")}
              className={`rounded-xl border p-4 text-left transition ${
                form.productType === "default"
                  ? "border-green-500 bg-green-500/10"
                  : "border-white/10 bg-[#171326] hover:border-white/20"
              }`}
            >
              <Package
                size={23}
                className={
                  form.productType === "default"
                    ? "text-green-400"
                    : "text-[#AAA3C1]"
                }
              />

              <p className="mt-3 font-semibold text-white">Default Product</p>

              <p className="mt-1 text-xs text-[#AAA3C1]">
                One package with a single price, stock and SKU.
              </p>

              <p className="mt-3 text-xs font-medium text-green-400">
                {form.productType === "default" ? "Selected" : "Select"}
              </p>
            </button>

            {/* Variant Product */}
            <button
              type="button"
              onClick={() => handleProductTypeChange("variant")}
              className={`rounded-xl border p-4 text-left transition ${
                form.productType === "variant"
                  ? "border-green-500 bg-green-500/10"
                  : "border-white/10 bg-[#171326] hover:border-white/20"
              }`}
            >
              <Layers
                size={23}
                className={
                  form.productType === "variant"
                    ? "text-green-400"
                    : "text-[#AAA3C1]"
                }
              />

              <p className="mt-3 font-semibold text-white">Multiple Packages</p>

              <p className="mt-1 text-xs text-[#AAA3C1]">
                Add packages with different prices, stock and SKUs.
              </p>

              <p className="mt-3 text-xs font-medium text-green-400">
                {form.productType === "variant" ? "Selected" : "Select"}
              </p>
            </button>
          </div>
        </section>

        {/* Pricing */}
        <section className="rounded-2xl border border-white/10 bg-[#211B3B] p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold">
            {form.productType === "variant"
              ? "Base Pricing"
              : "Product Pricing"}
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className={labelClass}>
              Regular Price (৳) *
              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                placeholder="500"
                className={inputClass}
                required
              />
              <span className="mt-2 block text-xs text-[#817995]">
                {form.productType === "variant"
                  ? "Base/fallback price. Individual package prices are set below."
                  : "The selling price of this default package."}
              </span>
            </label>

            <label className={labelClass}>
              Old Price (৳)
              <input
                name="oldPrice"
                type="number"
                min="0"
                step="0.01"
                value={form.oldPrice}
                onChange={handleChange}
                placeholder="600"
                className={inputClass}
              />
            </label>
          </div>

          {/* Default Product Stock */}
          {form.productType === "default" && (
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className={labelClass}>
                Stock
                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={handleChange}
                  placeholder="Leave empty for unlimited"
                  className={inputClass}
                />
                <span className="mt-2 block text-xs text-[#817995]">
                  Empty = Unlimited. Enter 0 = Out of Stock.
                </span>
              </label>

              <label className={labelClass}>
                SKU
                <input
                  name="sku"
                  value={form.sku}
                  onChange={handleChange}
                  placeholder="AIS-POE-001"
                  className={inputClass}
                />
              </label>
            </div>
          )}

          {/* Product Badge */}
          <label className={`${labelClass} mt-5 block`}>
            Product Badge
            <select
              name="badge"
              value={form.badge}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">No Badge</option>
              <option value="Popular">Popular</option>
              <option value="Featured">Featured</option>
              <option value="New">New</option>
              <option value="Special">Special</option>
            </select>
          </label>
        </section>

        {/* Variants */}
        {form.productType === "variant" && (
          <section className="rounded-2xl border border-white/10 bg-[#211B3B] p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Packages / Variants</h2>

                <p className="mt-1 text-xs text-[#AAA3C1]">
                  Manage each package's price, stock and SKU separately.
                </p>
              </div>

              <button
                type="button"
                onClick={addVariant}
                className="flex items-center gap-2 rounded-lg bg-green-500/15 px-3 py-2 text-sm text-green-400 hover:bg-green-500/25"
              >
                <Plus size={17} />
                Add Package
              </button>
            </div>

            <div className="space-y-4">
              {form.variants.map((variant, index) => (
                <div
                  key={variant.id || index}
                  className="rounded-xl border border-white/10 bg-[#171326] p-4"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-semibold">Package {index + 1}</p>

                    {form.variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeVariant(index)}
                        className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"
                        aria-label={`Remove package ${index + 1}`}
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {/* Package Name */}
                    <label className={labelClass}>
                      Package Name *
                      <input
                        value={variant.name}
                        onChange={(event) =>
                          handleVariantChange(index, "name", event.target.value)
                        }
                        placeholder="1 Month"
                        className={inputClass}
                        required
                      />
                    </label>

                    {/* Package Price */}
                    <label className={labelClass}>
                      Price (৳) *
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={variant.price}
                        onChange={(event) =>
                          handleVariantChange(
                            index,
                            "price",
                            event.target.value,
                          )
                        }
                        placeholder="350"
                        className={inputClass}
                        required
                      />
                    </label>

                    {/* Package Stock */}
                    <label className={labelClass}>
                      Stock
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={variant.stock}
                        onChange={(event) =>
                          handleVariantChange(
                            index,
                            "stock",
                            event.target.value,
                          )
                        }
                        placeholder="Leave empty for unlimited"
                        className={inputClass}
                      />
                      <span className="mt-1 block text-xs text-[#817995]">
                        Empty = Unlimited. 0 = Out of Stock.
                      </span>
                    </label>

                    {/* Package SKU */}
                    <label className={labelClass}>
                      SKU
                      <input
                        value={variant.sku}
                        onChange={(event) =>
                          handleVariantChange(index, "sku", event.target.value)
                        }
                        placeholder="AIS-001"
                        className={inputClass}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Delivery & Product Status */}
        <section className="rounded-2xl border border-white/10 bg-[#211B3B] p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold">
            Delivery & Product Status
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className={labelClass}>
              Delivery Type
              <select
                name="deliveryType"
                value={form.deliveryType}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="Manual">Manual Delivery</option>
                <option value="Automatic">Automatic Delivery</option>
                <option value="Custom">Custom Delivery</option>
              </select>
            </label>

            <label className={labelClass}>
              Product Status
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>
          </div>

          {/* Homepage Slider */}
          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-[#171326] p-4">
            <input
              type="checkbox"
              checked={form.showOnSlider}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  showOnSlider: event.target.checked,
                }))
              }
              className="mt-1 h-4 w-4 accent-green-500"
            />

            <span>
              <span className="block text-sm font-semibold text-white">
                Show on Homepage Slider
              </span>

              <span className="mt-1 block text-xs leading-5 text-[#AAA3C1]">
                Display this product in the homepage hero banner. Only active
                products selected for the slider will be displayed.
              </span>
            </span>
          </label>
        </section>

        {/* Actions */}
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate("/admin/products")}
            className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-[#AAA3C1] hover:bg-white/5"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 rounded-xl bg-green-600 px-6 py-3 text-sm font-semibold transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save size={18} />
            {isSaving ? "Updating..." : "Update Product"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditProduct;
