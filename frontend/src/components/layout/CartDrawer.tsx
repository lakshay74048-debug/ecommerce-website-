"use client";

import React from "react";
import Link from "next/link";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Truck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/pricing";

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
  } = useStore();

  if (!cartOpen) return null;

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - cartSubtotal
  );
  const progressPct = Math.min(
    100,
    Math.round((cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs transition-opacity"
        onClick={() => setCartOpen(false)}
      />

      {/* Panel */}
      <aside className="relative w-full max-w-md bg-[#FAF8F5] h-full shadow-2xl flex flex-col z-10 border-l border-[#E6DFD5]">
        <div className="px-6 py-5 border-b border-[#E6DFD5] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#B84A27]" />
            <h2 className="font-editorial text-2xl font-semibold text-[#141210]">
              Your Bag ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="p-2 rounded-full hover:bg-[#F3EFE9] text-[#686058]"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Bar */}
        <div className="px-6 py-3 bg-[#F3EFE9] border-b border-[#E6DFD5]">
          <div className="flex items-center gap-2 text-xs font-medium text-[#141210] mb-1.5">
            <Truck className="w-4 h-4 text-[#2F4F3E]" />
            {remainingForFreeShipping === 0 ? (
              <span>You unlocked FREE Express Shipping across India!</span>
            ) : (
              <span>
                Add <strong>{formatINR(remainingForFreeShipping)}</strong> more for FREE Express Shipping
              </span>
            )}
          </div>
          <div className="w-full h-1.5 bg-[#E6DFD5] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#2F4F3E] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-[#F3EFE9] flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7 text-[#686058]" />
              </div>
              <p className="font-editorial text-2xl text-[#141210] mb-1">
                Your bag is empty
              </p>
              <p className="text-sm text-[#686058] max-w-xs mb-6">
                Explore handcrafted linen apparel, acoustic gear, and timeless home pieces.
              </p>
              <Link
                href="/shop"
                onClick={() => setCartOpen(false)}
                className="px-6 py-3 rounded-full bg-[#141210] text-white text-sm font-semibold hover:bg-[#B84A27] transition-colors"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}-${item.variantSummary}`}
                className="flex gap-4 bg-white p-3.5 rounded-2xl border border-[#E6DFD5]"
              >
                <Link
                  href={`/products/${item.slug}`}
                  onClick={() => setCartOpen(false)}
                  className="w-20 h-20 rounded-xl overflow-hidden bg-[#F3EFE9] shrink-0"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#686058]">
                        {item.brand}
                      </p>
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="text-sm font-semibold text-[#141210] hover:text-[#B84A27] line-clamp-1"
                      >
                        {item.name}
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        removeFromCart(item.productId, item.variantSummary)
                      }
                      className="text-[#8E847B] hover:text-red-600 p-1"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.variantSummary && (
                    <p className="text-xs text-[#686058] mt-0.5">
                      {item.variantSummary}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between">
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
                        className="p-1.5 hover:text-[#B84A27]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold">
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
                        className="p-1.5 hover:text-[#B84A27]"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-bold text-[#141210]">
                        {formatINR(item.price * item.quantity)}
                      </span>
                      {item.mrp > item.price && (
                        <span className="block text-[11px] text-[#8E847B] line-through">
                          {formatINR(item.mrp * item.quantity)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E6DFD5] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#686058]">Subtotal (incl. GST)</span>
              <span className="text-lg font-bold text-[#141210]">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/cart"
                onClick={() => setCartOpen(false)}
                className="py-3 px-4 rounded-full border border-[#141210] text-center text-sm font-semibold text-[#141210] hover:bg-[#F3EFE9] transition-colors"
              >
                View Cart
              </Link>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="py-3 px-4 rounded-full bg-[#B84A27] text-white text-sm font-semibold hover:bg-[#9B3B1D] transition-colors flex items-center justify-center gap-1.5"
              >
                Checkout
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
