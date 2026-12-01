"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MapPin,
  CreditCard,
  Smartphone,
  Landmark,
  Wallet,
  Banknote,
  ShieldCheck,
  Tag,
  CheckCircle2,
  ArrowRight,
  Lock,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { apiFetch } from "@/lib/api";
import { formatINR, INDIAN_STATES } from "@/lib/format";
import { calculateOrderTotals } from "@/lib/pricing";
import { RazorpayModal } from "@/components/checkout/RazorpayModal";

interface AddressFormState {
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
}

const emptyAddress: AddressFormState = {
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "Karnataka",
  postalCode: "",
};

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, addresses, cart, clearCart, notify } = useStore();

  const [shipping, setShipping] = useState<AddressFormState>(emptyAddress);
  const [billing, setBilling] = useState<AddressFormState>(emptyAddress);
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "UPI" | "CARD" | "NETBANKING" | "WALLET" | "COD"
  >("UPI");

  const [couponInput, setCouponInput] = useState(
    searchParams.get("coupon") || ""
  );
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    message: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [gatewayModal, setGatewayModal] = useState<{
    open: boolean;
    orderId: string;
    orderNumber: string;
    gatewayOrderId: string;
    amount: number;
  } | null>(null);

  // Auto-fill from logged-in user & default address
  useEffect(() => {
    if (user) {
      setGuestEmail(user.email || "");
      setGuestPhone(user.mobile || "");
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      if (def) {
        setShipping({
          fullName: def.fullName,
          phone: def.phone,
          line1: def.line1,
          line2: def.line2 || "",
          city: def.city,
          state: def.state,
          postalCode: def.postalCode,
        });
      } else {
        setShipping((prev) => ({
          ...prev,
          fullName: prev.fullName || user.name,
          phone: prev.phone || user.mobile || "",
        }));
      }
    }
  }, [user, addresses]);

  const totals = calculateOrderTotals({
    items: cart.map((i) => ({
      price: i.price,
      mrp: i.mrp,
      quantity: i.quantity,
    })),
    couponDiscount: appliedCoupon?.discount ?? 0,
    paymentMethod,
  });

  // Auto-validate coupon passed via URL query
  useEffect(() => {
    const initialCode = searchParams.get("coupon");
    if (initialCode && cart.length > 0 && !appliedCoupon) {
      void validateCouponCode(initialCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.length]);

  async function validateCouponCode(codeToCheck: string) {
    if (!codeToCheck.trim()) return;
    try {
      const res = await apiFetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: codeToCheck.trim(),
          subtotal: totals.subtotal,
        }),
      });
      const data = await res.json();
      if (data.valid) {
        setAppliedCoupon({
          code: data.coupon.code,
          discount: data.discount,
          message: data.message,
        });
        notify(data.message);
      } else {
        setAppliedCoupon(null);
        notify(data.message || "Invalid coupon", "error");
      }
    } catch {
      notify("Could not apply coupon", "error");
    }
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await apiFetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            variantSummary: i.variantSummary,
          })),
          shippingAddress: { ...shipping, country: "India", label: "Shipping" },
          billingAddress: sameAsShipping
            ? undefined
            : { ...billing, country: "India", label: "Billing" },
          sameAsShipping,
          guestEmail: guestEmail.trim(),
          guestPhone: guestPhone.trim() || shipping.phone.trim(),
          couponCode: appliedCoupon?.code || "",
          paymentMethod,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to place order.");
        setSubmitting(false);
        return;
      }

      if (paymentMethod === "COD") {
        clearCart();
        notify("COD order confirmed!");
        router.push(`/orders/${data.order.orderNumber}`);
        return;
      }

      // Open Razorpay Sandbox / Payment Verification modal
      setGatewayModal({
        open: true,
        orderId: data.order.id,
        orderNumber: data.order.orderNumber,
        gatewayOrderId: data.gateway.gatewayOrderId,
        amount: data.order.totalAmount,
      });
      setSubmitting(false);
    } catch {
      setErrorMsg("Network error creating order.");
      setSubmitting(false);
    }
  }

  async function handlePaymentVerified(result: {
    gatewayOrderId: string;
    gatewayPaymentId: string;
    signature: string;
    paymentMaskedRef: string;
  }) {
    if (!gatewayModal) return;
    const res = await apiFetch("/api/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: gatewayModal.orderId,
        ...result,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Payment verification failed.");
      setGatewayModal(null);
      return;
    }

    clearCart();
    setGatewayModal(null);
    notify("Payment verified & order confirmed!");
    router.push(`/orders/${data.order.orderNumber}`);
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-editorial text-4xl font-semibold">
          Nothing to Check Out Yet
        </h1>
        <p className="text-sm text-[#686058]">
          Add items to your shopping bag before proceeding to checkout.
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#141210] text-white text-sm font-semibold"
        >
          Browse Store <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-6 border-b border-[#E6DFD5] mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold">
            Secure Checkout
          </p>
          <h1 className="font-editorial text-4xl font-semibold text-[#141210]">
            Delivery & Payment
          </h1>
        </div>
        {!user && (
          <p className="text-xs text-[#686058]">
            Already registered?{" "}
            <Link href="/login?next=/checkout" className="text-[#B84A27] font-semibold underline">
              Sign in for saved addresses
            </Link>{" "}
            or continue as Guest below.
          </p>
        )}
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8"
      >
        {/* Left: Contact, Addresses & Payment Method */}
        <div className="lg:col-span-7 space-y-6">
          {/* Saved Addresses Selector */}
          {user && addresses.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#686058]">
                Saved Addresses
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() =>
                      setShipping({
                        fullName: addr.fullName,
                        phone: addr.phone,
                        line1: addr.line1,
                        line2: addr.line2 || "",
                        city: addr.city,
                        state: addr.state,
                        postalCode: addr.postalCode,
                      })
                    }
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      shipping.line1 === addr.line1 &&
                      shipping.postalCode === addr.postalCode
                        ? "border-[#B84A27] bg-[#FAF8F5]"
                        : "border-[#E6DFD5] hover:border-[#141210]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold uppercase text-[#B84A27]">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="text-[10px] bg-[#2F4F3E] text-white px-2 py-0.5 rounded-full">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold">{addr.fullName}</p>
                    <p className="text-xs text-[#686058] line-clamp-2">
                      {addr.line1}, {addr.city}, {addr.state} - {addr.postalCode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Contact Details */}
          <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4">
            <h2 className="font-editorial text-2xl font-semibold">
              1. Contact Information {user ? "" : "(Guest Checkout)"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  Email for Order Updates *
                </label>
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  WhatsApp / Mobile (10-digit) *
                </label>
                <input
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#B84A27]" />
              <h2 className="font-editorial text-2xl font-semibold">
                2. Shipping Address
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  Recipient Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={shipping.fullName}
                  onChange={(e) =>
                    setShipping({ ...shipping, fullName: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  Delivery Phone (10-digit) *
                </label>
                <input
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  value={shipping.phone}
                  onChange={(e) =>
                    setShipping({ ...shipping, phone: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  House / Flat / Building / Street *
                </label>
                <input
                  type="text"
                  required
                  value={shipping.line1}
                  onChange={(e) =>
                    setShipping({ ...shipping, line1: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  Landmark / Locality (Optional)
                </label>
                <input
                  type="text"
                  value={shipping.line2}
                  onChange={(e) =>
                    setShipping({ ...shipping, line2: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={shipping.city}
                  onChange={(e) =>
                    setShipping({ ...shipping, city: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  State *
                </label>
                <select
                  value={shipping.state}
                  onChange={(e) =>
                    setShipping({ ...shipping, state: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm bg-white focus:outline-none focus:border-[#B84A27]"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  6-Digit PIN Code *
                </label>
                <input
                  type="text"
                  required
                  pattern="\d{6}"
                  maxLength={6}
                  value={shipping.postalCode}
                  onChange={(e) =>
                    setShipping({ ...shipping, postalCode: e.target.value })
                  }
                  placeholder="560038"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  Delivery Note (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Leave with security if unavailable"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-2 cursor-pointer text-sm">
              <input
                type="checkbox"
                checked={sameAsShipping}
                onChange={(e) => setSameAsShipping(e.target.checked)}
                className="accent-[#B84A27] w-4 h-4"
              />
              <span>Billing address is the same as shipping address</span>
            </label>

            {!sameAsShipping && (
              <div className="pt-4 border-t border-[#F3EFE9] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <p className="sm:col-span-2 text-xs font-bold uppercase tracking-wider text-[#686058]">
                  Billing Address
                </p>
                <input
                  type="text"
                  required
                  placeholder="Billing Full Name"
                  value={billing.fullName}
                  onChange={(e) =>
                    setBilling({ ...billing, fullName: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
                />
                <input
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  placeholder="Billing Phone"
                  value={billing.phone}
                  onChange={(e) =>
                    setBilling({ ...billing, phone: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Billing Street Address"
                  value={billing.line1}
                  onChange={(e) =>
                    setBilling({ ...billing, line1: e.target.value })
                  }
                  className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={billing.city}
                  onChange={(e) =>
                    setBilling({ ...billing, city: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
                />
                <input
                  type="text"
                  required
                  pattern="\d{6}"
                  placeholder="PIN Code"
                  value={billing.postalCode}
                  onChange={(e) =>
                    setBilling({ ...billing, postalCode: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
                />
              </div>
            )}
          </div>

          {/* Indian Payment Methods */}
          <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4">
            <h2 className="font-editorial text-2xl font-semibold">
              3. Payment Method (Razorpay Secured)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: "UPI",
                  title: "UPI (GPay / PhonePe / Paytm)",
                  sub: "Instant & zero surcharge",
                  icon: Smartphone,
                },
                {
                  id: "CARD",
                  title: "Credit & Debit Cards",
                  sub: "Visa, Mastercard, RuPay · Tokenized",
                  icon: CreditCard,
                },
                {
                  id: "NETBANKING",
                  title: "Net Banking",
                  sub: "HDFC, ICICI, SBI, Axis & 50+ banks",
                  icon: Landmark,
                },
                {
                  id: "WALLET",
                  title: "Digital Wallets",
                  sub: "Amazon Pay, PhonePe, Paytm, Mobikwik",
                  icon: Wallet,
                },
                {
                  id: "COD",
                  title: "Cash on Delivery (COD)",
                  sub: "Pay at doorstep (+₹49 handling fee)",
                  icon: Banknote,
                },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setPaymentMethod(m.id as typeof paymentMethod)
                  }
                  className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                    paymentMethod === m.id
                      ? "border-[#B84A27] bg-[#FAF8F5] ring-2 ring-[#B84A27]/15"
                      : "border-[#E6DFD5] hover:border-[#141210]"
                  }`}
                >
                  <m.icon
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      paymentMethod === m.id
                        ? "text-[#B84A27]"
                        : "text-[#686058]"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#141210]">
                      {m.title}
                    </p>
                    <p className="text-xs text-[#686058] mt-0.5">{m.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-5 sticky top-28">
            <h2 className="font-editorial text-2xl font-semibold">
              Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </h2>

            <div className="divide-y divide-[#F3EFE9] max-h-64 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantSummary}`}
                  className="py-3 flex items-center gap-3"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-14 h-14 rounded-xl object-cover bg-[#F3EFE9] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#141210] truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#686058]">
                      Qty {item.quantity}
                      {item.variantSummary ? ` · ${item.variantSummary}` : ""}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="pt-2 border-t border-[#F3EFE9]">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#686058] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon (KAIRA10 / FESTIVE20)"
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E6DFD5] text-xs uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void validateCouponCode(couponInput)}
                  className="px-4 py-2 rounded-xl bg-[#141210] text-white text-xs font-semibold hover:bg-[#B84A27]"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <p className="text-xs text-[#2F4F3E] mt-1.5 flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {appliedCoupon.message}
                </p>
              )}
            </div>

            {/* Totals Breakdown */}
            <div className="space-y-2 text-sm border-t border-[#F3EFE9] pt-4">
              <div className="flex justify-between text-[#686058]">
                <span>Subtotal</span>
                <span>{formatINR(totals.subtotal)}</span>
              </div>
              {totals.couponDiscount > 0 && (
                <div className="flex justify-between text-[#2F4F3E] font-medium">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-{formatINR(totals.couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#686058]">
                <span>Express Shipping</span>
                <span>
                  {totals.shippingFee === 0 ? "FREE" : formatINR(totals.shippingFee)}
                </span>
              </div>
              {totals.codFee > 0 && (
                <div className="flex justify-between text-[#686058]">
                  <span>COD Handling Fee</span>
                  <span>{formatINR(totals.codFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-[#8E847B]">
                <span>Included GST (12%)</span>
                <span>{formatINR(totals.taxAmount)}</span>
              </div>
            </div>

            <div className="border-t border-[#E6DFD5] pt-4 flex items-center justify-between">
              <span className="font-semibold text-base">Total Payable</span>
              <span className="text-2xl font-bold text-[#141210]">
                {formatINR(totals.totalAmount)}
              </span>
            </div>

            {errorMsg && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3 rounded-xl">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 px-6 rounded-full bg-[#B84A27] hover:bg-[#9B3B1D] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-lg disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              {submitting
                ? "Creating Order..."
                : paymentMethod === "COD"
                ? `Place COD Order · ${formatINR(totals.totalAmount)}`
                : `Pay Securely · ${formatINR(totals.totalAmount)}`}
            </button>

            <p className="text-[11px] text-center text-[#686058] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#2F4F3E]" />
              Secured by Razorpay HMAC verification · Zero card data stored
            </p>
          </div>
        </div>
      </form>

      {gatewayModal && (
        <RazorpayModal
          open={gatewayModal.open}
          orderNumber={gatewayModal.orderNumber}
          amountInRupees={gatewayModal.amount}
          initialMethod={paymentMethod === "COD" ? "UPI" : paymentMethod}
          gatewayOrderId={gatewayModal.gatewayOrderId}
          customerEmail={guestEmail}
          customerPhone={guestPhone || shipping.phone}
          onSuccess={handlePaymentVerified}
          onClose={() => setGatewayModal(null)}
        />
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#686058]">
          Loading secure checkout...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
