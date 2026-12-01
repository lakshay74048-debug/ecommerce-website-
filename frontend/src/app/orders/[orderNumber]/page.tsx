import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CheckCircle2,
  Package,
  Truck,
  Mail,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { getServerApiUrl } from "@/lib/api";
import { formatINR, formatDateTimeIN, parseJsonSafe } from "@/lib/format";

export const dynamic = "force-dynamic";

interface AddressJson {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
}

interface TimelineEvent {
  status: string;
  timestamp: string;
  note: string;
}

interface OrderResponse {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentMaskedRef: string | null;
  shippingAddress: string;
  timeline: string;
  subtotal: number;
  couponCode: string | null;
  couponDiscount: number;
  shippingFee: number;
  codFee: number;
  totalAmount: number;
  createdAt: string;
  items: Array<{
    id: string;
    productImage: string;
    productName: string;
    productSlug: string;
    sku: string;
    quantity: number;
    variantSummary: string | null;
    totalPrice: number;
  }>;
  notifications: Array<{
    id: string;
    channel: string;
    recipient: string;
    status: string;
    message: string;
  }>;
}

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;

  const res = await fetch(getServerApiUrl(`/api/orders/${orderNumber}`), {
    cache: "no-store",
  });
  if (!res.ok) {
    notFound();
  }
  const { order } = (await res.json()) as { order?: OrderResponse };
  if (!order) {
    notFound();
  }

  const shipping = parseJsonSafe<AddressJson>(order.shippingAddress, {
    fullName: "",
    phone: "",
    line1: "",
    city: "",
    state: "",
    postalCode: "",
  });
  const timeline = parseJsonSafe<TimelineEvent[]>(order.timeline, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="bg-white rounded-3xl border border-[#E6DFD5] p-8 text-center space-y-4 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8 text-[#2F4F3E]" />
        </div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#2F4F3E] font-bold">
          Order {order.status}
        </p>
        <h1 className="font-editorial text-4xl font-semibold text-[#141210]">
          Thank you, {shipping.fullName.split(" ")[0] || "Valued Guest"}!
        </h1>
        <p className="text-sm text-[#686058] max-w-lg mx-auto">
          Your order <strong className="text-[#141210]">{order.orderNumber}</strong>{" "}
          has been received on {formatDateTimeIN(order.createdAt)}.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
            className="px-6 py-3 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-xs font-semibold transition-colors inline-flex items-center gap-2"
          >
            <Truck className="w-4 h-4" />
            Live Order Tracking
          </Link>
          <Link
            href="/shop"
            className="px-6 py-3 rounded-full border border-[#E6DFD5] hover:border-[#141210] text-xs font-semibold transition-colors inline-flex items-center gap-2"
          >
            Continue Shopping
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-3">
          <h2 className="font-semibold text-sm uppercase tracking-wider text-[#686058]">
            Shipping Destination
          </h2>
          <div className="text-sm text-[#141210] space-y-1">
            <p className="font-semibold">{shipping.fullName}</p>
            <p>{shipping.line1}</p>
            {shipping.line2 && <p>{shipping.line2}</p>}
            <p>
              {shipping.city}, {shipping.state} - {shipping.postalCode}
            </p>
            <p className="text-[#686058]">Phone: +91 {shipping.phone}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-3">
          <h2 className="font-semibold text-sm uppercase tracking-wider text-[#686058]">
            Payment & Verification
          </h2>
          <div className="text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#686058]">Method</span>
              <span className="font-semibold">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#686058]">Status</span>
              <span className="font-semibold text-[#2F4F3E]">
                {order.paymentStatus}
              </span>
            </div>
            {order.paymentMaskedRef && (
              <div className="flex justify-between">
                <span className="text-[#686058]">Reference</span>
                <span className="font-medium">{order.paymentMaskedRef}</span>
              </div>
            )}
            <div className="pt-2 flex items-center gap-1.5 text-xs text-[#2F4F3E]">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified cleanly without storing card credentials.</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E6DFD5] overflow-hidden">
        <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E6DFD5] flex items-center gap-2">
          <Package className="w-4 h-4 text-[#B84A27]" />
          <h2 className="font-semibold text-sm uppercase tracking-wider text-[#141210]">
            Items in This Order
          </h2>
        </div>

        <div className="divide-y divide-[#F3EFE9] p-6">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="py-3 first:pt-0 last:pb-0 flex items-center gap-4"
            >
              <img
                src={item.productImage}
                alt={item.productName}
                className="w-16 h-16 rounded-xl object-cover bg-[#F3EFE9] shrink-0"
              />
              <div className="flex-1 min-w-0">
                <Link
                  href={`/products/${item.productSlug}`}
                  className="font-semibold text-sm text-[#141210] hover:text-[#B84A27]"
                >
                  {item.productName}
                </Link>
                <p className="text-xs text-[#686058]">
                  SKU: {item.sku} · Qty {item.quantity}
                  {item.variantSummary ? ` · ${item.variantSummary}` : ""}
                </p>
              </div>
              <span className="font-semibold text-sm">
                {formatINR(item.totalPrice)}
              </span>
            </div>
          ))}
        </div>

        <div className="px-6 py-5 bg-[#FAF8F5] border-t border-[#E6DFD5] space-y-2 text-sm">
          <div className="flex justify-between text-[#686058]">
            <span>Subtotal</span>
            <span>{formatINR(order.subtotal)}</span>
          </div>
          {order.couponDiscount > 0 && (
            <div className="flex justify-between text-[#2F4F3E]">
              <span>Coupon ({order.couponCode})</span>
              <span>-{formatINR(order.couponDiscount)}</span>
            </div>
          )}
          <div className="flex justify-between text-[#686058]">
            <span>Shipping</span>
            <span>
              {order.shippingFee === 0 ? "FREE" : formatINR(order.shippingFee)}
            </span>
          </div>
          {order.codFee > 0 && (
            <div className="flex justify-between text-[#686058]">
              <span>COD Fee</span>
              <span>{formatINR(order.codFee)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-base pt-2 border-t border-[#E6DFD5]">
            <span>Total Paid / Payable</span>
            <span>{formatINR(order.totalAmount)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4">
          <h2 className="font-semibold text-sm uppercase tracking-wider text-[#686058]">
            Order Timeline
          </h2>
          <div className="space-y-3">
            {timeline.map((ev, idx) => (
              <div key={idx} className="flex gap-3">
                <div className="w-2.5 h-2.5 rounded-full bg-[#B84A27] mt-1.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#141210]">
                    {ev.status}
                  </p>
                  <p className="text-xs text-[#686058]">{ev.note}</p>
                  <p className="text-[11px] text-[#8E847B]">
                    {formatDateTimeIN(ev.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4">
          <h2 className="font-semibold text-sm uppercase tracking-wider text-[#686058]">
            Dispatched Notifications
          </h2>
          {order.notifications.length === 0 ? (
            <p className="text-xs text-[#686058]">
              Order updates queued for delivery.
            </p>
          ) : (
            <div className="space-y-3">
              {order.notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E6DFD5] text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold text-[#141210]">
                    <span className="inline-flex items-center gap-1.5">
                      {n.channel === "EMAIL" ? (
                        <Mail className="w-3.5 h-3.5 text-[#B84A27]" />
                      ) : (
                        <MessageCircle className="w-3.5 h-3.5 text-[#2F4F3E]" />
                      )}
                      {n.channel} · {n.recipient}
                    </span>
                    <span className="text-[#2F4F3E]">{n.status}</span>
                  </div>
                  <p className="text-[#686058]">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
