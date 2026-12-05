import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
import useCategoryStore from "../../store/useCategoryStore";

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
  productType: "default",
  variants: [],
};

const createSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const parseStock = (value) => {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const stock = Number(value);

  if (!Number.isInteger(stock) || stock < 0) {
    return undefined;
  }

  return stock;
};

function AddProduct() {
  const navigate = useNavigate();

  const addProduct = useProductStore((state) => state.addProduct);
  const categories = useCategoryStore((state) => state.categories);

  const safeCategories = Array.isArray(categories) ? categories : [];

  const activeCategories = safeCategories.filter(
    (category) => category.status === "Active" && category.name,
  );

  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState(initialForm);

  const inputClass =
    "mt-2 w-full rounded-xl border border-white/10 bg-[#171326] px-4 py-3 text-sm text-white outline-none transition focus:border-green-500";

  const labelClass = "text-sm font-medium text-[#AAA3C1]";

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Switch between Default Product and Variant Product
  const handleProductTypeChange = (type) => {
    setForm((prev) => ({
      ...prev,
      productType: type,
      variants:
        type === "variant"
          ? prev.variants.length
            ? prev.variants
            : [{ ...initialVariant }]
          : [],
    }));
  };

  // Update a specific variant
  const handleVariantChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((variant, i) =>
        i === index ? { ...variant, [field]: value } : variant,
      ),
    }));
  };

  // Add new package
  const addVariant = () => {
    setForm((prev) => ({
      ...prev,
      variants: [...prev.variants, { ...initialVariant }],
    }));
  };

  // Remove package
  const removeVariant = (index) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (isSaving) return;

    // Basic validation
    if (!form.name.trim() || !form.category || form.price === "") {
      toast.error("Please fill in Product Name, Category and Price");
      return;
    }

    const productPrice = Number(form.price);

    const oldPrice = form.oldPrice.trim() === "" ? null : Number(form.oldPrice);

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
      form.productType === "default" ? parseStock(form.stock.trim()) : null;

    if (productStock === undefined) {
      toast.error("Product Stock must be a non-negative whole number");
      return;
    }

    // Validate selected category
    const selectedCategory = activeCategories.find(
      (category) => category.name === form.category,
    );

    if (!selectedCategory) {
      toast.error("Please select an active category");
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

        const variantName = variant.name.trim();

        if (!variantName || variant.price === "") {
          toast.error(`Package ${index + 1}: Name and Price are required`);
          return;
        }

        const variantPrice = Number(variant.price);
        const variantStock = parseStock(variant.stock.trim());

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
          name: variantName,
          price: variantPrice,
          stock: variantStock,
          sku: variant.sku.trim(),
        });
      }
    }

    // Generate URL slug
    const slug = createSlug(form.name);

    if (!slug) {
      toast.error("Please enter a valid English product name for the URL");
      return;
    }

    // Prepare product data
    const newProduct = {
      ...form,

      name: form.name.trim(),
      category: selectedCategory.name,
      brand: form.brand.trim(),
      image: form.image.trim(),
      description: form.description.trim(),

      slug,
      price: productPrice,
      oldPrice,

      // Default product uses its own stock.
      // Variant product uses individual package stock.
      stock: productStock,

      sku: form.productType === "default" ? form.sku.trim() : "",

      variants: form.productType === "variant" ? validVariants : [],

      path: `/category/${
        selectedCategory.slug || createSlug(selectedCategory.name)
      }`,

      status: form.status,
      deliveryType: form.deliveryType,
      productType: form.productType,
    };

    try {
      setIsSaving(true);

      addProduct(newProduct);

      toast.success("Product added successfully!");

      navigate("/admin/products");
    } catch (error) {
      console.error("Add Product Error:", error);

      toast.error("Failed to add product");

      setIsSaving(false);
    }
  };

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

        <h1 className="text-2xl font-bold">Add New Product</h1>

        <p className="mt-1 text-sm text-[#AAA3C1]">
          Add a new product to your AI-SaleBD marketplace.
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

                {activeCategories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
              {activeCategories.length === 0 && (
                <p className="mt-2 text-xs text-red-400">
                  No active categories found. Please create a category first.
                </p>
              )}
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

              <div className="mt-3 flex flex-wrap items-center gap-4 rounded-xl border border-white/10 bg-[#171326] p-3">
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
                  Each package has its own price, stock and SKU.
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
                  key={index}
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
                        placeholder="Unlimited"
                        className={inputClass}
                      />
                      <span className="mt-1 block text-xs text-[#817995]">
                        Empty = Unlimited. 0 = Out of Stock.
                      </span>
                    </label>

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

        {/* Delivery & Status */}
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
        </section>

        {/* Submit */}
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
            disabled={isSaving || activeCategories.length === 0}
            className="flex items-center gap-2 rounded-xl bg-green-600 px-6 py-3 text-sm font-semibold text-white hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={18} />
            {isSaving ? "Saving..." : "Save Product"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AddProduct;
