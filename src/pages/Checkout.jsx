import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ShoppingBag,
  ShieldCheck,
  CreditCard,
  AlertCircle,
  Package,
  Copy,
  MessageCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import useCartStore from "../store/cartStore";
import useProductStore from "../store/useProductStore";
import paymentMethods from "../config/paymentMethods";
import { useTheme } from "../context/ThemeContext";

const ORDER_KEY = "nexora-orders";
const WHATSAPP_NUMBER = "8801648582639";

const formatPrice = (price) => `৳${Number(price || 0).toLocaleString("en-BD")}`;

const safeQuantity = (value) => {
  const quantity = Math.floor(Number(value));
  return Number.isFinite(quantity) ? Math.max(1, Math.min(99, quantity)) : 1;
};

const normalizePhone = (value) => {
  let phone = String(value || "").replace(/\D/g, "");

  if (phone.startsWith("880")) {
    phone = `0${phone.slice(3)}`;
  }

  return phone;
};

const isValidPhone = (value) => /^01[3-9]\d{8}$/.test(normalizePhone(value));

// Explicit null means Unlimited.
const getCurrentStock = (variant, product) => {
  if (variant && Object.prototype.hasOwnProperty.call(variant, "stock")) {
    return variant.stock;
  }

  return product?.stock;
};

