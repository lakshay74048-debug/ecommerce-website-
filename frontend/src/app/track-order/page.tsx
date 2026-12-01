"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Package,
  Truck,
  CheckCircle2,
  MapPin,
  Clock,
} from "lucide-react";
import { formatINR, formatDateTimeIN, parseJsonSafe } from "@/lib/format";
import { apiFetch } from "@/lib/api";

const STAGES = [
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

interface TrackedOrder {
  id: string;
  orderNumber: string;
  status: string;
  trackingNumber: string | null;
  courierName: string | null;
  paymentMethod: string;
  paymentStatus: string;
  paymentMaskedRef: string | null;
  totalAmount: number;
  returnStatus: string;
  timeline: string;
  shippingAddress: string;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    productSlug: string;
    productImage: string;
    variantSummary: string | null;
    quantity: number;
    totalPrice: number;
  }>;
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get("order") || "";
  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function lookupOrder(num: string) {
    if (!num.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(num.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || "Order not found.");
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Unable to fetch order status.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialOrder) {
      void lookupOrder(initialOrder);
    }
  }, [initialOrder]);

  const currentStageIdx = order ? STAGES.indexOf(order.status) : -1;
  const timeline = order
    ? parseJsonSafe<Array<{ status: string; timestamp: string; note: string }>>(
        order.timeline,
        []
      )
    : [];
  const shipping = order
    ? parseJsonSafe<{
        fullName: string;
        city: string;
        state: string;
        postalCode: string;
      }>(order.shippingAddress, {
        fullName: "",
        city: "",
        state: "",
        postalCode: "",
      })
    : null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold">
          Real-Time Logistics
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#141210]">
          Track Your Order
        </h1>
        <p className="text-sm text-[#686058]">
          Enter your KAIRA order number (e.g.{" "}
          <button
            type="button"
            onClick={() => {
              setOrderNumber("KRA-20261129-1002");
              void lookupOrder("KRA-20261129-1002");
            }}
            className="text-[#B84A27] font-semibold underline"
          >
            KRA-20261129-1002
          </button>{" "}
          or{" "}
          <button
            type="button"
            onClick={() => {
              setOrderNumber("KRA-20261125-1001");
              void lookupOrder("KRA-20261125-1001");
            }}
            className="text-[#B84A27] font-semibold underline"
          >
            KRA-20261125-1001
          </button>
          )
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookupOrder(orderNumber);
        }}
        className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#686058] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="KRA-YYYYMMDD-XXXX"
            className="w-full pl-11 pr-4 py-3.5 rounded-full bg-white border border-[#E6DFD5] text-sm uppercase focus:outline-none focus:border-[#B84A27]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-7 py-3.5 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-sm font-semibold transition-colors"
        >
          {loading ? "Checking..." : "Track Order"}
        </button>
      </form>

      {error && (
        <div className="max-w-xl mx-auto p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 text-center">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white rounded-3xl border border-[#E6DFD5] p-6 sm:p-8 space-y-8 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E6DFD5]">
            <div>
              <p className="text-xs text-[#686058]">Order Number</p>
              <h2 className="text-xl font-bold text-[#141210]">
                {order.orderNumber}
              </h2>
              <p className="text-xs text-[#686058] mt-0.5">
                Placed on {formatDateTimeIN(order.createdAt)} ·{" "}
                {order.paymentMethod} ({order.paymentStatus})
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block px-3.5 py-1.5 rounded-full bg-[#B84A27]/10 text-[#B84A27] text-xs font-bold">
                {order.status.replaceAll("_", " ")}
              </span>
              {order.trackingNumber && (
                <p className="text-xs text-[#686058] mt-1.5">
                  {order.courierName}: <strong>{order.trackingNumber}</strong>
                </p>
              )}
            </div>
          </div>

          {/* Visual Milestone Stepper */}
          {order.status !== "CANCELLED" && (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              {STAGES.map((stage, idx) => {
                const done = idx <= currentStageIdx;
                return (
                  <div
                    key={stage}
                    className={`p-3 rounded-2xl border text-center transition-colors ${
                      done
                        ? "bg-[#2F4F3E]/10 border-[#2F4F3E] text-[#2F4F3E]"
                        : "bg-[#FAF8F5] border-[#E6DFD5] text-[#8E847B]"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 mx-auto mb-1" />
                    ) : (
                      <Clock className="w-5 h-5 mx-auto mb-1 opacity-50" />
                    )}
                    <p className="text-[11px] font-bold">
                      {stage.replaceAll("_", " ")}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Destination + Timeline */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD5] space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#686058] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#B84A27]" />
                Destination
              </p>
              {shipping && (
                <p className="text-sm text-[#141210]">
                  <strong>{shipping.fullName}</strong> · {shipping.city},{" "}
                  {shipping.state} - {shipping.postalCode}
                </p>
              )}
              <p className="text-xs text-[#686058]">
                Total Value: <strong>{formatINR(order.totalAmount)}</strong>
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD5] space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#686058] flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#2F4F3E]" />
                Activity Log
              </p>
              <div className="space-y-2.5">
                {timeline.map((ev, i) => (
                  <div key={i} className="text-xs flex justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#141210]">
                        {ev.status}
                      </span>{" "}
                      — <span className="text-[#686058]">{ev.note}</span>
                    </div>
                    <span className="text-[11px] text-[#8E847B] shrink-0">
                      {formatDateTimeIN(ev.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#686058] flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-[#B84A27]" />
              Items ({order.items.length})
            </p>
            <div className="divide-y divide-[#F3EFE9] border border-[#E6DFD5] rounded-2xl p-4">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-4"
                >
                  <img
                    src={item.productImage}
                    alt={item.productName}
                    className="w-12 h-12 rounded-lg object-cover bg-[#F3EFE9]"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="text-sm font-semibold hover:text-[#B84A27]"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-xs text-[#686058]">
                      Qty {item.quantity}
                      {item.variantSummary ? ` · ${item.variantSummary}` : ""}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatINR(item.totalPrice)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm">Loading...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
