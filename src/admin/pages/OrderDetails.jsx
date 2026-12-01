import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Mail,
  Package,
  CreditCard,
  CalendarDays,
  Save,
  CheckCircle2,
  AlertCircle,
  Truck,
  Hash,
  Warehouse,
  MinusCircle,
  MessageCircle,
  Ban,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import useProductStore from "../../store/useProductStore";

const ORDER_KEY = "nexora-orders";

const orderStatuses = [
  "Pending",
  "Confirmed",
  "Processing",
  "Completed",
  "Cancelled",
];

const paymentStatuses = ["Not Paid", "Pending", "Paid", "Verified", "Rejected"];
const deliveryMethods = ["Not Selected", "WhatsApp", "Email", "Both"];
const deliveryStatuses = ["Pending", "Delivered", "Cancelled"];

const formatPrice = (amount) =>
  `৳${Number(amount || 0).toLocaleString("en-BD")}`;

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const readOrders = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(ORDER_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const saveOrders = (orders) => {
  localStorage.setItem(ORDER_KEY, JSON.stringify(orders));
};

const normalize = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

const normalizeOrderStatus = (status) =>
  status === "Pending Verification" ? "Pending" : status || "Pending";

const getVariantIndex = (product, item) => {
  if (!Array.isArray(product?.variants) || !product.variants.length) {
    return -1;
  }

  return product.variants.findIndex((variant) => {
    const variantId = String(variant.id ?? variant.name ?? "default");
    const itemVariantId = String(
      item.variantId ?? item.variantName ?? "default",
    );

    return (
      variantId === itemVariantId ||
      normalize(variant.name) === normalize(item.variantName)
    );
  });
};

// Blank stock means Unlimited.
const isUnlimitedStock = (stock) =>
  stock === undefined || stock === null || String(stock).trim() === "";

const getStockValue = (stock) => {
  if (isUnlimitedStock(stock)) return null;

  const value = Number(stock);
  return Number.isFinite(value) && value >= 0 ? value : NaN;
};

function DetailCard({ title, icon: Icon, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#211B3B]">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-[#B99AFF]">
          <Icon size={19} />
        </div>
        <h2 className="font-bold text-white">{title}</h2>
      </div>
      <div className="space-y-4 p-5">{children}</div>
    </section>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
      <span className="text-sm text-[#AAA3C1]">{label}</span>
      <span className="break-all text-sm font-medium text-white sm:text-right">
        {value || "Not provided"}
      </span>
    </div>
  );
}

function StatusSelect({ label, value, options, onChange, disabled = false }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-[#AAA3C1]">
        {label}
      </label>

      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-[#171329] px-4 py-3 text-sm text-white outline-none focus:border-[#8B5CF6] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function OrderDetails() {
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [formData, setFormData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deducting, setDeducting] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const products = useProductStore((state) => state.products);

  useEffect(() => {
    const foundOrder = readOrders().find(
      (item) => String(item.orderId) === String(orderId),
    );

    if (!foundOrder) {
      setOrder(null);
      setFormData(null);
      return;
    }

    setOrder(foundOrder);

    setFormData({
      status: normalizeOrderStatus(foundOrder.status),
      paymentStatus: foundOrder.paymentStatus || "Not Paid",
      deliveryMethod: foundOrder.deliveryMethod || "Not Selected",
      deliveryStatus: foundOrder.deliveryStatus || "Pending",
    });
  }, [orderId]);

  const stockPreview = useMemo(() => {
    if (!order || !Array.isArray(order.items)) return [];

    return order.items.map((item) => {
      const product = products.find(
        (p) => String(p.id) === String(item.productId),
      );

      const quantity = Math.max(1, Number(item.quantity || 1));

      if (!product) {
        return {
          name: item.name || "Unknown Product",
          quantity,
          issue: "Product not found",
        };
      }

      const variantIndex = getVariantIndex(product, item);

      if (Array.isArray(product.variants) && product.variants.length) {
        if (variantIndex < 0) {
          return {
            name: item.name || product.name,
            quantity,
            issue: "Variant not found",
          };
        }

        const variant = product.variants[variantIndex];
        const stock = getStockValue(variant.stock);

        if (stock === null) {
          return {
            name: product.name,
            variantName: variant.name,
            quantity,
            stock: "Unlimited",
            unlimited: true,
            available: true,
            issue: "",
          };
        }

        return {
          name: product.name,
          variantName: variant.name,
          quantity,
          stock: Number.isNaN(stock) ? "Invalid" : stock,
          available: Number.isFinite(stock) && stock >= quantity,
          issue: Number.isNaN(stock)
            ? "Invalid stock value"
            : stock < quantity
              ? "Insufficient stock"
              : "",
        };
      }

      const stock = getStockValue(product.stock);

      if (stock === null) {
        return {
          name: product.name,
          quantity,
          stock: "Unlimited",
          unlimited: true,
          available: true,
          issue: "",
        };
      }

      return {
        name: product.name,
        quantity,
        stock: Number.isNaN(stock) ? "Invalid" : stock,
        available: Number.isFinite(stock) && stock >= quantity,
        issue: Number.isNaN(stock)
          ? "Invalid stock value"
          : stock < quantity
            ? "Insufficient stock"
            : "",
      };
    });
  }, [order, products]);

  const stockIssues = stockPreview.filter((item) => item.issue);

  const canAdminCancel = Boolean(
    order &&
    ["Pending", "Pending Verification", "Confirmed", "Processing"].includes(
      order.status || "Pending",
    ) &&
    !order.stockDeducted,
  );

  const handleSave = () => {
    if (!order || !formData || saving) return;

    const currentStatus = normalizeOrderStatus(order.status);

    // A cancelled order cannot be reopened through the normal status form.
    if (currentStatus === "Cancelled" && formData.status !== "Cancelled") {
      toast.error("Cancelled Order আবার চালু করা যাবে না।");
      return;
    }

    // Cancellation must use the dedicated confirmation action.
    if (currentStatus !== "Cancelled" && formData.status === "Cancelled") {
      toast.error("Order Cancel করতে Cancel Order Button ব্যবহার করুন।");
      return;
    }

    if (
      formData.status === "Confirmed" &&
      formData.paymentStatus !== "Verified"
    ) {
      toast.error("অর্ডার Confirm করার আগে Payment Verify করুন।");
      return;
    }

    if (
      formData.deliveryStatus === "Delivered" &&
      formData.deliveryMethod === "Not Selected"
    ) {
      toast.error("প্রথমে Delivery Method নির্বাচন করুন।");
      return;
    }

    if (
      formData.deliveryStatus === "Delivered" &&
      formData.paymentStatus !== "Verified"
    ) {
      toast.error("Payment Verify না করে Delivered করা যাবে না।");
      return;
    }

    if (
      formData.status === "Completed" &&
      formData.deliveryStatus !== "Delivered"
    ) {
      toast.error("Completed করার আগে Delivery Status Delivered করুন।");
      return;
    }

    if (formData.status === "Completed" && !order.stockDeducted) {
      toast.error("Completed করার আগে Manual Stock Deduction করুন।");
      return;
    }

    setSaving(true);

    try {
      const now = new Date().toISOString();

      const updatedOrder = {
        ...order,
        ...formData,
        paymentVerifiedAt:
          formData.paymentStatus === "Verified"
            ? order.paymentVerifiedAt || now
            : order.paymentVerifiedAt || "",
        deliveredAt:
          formData.deliveryStatus === "Delivered"
            ? order.deliveredAt || now
            : "",
        updatedAt: now,
      };

      const allOrders = readOrders();

      const updatedOrders = allOrders.map((item) =>
        String(item.orderId) === String(orderId) ? updatedOrder : item,
      );

      saveOrders(updatedOrders);

      setOrder(updatedOrder);
      setFormData({
        status: updatedOrder.status,
        paymentStatus: updatedOrder.paymentStatus,
        deliveryMethod: updatedOrder.deliveryMethod,
        deliveryStatus: updatedOrder.deliveryStatus,
      });

      toast.success("Order successfully updated!");
    } catch (error) {
      console.error(error);
      toast.error("Order update করা যায়নি।");
    } finally {
      setSaving(false);
    }
  };

  const handleAdminCancel = () => {
    if (!order || cancelling) return;

    const currentStatus = normalizeOrderStatus(order.status);

    if (!["Pending", "Confirmed", "Processing"].includes(currentStatus)) {
      toast.error("এই Order আর Cancel করা যাবে না।");
      return;
    }

    if (order.stockDeducted) {
      toast.error(
        "এই Order-এর Stock ইতোমধ্যে Deduct হয়েছে। আগে Stock Restore করতে হবে।",
      );
      return;
    }

    setCancelling(true);

    try {
      // Read the latest order before changing its status.
      const allOrders = readOrders();

      const latestOrder = allOrders.find(
        (item) => String(item.orderId) === String(orderId),
      );

      if (!latestOrder) {
        throw new Error("Order পাওয়া যায়নি।");
      }

      const latestStatus = normalizeOrderStatus(latestOrder.status);

      if (!["Pending", "Confirmed", "Processing"].includes(latestStatus)) {
        throw new Error("এই Order আর Cancel করা যাবে না।");
      }

      if (latestOrder.stockDeducted) {
        throw new Error("Stock Deduct করা হয়েছে। আগে Stock Restore করতে হবে।");
      }

      const now = new Date().toISOString();

      const updatedOrder = {
        ...latestOrder,
        status: "Cancelled",
        deliveryStatus: "Cancelled",
        cancelledAt: now,
        cancelledBy: "Admin",
        cancellationReason: "Cancelled by Admin",
        updatedAt: now,
      };

      const updatedOrders = allOrders.map((item) =>
        String(item.orderId) === String(orderId) ? updatedOrder : item,
      );

      saveOrders(updatedOrders);

      setOrder(updatedOrder);
      setFormData({
        status: "Cancelled",
        paymentStatus: updatedOrder.paymentStatus || "Not Paid",
        deliveryMethod: updatedOrder.deliveryMethod || "Not Selected",
        deliveryStatus: "Cancelled",
      });

      setShowCancelModal(false);
      toast.success("Order cancelled successfully!");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Order cancel করা যায়নি।");
    } finally {
      setCancelling(false);
    }
  };

  const handleStockDeduction = () => {
    if (!order || deducting) return;

    if (order.stockDeducted) {
      toast.error("এই Order-এর Stock আগেই কমানো হয়েছে।");
      return;
    }

    if (normalizeOrderStatus(order.status) !== "Confirmed") {
      toast.error("প্রথমে Order Confirm করুন।");
      return;
    }

    if (order.paymentStatus !== "Verified") {
      toast.error("প্রথমে Payment Verify করুন।");
      return;
    }

    if (!Array.isArray(order.items) || !order.items.length) {
      toast.error("এই Order-এ কোনো Product পাওয়া যায়নি।");
      return;
    }

    if (stockIssues.length > 0) {
      toast.error("Stock বা Product সংক্রান্ত সমস্যা আছে।");
      return;
    }

    const confirmed = window.confirm(
      "আপনি কি নিশ্চিত? এই Order-এর Product Stock কমানো হবে। এই কাজ Undo করা যাবে না।",
    );

    if (!confirmed) return;

    setDeducting(true);

    try {
      const latestProducts = useProductStore.getState().products;
      const updateProduct = useProductStore.getState().updateProduct;

      // Group all changes by product to prevent one variant update
      // from overwriting another variant update of the same product.
      const productChanges = new Map();

      for (const item of order.items) {
        const product = latestProducts.find(
          (p) => String(p.id) === String(item.productId),
        );

        if (!product) {
          throw new Error(`Product পাওয়া যায়নি: ${item.name}`);
        }

        const quantity = Math.max(1, Number(item.quantity || 1));

        if (!productChanges.has(String(product.id))) {
          productChanges.set(String(product.id), {
            id: product.id,
            data: {},
            variants: Array.isArray(product.variants)
              ? product.variants.map((variant) => ({ ...variant }))
              : null,
            stock: product.stock,
          });
        }

        const change = productChanges.get(String(product.id));

        if (Array.isArray(product.variants) && product.variants.length) {
          const variantIndex = getVariantIndex(product, item);

          if (variantIndex < 0) {
            throw new Error(`Variant পাওয়া যায়নি: ${item.variantName}`);
          }

          const variant = change.variants[variantIndex];

          // Unlimited variant stock does not need to be reduced.
          if (isUnlimitedStock(variant.stock)) continue;

          const currentStock = Number(variant.stock);

          if (!Number.isFinite(currentStock) || currentStock < quantity) {
            throw new Error(`Insufficient stock: ${product.name}`);
          }

          change.variants[variantIndex] = {
            ...variant,
            stock: currentStock - quantity,
          };

          change.data.variants = change.variants;
        } else {
          // Unlimited product stock does not need to be reduced.
          if (isUnlimitedStock(change.stock)) continue;

          const currentStock = Number(change.stock);

          if (!Number.isFinite(currentStock) || currentStock < quantity) {
            throw new Error(`Insufficient stock: ${product.name}`);
          }

          change.stock = currentStock - quantity;
          change.data.stock = change.stock;
        }
      }

      // Update each product once.
      for (const change of productChanges.values()) {
        if (Object.keys(change.data).length > 0) {
          updateProduct(change.id, change.data);
        }
      }

      const now = new Date().toISOString();

      const updatedOrder = {
        ...order,
        stockDeducted: true,
        stockDeductedAt: now,
        updatedAt: now,
      };

      const allOrders = readOrders();

      const updatedOrders = allOrders.map((item) =>
        String(item.orderId) === String(orderId) ? updatedOrder : item,
      );

      saveOrders(updatedOrders);
      setOrder(updatedOrder);

      toast.success("Product Stock successfully deducted!");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Stock update করা যায়নি।");
    } finally {
      setDeducting(false);
    }
  };

  if (!order || !formData) {
    return (
      <div className="space-y-5">
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#B99AFF]"
        >
          <ArrowLeft size={17} />
          Back to Orders
        </Link>

        <div className="rounded-2xl border border-white/10 bg-[#211B3B] px-5 py-16 text-center">
          <AlertCircle size={42} className="mx-auto mb-3 text-yellow-400" />
          <h2 className="text-lg font-bold text-white">Order Not Found</h2>
          <p className="mt-2 text-sm text-[#AAA3C1]">
            এই Order ID-এর কোনো অর্ডার পাওয়া যায়নি।
          </p>
        </div>
      </div>
    );
  }

  const isCancelled = normalizeOrderStatus(order.status) === "Cancelled";
  const whatsappNumber = String(order.phone || "").replace(/\D/g, "");

  const whatsappMessage = encodeURIComponent(
    `Hello ${order.customerName || ""}, regarding your order ${order.orderId}. Thank you for shopping with AI-SaleBD.`,
  );

  return (
    <div className="space-y-6">
      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#211B3B] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                <Ban size={24} />
              </div>

              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                disabled={cancelling}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/10 disabled:opacity-50"
                aria-label="Close cancellation dialog"
              >
                <X size={20} />
              </button>
            </div>

            <h2 className="mt-5 text-xl font-bold text-white">
              Cancel This Order?
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#AAA3C1]">
              আপনি কি নিশ্চিতভাবে এই Order Cancel করতে চান? Cancel করলে Order
              Status পরিবর্তন হবে এবং Customer-এর My Orders-এ Cancelled দেখাবে।
            </p>

            <div className="mt-4 break-all rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-xs font-semibold text-red-400">
              Order ID: {order.orderId}
            </div>

            <p className="mt-3 text-xs leading-5 text-[#AAA3C1]">
              Payment Status স্বয়ংক্রিয়ভাবে পরিবর্তন হবে না। Refund বা Payment
              Adjustment প্রয়োজন হলে আলাদাভাবে করতে হবে।
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                disabled={cancelling}
                className="flex-1 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/5 disabled:opacity-50"
              >
                Go Back
              </button>

              <button
                type="button"
                onClick={handleAdminCancel}
                disabled={cancelling}
                className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {cancelling ? "Cancelling..." : "Yes, Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/admin/orders"
            className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-[#B99AFF] hover:text-white"
          >
            <ArrowLeft size={17} />
            Back to Orders
          </Link>

          <h1 className="text-2xl font-extrabold text-white">Order Details</h1>

          <p className="mt-1 break-all text-sm text-[#AAA3C1]">
            Order ID: {order.orderId}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {canAdminCancel && (
            <button
              type="button"
              onClick={() => setShowCancelModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-bold text-red-400 transition hover:bg-red-500/20"
            >
              <Ban size={17} />
              Cancel Order
            </button>
          )}

          {!isCancelled && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6D5DFB] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              <Save size={17} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          )}
        </div>
      </div>

      {/* Cancelled Notice */}
      {isCancelled && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-4">
          <div className="flex items-center gap-2 text-red-400">
            <Ban size={19} />
            <p className="font-bold">This Order Has Been Cancelled</p>
          </div>

          <p className="mt-2 text-xs text-[#AAA3C1]">
            Cancelled At: {formatDate(order.cancelledAt)}
          </p>

          {order.cancelledBy && (
            <p className="mt-1 text-xs text-[#AAA3C1]">
              Cancelled By: {order.cancelledBy}
            </p>
          )}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Order Total",
            value: formatPrice(order.total),
            icon: Package,
          },
          {
            label: "Payment Method",
            value: order.paymentMethod || "Not selected",
            icon: CreditCard,
          },
          {
            label: "Order Date",
            value: formatDate(order.createdAt),
            icon: CalendarDays,
          },
          {
            label: "Delivery Method",
            value: formData.deliveryMethod,
            icon: Truck,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-white/10 bg-[#211B3B] p-5"
            >
              <div className="flex items-center gap-2 text-[#AAA3C1]">
                <Icon size={17} />
                <span className="text-xs">{item.label}</span>
              </div>

              <p className="mt-3 break-words text-lg font-bold text-white">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Customer Information */}
        <DetailCard title="Customer Information" icon={User}>
          <InfoRow label="Customer Name" value={order.customerName} />
          <InfoRow label="Phone Number" value={order.phone} />
          <InfoRow label="Email Address" value={order.email} />
          <InfoRow label="Delivery Address" value={order.deliveryAddress} />

          <div className="flex flex-wrap gap-3 border-t border-white/10 pt-4">
            {whatsappNumber && (
              <a
                href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-green-500/10 px-4 py-2.5 text-xs font-bold text-green-400 hover:bg-green-500/20"
              >
                <MessageCircle size={15} />
                WhatsApp Customer
              </a>
            )}

            {order.email && (
              <a
                href={`mailto:${order.email}`}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-500/10 px-4 py-2.5 text-xs font-bold text-blue-400 hover:bg-blue-500/20"
              >
                <Mail size={15} />
                Email Customer
              </a>
            )}
          </div>
        </DetailCard>

        {/* Payment Information */}
        <DetailCard title="Payment Information" icon={CreditCard}>
          <InfoRow label="Payment Method" value={order.paymentMethod} />
          <InfoRow label="Sender Number" value={order.senderNumber} />
          <InfoRow label="Transaction ID" value={order.transactionId} />
          <InfoRow label="Current Payment Status" value={order.paymentStatus} />

          <div className="border-t border-white/10 pt-4">
            <StatusSelect
              label="Update Payment Status"
              value={formData.paymentStatus}
              options={paymentStatuses}
              onChange={(value) =>
                setFormData((prev) => ({ ...prev, paymentStatus: value }))
              }
            />
          </div>
        </DetailCard>

        {/* Ordered Products */}
        <DetailCard title="Ordered Products" icon={Package}>
          {Array.isArray(order.items) && order.items.length ? (
            order.items.map((item, index) => (
              <div
                key={`${item.productId || item.name || "item"}-${index}`}
                className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#171329] p-4"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-bold text-white">
                    {item.name || "Digital Product"}
                  </p>

                  <p className="mt-1 text-xs text-[#AAA3C1]">
                    Package: {item.variantName || "Default"}
                  </p>

                  <p className="mt-1 text-xs text-[#AAA3C1]">
                    Quantity: {item.quantity || 1}
                  </p>
                </div>

                <p className="shrink-0 text-sm font-bold text-[#B99AFF]">
                  {formatPrice(
                    Number(item.price || 0) * Number(item.quantity || 1),
                  )}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-[#AAA3C1]">
              No product information available.
            </p>
          )}

          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <span className="font-semibold text-[#AAA3C1]">Total Amount</span>

            <span className="text-xl font-extrabold text-white">
              {formatPrice(order.total)}
            </span>
          </div>
        </DetailCard>

        {/* Order & Delivery Management */}
        <DetailCard title="Order & Delivery Management" icon={Truck}>
          <StatusSelect
            label="Order Status"
            value={formData.status}
            options={
              isCancelled
                ? ["Cancelled"]
                : orderStatuses.filter((status) => status !== "Cancelled")
            }
            disabled={isCancelled}
            onChange={(value) =>
              setFormData((prev) => ({ ...prev, status: value }))
            }
          />

          <StatusSelect
            label="Delivery Method"
            value={formData.deliveryMethod}
            options={deliveryMethods}
            disabled={isCancelled}
            onChange={(value) =>
              setFormData((prev) => ({ ...prev, deliveryMethod: value }))
            }
          />

          <StatusSelect
            label="Delivery Status"
            value={formData.deliveryStatus}
            options={
              isCancelled
                ? ["Cancelled"]
                : deliveryStatuses.filter((status) => status !== "Cancelled")
            }
            disabled={isCancelled}
            onChange={(value) =>
              setFormData((prev) => ({ ...prev, deliveryStatus: value }))
            }
          />

          <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-4">
            <div className="flex items-center gap-2 text-[#B99AFF]">
              <Hash size={17} />
              <p className="text-sm font-bold">Delivery Workflow</p>
            </div>

            <p className="mt-2 text-xs leading-5 text-[#AAA3C1]">
              Payment Verify করুন। এরপর WhatsApp বা Email দিয়ে Digital Product
              পাঠান। Delivery সম্পন্ন হলে Delivered নির্বাচন করুন।
            </p>
          </div>
        </DetailCard>
      </div>

      {/* Manual Stock Management */}
      <DetailCard title="Manual Stock Management" icon={Warehouse}>
        {order.stockDeducted ? (
          <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-4">
            <div className="flex items-center gap-2 text-green-400">
              <CheckCircle2 size={20} />
              <p className="font-bold">Stock Already Deducted</p>
            </div>

            <p className="mt-2 text-xs text-[#AAA3C1]">
              {formatDate(order.stockDeductedAt)}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {stockPreview.map((item, index) => (
                <div
                  key={`${item.name}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171329] p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-white">{item.name}</p>

                    {item.variantName && (
                      <p className="mt-1 text-xs text-[#AAA3C1]">
                        {item.variantName}
                      </p>
                    )}

                    <p className="mt-1 text-xs text-[#AAA3C1]">
                      Order Quantity: {item.quantity}
                      {item.stock !== undefined &&
                        ` · Available: ${item.stock}`}
                    </p>
                  </div>

                  {item.issue ? (
                    <span className="text-xs font-semibold text-red-400">
                      {item.issue}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-green-400">
                      {item.unlimited ? "Unlimited Stock" : "Stock Available"}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {stockIssues.length > 0 && (
              <p className="text-xs text-red-400">
                Stock deduction-এর আগে Product বা Variant সমস্যা সমাধান করুন।
              </p>
            )}

            <button
              type="button"
              onClick={handleStockDeduction}
              disabled={
                deducting ||
                stockIssues.length > 0 ||
                normalizeOrderStatus(order.status) !== "Confirmed" ||
                order.paymentStatus !== "Verified" ||
                isCancelled
              }
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6D5DFB] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <MinusCircle size={17} />
              {deducting ? "Updating Stock..." : "Deduct Stock Manually"}
            </button>

            <p className="text-xs leading-5 text-[#AAA3C1]">
              Order Confirmed এবং Payment Verified হওয়ার পরই Stock কমানো যাবে।
              Unlimited Stock-এর ক্ষেত্রে Stock সংখ্যা কমবে না। এই কাজ একবারই
              করা যাবে।
            </p>
          </>
        )}
      </DetailCard>

      {/* Bottom Save Button */}
      {!isCancelled && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6D5DFB] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            <CheckCircle2 size={17} />
            {saving ? "Saving..." : "Save Order Updates"}
          </button>
        </div>
      )}
    </div>
  );
}

export default OrderDetails;