function Checkout() {
  const { isDark } = useTheme();

  const cartItems = useCartStore((state) => state.cartItems);
  const products = useProductStore((state) => state.products);

  const safeCartItems = Array.isArray(cartItems) ? cartItems : [];
  const safeProducts = Array.isArray(products) ? products : [];

  const [paymentMethod, setPaymentMethod] = useState("bkash");
  const [senderNumber, setSenderNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const selectedPaymentMethod = paymentMethods.find(
    (method) => method.id === paymentMethod,
  );

  const surfaceClass = isDark
    ? "border-white/10 bg-[#141A15]"
    : "border-gray-200 bg-white";

  const innerSurfaceClass = isDark
    ? "border-white/10 bg-[#101510]"
    : "border-gray-200 bg-gray-50";

  const inputClass = isDark
    ? "border-white/10 bg-[#101510] text-white placeholder:text-gray-500 focus:border-green-500 focus:ring-2 focus:ring-green-500/10"
    : "border-gray-200 bg-gray-50 text-gray-900 placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/10";

  const headingClass = isDark ? "text-white" : "text-gray-900";
  const mutedClass = isDark ? "text-gray-400" : "text-gray-500";

  const iconBoxClass = isDark
    ? "bg-green-500/10 text-green-400"
    : "bg-green-50 text-green-700";

  // Validate cart items against current products and stock.
  const validatedItems = useMemo(() => {
    return safeCartItems.map((item) => {
      const product = safeProducts.find(
        (current) => String(current.id) === String(item.productId),
      );

      const quantity = safeQuantity(item.quantity);

      if (!product || (product.status && product.status !== "Active")) {
        return {
          ...item,
          currentProduct: product,
          currentVariant: null,
          currentPrice: 0,
          quantity,
          issue: "unavailable",
        };
      }

      const variants = Array.isArray(product.variants) ? product.variants : [];

      let currentVariant = null;

      if (variants.length > 0) {
        currentVariant = variants.find(
          (variant) =>
            String(variant.id ?? variant.name) === String(item.variantId) ||
            String(variant.name) === String(item.variantName),
        );

        if (!currentVariant) {
          return {
            ...item,
            currentProduct: product,
            currentVariant: null,
            currentPrice: 0,
            quantity,
            issue: "variant-unavailable",
          };
        }
      }

      const currentPrice = Number(currentVariant?.price ?? product.price);

      if (!Number.isFinite(currentPrice) || currentPrice < 0) {
        return {
          ...item,
          currentProduct: product,
          currentVariant,
          currentPrice: 0,
          quantity,
          issue: "invalid-price",
        };
      }

      const stockValue = getCurrentStock(currentVariant, product);
      const stock = Number(stockValue);

      const hasStockLimit =
        stockValue !== undefined &&
        stockValue !== null &&
        stockValue !== "" &&
        Number.isFinite(stock);

      if (hasStockLimit && stock <= 0) {
        return {
          ...item,
          currentProduct: product,
          currentVariant,
          currentPrice,
          quantity,
          issue: "out-of-stock",
        };
      }

      if (hasStockLimit && quantity > stock) {
        return {
          ...item,
          currentProduct: product,
          currentVariant,
          currentPrice,
          quantity,
          availableStock: Math.floor(stock),
          issue: "insufficient-stock",
        };
      }

      return {
        ...item,
        currentProduct: product,
        currentVariant,
        currentPrice,
        quantity,
        issue: null,
      };
    });
  }, [safeCartItems, safeProducts]);

  const unavailableItems = validatedItems.filter((item) => item.issue !== null);

  const hasUnavailableItems = unavailableItems.length > 0;

  const subtotal = validatedItems.reduce((sum, item) => {
    if (item.issue) return sum;
    return sum + item.currentPrice * item.quantity;
  }, 0);

  // WhatsApp message is prepared from the confirmed order.
  const whatsappMessage = useMemo(() => {
    if (!confirmedOrder) return "";

    const productDetails = (confirmedOrder.items || [])
      .map(
        (item, index) =>
          `${index + 1}. ${item.name}\n` +
          `Variant: ${item.variantName}\n` +
          `Quantity: ${item.quantity}\n` +
          `Price: ${formatPrice(item.total)}`,
      )
      .join("\n\n");

    return [
      "Hello AI-SaleBD! 👋",
      "",
      "I have placed a new order.",
      "",
      `Order ID: ${confirmedOrder.orderId}`,
      "",
      "ORDER DETAILS",
      productDetails,
      "",
      `Total Amount: ${formatPrice(confirmedOrder.total)}`,
      "",
      "PAYMENT DETAILS",
      `Payment Method: ${confirmedOrder.paymentMethod}`,
      `Payment Number: ${confirmedOrder.paymentNumber}`,
      `Sender Number: ${confirmedOrder.senderNumber}`,
      `Transaction ID: ${confirmedOrder.transactionId}`,
      "",
      "Please verify my payment and confirm my order.",
      "",
      "Thank you!",
      "AI-SaleBD",
    ].join("\n");
  }, [confirmedOrder]);

  const whatsappUrl = useMemo(() => {
    if (!whatsappMessage) return "";

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      whatsappMessage,
    )}`;
  }, [whatsappMessage]);

  // WhatsApp opens ONLY after the customer clicks the button.
  const openWhatsApp = () => {
    if (!whatsappUrl) {
      toast.error("WhatsApp order details are not available.");
      return;
    }

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopyPaymentNumber = async () => {
    if (!selectedPaymentMethod?.number) {
      toast.error("Payment number is not available.");
      return;
    }

    try {
      await navigator.clipboard.writeText(selectedPaymentMethod.number);

      toast.success("Payment number copied!");
    } catch {
      toast.error("Could not copy number. Please copy it manually.");
    }
  };

  // Place Order: save the order and show confirmation.
  // Do NOT open WhatsApp from this function.
  const handleWhatsAppCheckout = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    if (safeCartItems.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    // Re-check latest products and stock.
    const currentProducts = useProductStore.getState().products || [];

    const latestIssues = safeCartItems.some((item) => {
      const product = currentProducts.find(
        (current) => String(current.id) === String(item.productId),
      );

      if (!product || (product.status && product.status !== "Active")) {
        return true;
      }

      const variants = Array.isArray(product.variants) ? product.variants : [];

      let variant = null;

      if (variants.length > 0) {
        variant = variants.find(
          (current) =>
            String(current.id ?? current.name) === String(item.variantId) ||
            String(current.name) === String(item.variantName),
        );

        if (!variant) return true;
      }

      const price = Number(variant?.price ?? product.price);

      if (!Number.isFinite(price) || price < 0) return true;

      const stockValue = getCurrentStock(variant, product);
      const stock = Number(stockValue);

      const hasStockLimit =
        stockValue !== undefined &&
        stockValue !== null &&
        stockValue !== "" &&
        Number.isFinite(stock);

      if (hasStockLimit && stock <= 0) return true;

      if (hasStockLimit && stock < safeQuantity(item.quantity)) {
        return true;
      }

      return false;
    });

    if (hasUnavailableItems || latestIssues) {
      toast.error("Some products need attention. Please review your cart.");
      return;
    }

    if (!selectedPaymentMethod?.number) {
      toast.error("Please select a valid payment method.");
      return;
    }

    if (!isValidPhone(senderNumber)) {
      toast.error("Enter a valid payment sender number.");
      return;
    }

    if (!transactionId.trim()) {
      toast.error("Please enter your payment Transaction ID.");
      return;
    }

    setIsSubmitting(true);

    try {
      const orderId = `ASBD-${Date.now().toString().slice(-8)}`;

      const order = {
        orderId,
        order_number: orderId,

        paymentMethod: selectedPaymentMethod.name,
        payment_method: paymentMethod,
        paymentNumber: selectedPaymentMethod.number,
        senderNumber: normalizePhone(senderNumber),
        transactionId: transactionId.trim(),

        total: subtotal,
        orderStatus: "Pending",
        paymentStatus: "Verification Pending",

        items: validatedItems.map((item) => ({
          name: item.currentProduct?.name || item.name || "Digital Product",
          variantName:
            item.currentVariant?.name || item.variantName || "Default",
          quantity: item.quantity,
          price: item.currentPrice,
          total: item.currentPrice * item.quantity,
        })),

        createdAt: new Date().toISOString(),
      };

      // Read existing orders safely.
      const existingOrders = (() => {
        try {
          const saved = JSON.parse(localStorage.getItem(ORDER_KEY) || "[]");

          return Array.isArray(saved) ? saved : [];
        } catch {
          return [];
        }
      })();

      // Save order in LocalStorage.
      localStorage.setItem(
        ORDER_KEY,
        JSON.stringify([order, ...existingOrders]),
      );

      // IMPORTANT:
      // No window.open() here.
      // First show the confirmation modal.
      setConfirmedOrder(order);

      toast.success("Order placed successfully!");
    } catch (error) {
      console.error("Checkout submission failed:", error);

      toast.error(
        error?.message || "Unable to save your order. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Empty cart screen.
  if (safeCartItems.length === 0 && !confirmedOrder) {
    return (
      <section className="min-h-screen px-4 py-16">
        <div className="mx-auto max-w-lg text-center">
          <div
            className={`mx-auto flex h-20 w-20 items-center justify-center rounded-2xl ${iconBoxClass}`}
          >
            <ShoppingBag size={36} />
          </div>

          <h1 className={`mt-6 text-2xl font-extrabold ${headingClass}`}>
            Your Cart is Empty
          </h1>

          <p className={`mt-3 text-sm leading-6 ${mutedClass}`}>
            Add some products to your cart before checking out.
          </p>

          <Link
            to="/shop"
            className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl bg-green-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-green-600"
          >
            Explore Products
          </Link>
        </div>
      </section>
    );
  }

  const submitButtonContent = (
    <>
      {isSubmitting ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          Processing Order...
        </>
      ) : (
        <>
          <CheckCircle2 size={18} />
          Place Order
        </>
      )}
    </>
  );

  const submitDisabled =
    isSubmitting || hasUnavailableItems || validatedItems.length === 0;

  return (
    <section className="min-h-screen px-4 pb-32 pt-6 sm:py-10 lg:pb-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 sm:mb-8">
          <Link
            to="/cart"
            className={`mb-4 inline-flex min-h-9 items-center gap-2 text-sm font-semibold transition hover:text-green-500 ${mutedClass}`}
          >
            <ArrowLeft size={16} />
            Back to Cart
          </Link>

          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-green-500 sm:text-xs">
            AI-SaleBD Checkout
          </p>

          <h1
            className={`mt-2 text-[25px] font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-4xl ${headingClass}`}
          >
            Complete Your Order
          </h1>

          <p
            className={`mt-2 max-w-2xl text-[13px] leading-6 sm:text-sm ${mutedClass}`}
          >
            Review your order and complete your payment details to place your
            order.
          </p>
        </div>

        {hasUnavailableItems && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-4">
            <AlertCircle size={21} className="mt-0.5 shrink-0 text-red-500" />

            <div>
              <p className="text-sm font-bold text-red-500">
                Some products need attention
              </p>

              <p className={`mt-1 text-xs leading-5 ${mutedClass}`}>
                Please review your cart. Some products may be unavailable, out
                of stock, or have an invalid variant or price.
              </p>
            </div>
          </div>
        )}

        <form
          id="checkout-form"
          onSubmit={handleWhatsAppCheckout}
          className="grid grid-cols-1 items-start gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_370px]"
        >
          {/* Order Summary */}
          <div
            className={`order-1 h-fit rounded-2xl border p-4 sm:p-6 lg:sticky lg:top-24 lg:order-2 ${surfaceClass}`}
          >
            <div className="mb-5 flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBoxClass}`}
              >
                <ShoppingBag size={20} />
              </div>

              <div>
                <h2
                  className={`text-base font-bold sm:text-lg ${headingClass}`}
                >
                  Order Summary
                </h2>

                <p className={`mt-0.5 text-xs ${mutedClass}`}>
                  Review your order details
                </p>
              </div>

              <span className="ml-auto rounded-full bg-green-500/10 px-3 py-1 text-xs font-bold text-green-500">
                {safeCartItems.length}{" "}
                {safeCartItems.length === 1 ? "Item" : "Items"}
              </span>
            </div>

            <div className="space-y-4">
              {validatedItems.map((item, index) => {
                const productImage =
                  item.currentProduct?.image ||
                  item.currentProduct?.imageUrl ||
                  item.currentProduct?.thumbnail ||
                  item.image ||
                  item.imageUrl;

                return (
                  <div
                    key={
                      item.cartKey ||
                      `${item.productId}-${item.variantId}-${index}`
                    }
                    className="flex items-center gap-3"
                  >
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border ${innerSurfaceClass}`}
                    >
                      {productImage ? (
                        <img
                          src={productImage}
                          alt={
                            item.currentProduct?.name || item.name || "Product"
                          }
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <Package size={22} className={mutedClass} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`line-clamp-2 text-[13px] font-semibold leading-5 sm:text-sm ${headingClass}`}
                      >
                        {item.currentProduct?.name || item.name}
                      </p>

                      <p className={`mt-1 text-xs ${mutedClass}`}>
                        {item.currentVariant?.name ||
                          item.variantName ||
                          "Default"}{" "}
                        × {item.quantity}
                      </p>

                      {item.issue && (
                        <p className="mt-1 text-xs font-semibold text-red-500">
                          Product unavailable
                        </p>
                      )}
                    </div>

                    <p
                      className={`shrink-0 text-[13px] font-bold sm:text-sm ${headingClass}`}
                    >
                      {formatPrice(item.currentPrice * item.quantity)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div
              className={`my-5 border-t ${
                isDark ? "border-white/10" : "border-gray-200"
              }`}
            />

            <div className="space-y-3">
              <div className="flex items-center justify-between text-[13px] sm:text-sm">
                <span className={mutedClass}>Subtotal</span>
                <span className={`font-medium ${headingClass}`}>
                  {formatPrice(subtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between text-[13px] sm:text-sm">
                <span className={mutedClass}>Delivery Charge</span>
                <span className="font-semibold text-green-500">Free</span>
              </div>

              <div
                className={`flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${
                  isDark ? "border-white/10" : "border-gray-200"
                }`}
              >
                <span
                  className={`text-sm font-bold sm:text-base ${headingClass}`}
                >
                  Total Amount
                </span>

                <span className="break-all text-lg font-extrabold text-green-500 sm:text-2xl">
                  {formatPrice(subtotal)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitDisabled}
              className="mt-6 hidden min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-50 lg:flex"
            >
              {submitButtonContent}
            </button>

            <div
              className={`mt-4 flex items-start gap-2 rounded-xl p-3 ${innerSurfaceClass}`}
            >
              <ShieldCheck
                size={17}
                className="mt-0.5 shrink-0 text-green-500"
              />

              <p className={`text-xs leading-5 ${mutedClass}`}>
                Your payment details will be used only to process and verify
                your order. Payment verification is completed manually.
              </p>
            </div>

            <Link
              to="/cart"
              className={`mt-4 hidden items-center justify-center gap-2 text-sm font-semibold transition hover:text-green-500 lg:flex ${mutedClass}`}
            >
              <ArrowLeft size={16} />
              Back to Cart
            </Link>
          </div>

          {/* Payment Details */}
          <div className="order-2 lg:order-1">
            <div className={`rounded-2xl border p-4 sm:p-6 ${surfaceClass}`}>
              <div className="mb-5 flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBoxClass}`}
                >
                  <CreditCard size={20} />
                </div>

                <div>
                  <h2
                    className={`text-base font-bold sm:text-lg ${headingClass}`}
                  >
                    Mobile Banking Payment
                  </h2>

                  <p className={`mt-0.5 text-xs ${mutedClass}`}>
                    Choose your payment method
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {paymentMethods.map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    aria-pressed={paymentMethod === method.id}
                    className={`flex min-h-[76px] flex-col items-center justify-center rounded-xl border-2 px-2 py-3 text-[13px] font-bold transition sm:text-sm ${
                      paymentMethod === method.id
                        ? "border-green-500 bg-green-500/10 text-green-500"
                        : `${innerSurfaceClass} ${mutedClass} hover:border-green-500/40`
                    }`}
                  >
                    {method.name}

                    {paymentMethod === method.id && (
                      <CheckCircle2 size={16} className="mt-2 text-green-500" />
                    )}
                  </button>
                ))}
              </div>

              {selectedPaymentMethod && (
                <div className="mt-5 rounded-xl border border-green-500/20 bg-green-500/5 p-4">
                  <p className={`text-xs font-semibold ${mutedClass}`}>
                    Send Money to this Personal Account
                  </p>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className={`break-all text-lg font-extrabold ${headingClass}`}
                      >
                        {selectedPaymentMethod.number}
                      </p>

                      <p className="mt-1 text-xs text-green-500">
                        {selectedPaymentMethod.name}{" "}
                        {selectedPaymentMethod.type || "Personal"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyPaymentNumber}
                      className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-green-500/30 px-3 py-2 text-xs font-semibold text-green-500 transition hover:bg-green-500/10"
                    >
                      <Copy size={14} />
                      Copy Number
                    </button>
                  </div>

                  <div className={`mt-4 rounded-lg p-3 ${innerSurfaceClass}`}>
                    <p className={`text-xs font-semibold ${headingClass}`}>
                      Payment Instructions
                    </p>

                    <ol
                      className={`mt-2 list-inside list-decimal space-y-1.5 text-xs leading-5 ${mutedClass}`}
                    >
                      <li>Open your {selectedPaymentMethod.name} app.</li>
                      <li>Choose Send Money.</li>
                      <li>
                        Send the total amount shown in your order summary.
                      </li>
                      <li>
                        Enter your Sender Number and Transaction ID below.
                      </li>
                    </ol>
                  </div>
                </div>
              )}

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    className={`mb-2 block text-[13px] font-semibold sm:text-sm ${headingClass}`}
                  >
                    Sender Mobile Number <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="tel"
                    value={senderNumber}
                    onChange={(e) =>
                      setSenderNumber(
                        e.target.value.replace(/\D/g, "").slice(0, 13),
                      )
                    }
                    placeholder="01XXXXXXXXX"
                    maxLength={13}
                    inputMode="numeric"
                    autoComplete="tel"
                    required
                    className={`min-h-12 w-full rounded-xl border px-4 py-3 text-[15px] outline-none transition ${inputClass}`}
                  />
                </div>

                <div>
                  <label
                    className={`mb-2 block text-[13px] font-semibold sm:text-sm ${headingClass}`}
                  >
                    Transaction ID (TrxID){" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) =>
                      setTransactionId(e.target.value.trimStart().slice(0, 100))
                    }
                    placeholder="Enter your Transaction ID"
                    maxLength={100}
                    required
                    className={`min-h-12 w-full rounded-xl border px-4 py-3 text-[15px] outline-none transition ${inputClass}`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitDisabled}
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-50 lg:hidden"
              >
                {submitButtonContent}
              </button>

              <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                <ShieldCheck
                  size={20}
                  className="mt-0.5 shrink-0 text-amber-500"
                />

                <div>
                  <p className="text-sm font-semibold text-amber-500">
                    Payment Verification Required
                  </p>

                  <p className={`mt-2 text-xs leading-6 ${mutedClass}`}>
                    Your payment will be verified manually by our team. Your
                    order will remain pending until payment is confirmed. Never
                    share your PIN or OTP.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Mobile Sticky Place Order Button */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden ${
          isDark
            ? "border-white/10 bg-[#101510]/95"
            : "border-gray-200 bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className={`text-[11px] font-medium ${mutedClass}`}>
              Total Amount
            </p>

            <p className="break-all text-base font-extrabold text-green-500 sm:text-lg">
              {formatPrice(subtotal)}
            </p>
          </div>

          <button
            type="submit"
            form="checkout-form"
            disabled={submitDisabled}
            className="flex min-h-12 shrink-0 items-center justify-center gap-1 rounded-xl bg-green-500 px-3 py-3 text-xs font-bold text-white shadow-lg shadow-green-500/20 transition hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-5 sm:text-sm"
          >
            {submitButtonContent}
          </button>
        </div>
      </div>

      {/* Order Confirmation Modal */}
      {confirmedOrder && (
        <div className="asbd-confirm-backdrop fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 px-4 py-5 backdrop-blur-sm">
          <style>{`
            @keyframes asbdFadeIn {
              from { opacity: 0; }
              to { opacity: 1; }
            }

            @keyframes asbdPopIn {
              0% { opacity: 0; transform: translateY(24px) scale(0.88); }
              70% { opacity: 1; transform: translateY(-4px) scale(1.02); }
              100% { opacity: 1; transform: translateY(0) scale(1); }
            }

            @keyframes asbdSuccess {
              0% { opacity: 0; transform: scale(0.3) rotate(-25deg); }
              65% { opacity: 1; transform: scale(1.15) rotate(5deg); }
              100% { opacity: 1; transform: scale(1) rotate(0); }
            }

            .asbd-confirm-backdrop {
              animation: asbdFadeIn 0.25s ease-out both;
            }

            .asbd-confirm-card {
              animation: asbdPopIn 0.55s cubic-bezier(.2,.8,.2,1) both;
            }

            .asbd-success-icon {
              animation: asbdSuccess 0.65s cubic-bezier(.2,.8,.2,1) 0.12s both;
            }

            @media (prefers-reduced-motion: reduce) {
              .asbd-confirm-backdrop,
              .asbd-confirm-card,
              .asbd-success-icon {
                animation: none;
              }
            }
          `}</style>

          <div
            className={`asbd-confirm-card relative my-auto max-h-[calc(100dvh-2.5rem)] w-full max-w-md overflow-y-auto rounded-3xl border shadow-2xl ${
              isDark
                ? "border-white/10 bg-[#141A15]"
                : "border-gray-200 bg-white"
            }`}
          >
            <div className="px-5 pb-5 pt-7 text-center sm:px-6 sm:pt-8">
              <div className="asbd-success-icon mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10 sm:h-24 sm:w-24">
                <CheckCircle2 size={52} className="text-green-500" />
              </div>

              <h2
                className={`mt-5 text-xl font-extrabold sm:text-2xl ${headingClass}`}
              >
                Order Confirmed!
              </h2>

              <p
                className={`mt-2 text-[13px] leading-6 sm:text-sm ${mutedClass}`}
              >
                Your order has been placed successfully. Thank you for shopping
                with AI-SaleBD.
              </p>
            </div>

            <div className="mx-5 rounded-2xl border border-green-500/20 bg-green-500/5 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className={`text-xs ${mutedClass}`}>Order ID</span>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard
                      .writeText(confirmedOrder.orderId)
                      .then(() => toast.success("Order ID copied!"))
                      .catch(() => toast.error("Could not copy Order ID"));
                  }}
                  className="flex items-center gap-1 text-xs font-semibold text-green-500"
                >
                  <Copy size={13} />
                  Copy
                </button>
              </div>

              <p
                className={`mt-1 break-all text-base font-extrabold sm:text-lg ${headingClass}`}
              >
                {confirmedOrder.orderId}
              </p>

              <div className="my-4 border-t border-green-500/20" />

              <div className="flex items-center justify-between gap-3">
                <span className={`text-xs ${mutedClass}`}>Total Amount</span>

                <span className="text-lg font-extrabold text-green-500">
                  {formatPrice(confirmedOrder.total)}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <span className={`text-xs ${mutedClass}`}>Payment Status</span>

                <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-500">
                  Verification Pending
                </span>
              </div>
            </div>

            <div className="px-5 pb-6 pt-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-500/10 text-green-500">
                  <MessageCircle size={21} />
                </div>

                <div>
                  <h3 className={`text-sm font-bold ${headingClass}`}>
                    Confirm via WhatsApp
                  </h3>

                  <p className={`mt-1 text-xs leading-5 ${mutedClass}`}>
                    Your order details are ready. Continue to WhatsApp and press
                    Send to share your order with us.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openWhatsApp}
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-green-600"
              >
                <MessageCircle size={19} />
                Continue to WhatsApp
              </button>

              <p className={`mt-3 text-center text-xs leading-5 ${mutedClass}`}>
                WhatsApp App may open if installed. Otherwise, WhatsApp Web or
                your browser may open. Press Send to submit your order.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default Checkout;
