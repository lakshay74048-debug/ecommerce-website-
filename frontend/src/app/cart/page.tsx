"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Minus,
  Trash2,
  Tag,
  ArrowRight,
  ShoppingBag,
  CheckCircle2,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { apiFetch } from "@/lib/api";
import { formatINR } from "@/lib/format";
import {
  calculateOrderTotals,
  FREE_SHIPPING_THRESHOLD,
} from "@/lib/pricing";

export default function CartPage() {
  const { cart, updateCartQty, removeFromCart, notify } = useStore();
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    message: string;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const totals = calculateOrderTotals({
    items: cart.map((i) => ({
      price: i.price,
      mrp: i.mrp,
      quantity: i.quantity,
    })),
    couponDiscount: appliedCoupon?.discount ?? 0,
  });

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    try {
      const res = await apiFetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput.trim(),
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
        notify(data.message || "Invalid coupon code", "error");
      }
    } catch {
      notify("Unable to validate coupon.", "error");
    } finally {
      setCouponLoading(false);
    }
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-20 h-20 rounded-full bg-[#F3EFE9] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-9 h-9 text-[#686058]" />
        </div>
        <h1 className="font-editorial text-4xl font-semibold text-[#141210]">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-[#686058] max-w-md mx-auto">
          Looks like you haven&apos;t added any pieces yet. Discover our curated apparel, wireless audio, and craft homeware.
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-sm font-semibold transition-colors"
        >
          Continue Shopping
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-editorial text-4xl font-semibold text-[#141210] mb-8">
        Shopping Bag
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Items */}
        <div className="lg:col-span-8 space-y-4">
          <div className="p-4 rounded-2xl bg-[#F3EFE9] border border-[#E6DFD5] flex items-center gap-3 text-xs font-medium text-[#141210]">
            <Truck className="w-4 h-4 text-[#2F4F3E] shrink-0" />
            {totals.shippingFee === 0 ? (
              <span>
                You qualify for <strong>FREE Express Shipping</strong> across India!
              </span>
            ) : (
              <span>
                Add{" "}
                <strong>
                  {formatINR(FREE_SHIPPING_THRESHOLD - totals.subtotal)}
                </strong>{" "}
                more to unlock FREE Express Shipping.
              </span>
            )}
          </div>

          {cart.map((item) => (
            <div
              key={`${item.productId}-${item.variantSummary}`}
              className="bg-white rounded-2xl border border-[#E6DFD5] p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
            >
              <Link
                href={`/products/${item.slug}`}
                className="w-24 h-24 rounded-xl overflow-hidden bg-[#F3EFE9] shrink-0"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </Link>

              <div className="flex-1 min-w-0">
                <p className="text-xs uppercase tracking-wider text-[#686058]">
                  {item.brand}
                </p>
                <Link
                  href={`/products/${item.slug}`}
                  className="font-semibold text-base text-[#141210] hover:text-[#B84A27]"
                >
                  {item.name}
                </Link>
                {item.variantSummary && (
                  <p className="text-xs text-[#686058] mt-1">
                    Variation: {item.variantSummary}
                  </p>
                )}
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-semibold text-sm">
                    {formatINR(item.price)}
                  </span>
                  {item.mrp > item.price && (
                    <span className="text-xs text-[#8E847B] line-through">
                      {formatINR(item.mrp)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 self-end sm:self-center">
                <div className="inline-flex items-center border border-[#E6DFD5] rounded-full bg-[#FAF8F5]">
                  <button
                    type="button"
                    onClick={() =>
                      updateCartQty(
                        item.productId,
                        item.variantSummary,
                        item.quantity - 1
                      )
                    }
                    className="p-2 hover:text-[#B84A27]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-sm font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateCartQty(
                        item.productId,
                        item.variantSummary,
                        item.quantity + 1
                      )
                    }
                    className="p-2 hover:text-[#B84A27]"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="w-24 text-right">
                  <p className="font-bold text-base text-[#141210]">
                    {formatINR(item.price * item.quantity)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    removeFromCart(item.productId, item.variantSummary)
                  }
                  className="p-2 text-[#8E847B] hover:text-red-600"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Summary & Coupon */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-5">
            <h2 className="font-editorial text-2xl font-semibold text-[#141210]">
              Order Summary
            </h2>

            {/* Coupon Form */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#686058] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#B84A27]" />
                Apply Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Try KAIRA10 or FESTIVE20"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm uppercase focus:outline-none focus:border-[#B84A27]"
                />
                <button
                  type="submit"
                  disabled={couponLoading}
                  className="px-4 py-2.5 rounded-xl bg-[#141210] hover:bg-[#B84A27] text-white text-xs font-semibold transition-colors"
                >
                  {couponLoading ? "..." : "Apply"}
                </button>
              </div>
              {appliedCoupon && (
                <p className="text-xs text-[#2F4F3E] flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {appliedCoupon.message}
                </p>
              )}
            </form>

            <div className="space-y-2.5 text-sm border-t border-[#F3EFE9] pt-4">
              <div className="flex justify-between text-[#686058]">
                <span>Total MRP</span>
                <span>{formatINR(totals.mrpTotal)}</span>
              </div>
              {totals.productDiscount > 0 && (
                <div className="flex justify-between text-[#2F4F3E]">
                  <span>Discount on MRP</span>
                  <span>-{formatINR(totals.productDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#141210] font-medium">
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
                <span>Shipping</span>
                <span>
                  {totals.shippingFee === 0 ? (
                    <span className="text-[#2F4F3E] font-semibold">FREE</span>
                  ) : (
                    formatINR(totals.shippingFee)
                  )}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#8E847B]">
                <span>Includes 12% GST</span>
                <span>{formatINR(totals.taxAmount)}</span>
              </div>
            </div>

            <div className="border-t border-[#E6DFD5] pt-4 flex items-center justify-between">
              <span className="font-semibold text-base">Estimated Total</span>
              <span className="text-2xl font-bold text-[#141210]">
                {formatINR(totals.totalAmount)}
              </span>
            </div>

            <Link
              href={
                appliedCoupon
                  ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}`
                  : "/checkout"
              }
              className="w-full py-4 px-6 rounded-full bg-[#B84A27] hover:bg-[#9B3B1D] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-md"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
