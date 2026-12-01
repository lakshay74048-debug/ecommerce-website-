"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  User,
  Package,
  MapPin,
  Heart,
  ShieldCheck,
  Plus,
  Trash2,
  RotateCcw,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { apiFetch } from "@/lib/api";
import { formatINR, formatDateIN, INDIAN_STATES } from "@/lib/format";

interface OrderItemDTO {
  id: string;
  productName: string;
  productSlug: string;
  productImage: string;
  quantity: number;
  variantSummary: string | null;
  totalPrice: number;
}

interface OrderDTO {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  trackingNumber: string | null;
  courierName: string | null;
  returnStatus: string;
  returnReason: string | null;
  createdAt: string;
  items: OrderItemDTO[];
}

export default function AccountPage() {
  const { user, authLoading, addresses, refreshAuth, notify } = useStore();
  const [tab, setTab] = useState<"orders" | "addresses" | "profile">("orders");
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Profile form
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileMobile, setProfileMobile] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: "Home",
    fullName: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "Karnataka",
    postalCode: "",
    isDefault: true,
  });

  // Return modal state
  const [returnOrderId, setReturnOrderId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState("");

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfileEmail(user.email || "");
      setProfileMobile(user.mobile || "");
      void fetchOrders();
    } else {
      setLoadingOrders(false);
    }
  }, [user]);

  async function fetchOrders() {
    setLoadingOrders(true);
    try {
      const res = await apiFetch("/api/orders", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } finally {
      setLoadingOrders(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiFetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName,
          email: profileEmail,
          mobile: profileMobile,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        await refreshAuth();
        notify("Profile updated!");
      } else {
        notify(data.error || "Update failed", "error");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleCreateAddress(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAddr),
    });
    const data = await res.json();
    if (res.ok) {
      await refreshAuth();
      setShowAddrForm(false);
      setNewAddr({
        label: "Home",
        fullName: "",
        phone: "",
        line1: "",
        line2: "",
        city: "",
        state: "Karnataka",
        postalCode: "",
        isDefault: false,
      });
      notify("Address saved!");
    } else {
      notify(data.error || "Could not save address", "error");
    }
  }

  async function handleDeleteAddress(id: string) {
    const res = await apiFetch(`/api/addresses/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshAuth();
      notify("Address removed", "info");
    }
  }

  async function handleRequestReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!returnOrderId) return;
    const res = await apiFetch(`/api/orders/${returnOrderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "REQUEST_RETURN",
        returnReason,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      notify("Return request submitted! Our team will schedule pickup.");
      setReturnOrderId(null);
      setReturnReason("");
      void fetchOrders();
    } else {
      notify(data.error || "Could not request return", "error");
    }
  }

  if (authLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-[#686058]">
        Loading your account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-editorial text-4xl font-semibold">
          Sign In to Your Account
        </h1>
        <p className="text-sm text-[#686058]">
          View order history, manage saved Indian delivery addresses, and track shipments.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/login"
            className="px-7 py-3 rounded-full bg-[#141210] text-white text-sm font-semibold hover:bg-[#B84A27]"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-7 py-3 rounded-full border border-[#E6DFD5] bg-white text-sm font-semibold"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6DFD5]">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold mb-1">
            Member Portal
          </p>
          <h1 className="font-editorial text-4xl font-semibold text-[#141210]">
            Hello, {user.name}
          </h1>
          <p className="text-xs text-[#686058] mt-1">
            {user.email || ""} {user.mobile ? `· +91 ${user.mobile}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/wishlist"
            className="px-4 py-2 rounded-full bg-white border border-[#E6DFD5] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#141210]"
          >
            <Heart className="w-3.5 h-3.5 text-[#B84A27]" />
            Wishlist
          </Link>
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="px-4 py-2 rounded-full bg-[#B84A27] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Open Admin Dashboard
            </Link>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#E6DFD5] pb-3">
        {[
          { id: "orders", label: "Order History & Returns", icon: Package },
          { id: "addresses", label: `Saved Addresses (${addresses.length})`, icon: MapPin },
          { id: "profile", label: "Profile Settings", icon: User },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
              tab === t.id
                ? "bg-[#141210] text-white"
                : "bg-white border border-[#E6DFD5] text-[#686058] hover:text-[#141210]"
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Orders */}
      {tab === "orders" && (
        <div className="space-y-4">
          {loadingOrders ? (
            <p className="text-sm text-[#686058]">Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E6DFD5] p-10 text-center space-y-3">
              <p className="font-editorial text-2xl">No orders yet</p>
              <Link
                href="/shop"
                className="inline-block px-6 py-2.5 rounded-full bg-[#141210] text-white text-xs font-semibold"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F3EFE9]">
                  <div>
                    <Link
                      href={`/orders/${order.orderNumber}`}
                      className="font-bold text-base text-[#141210] hover:text-[#B84A27]"
                    >
                      {order.orderNumber}
                    </Link>
                    <p className="text-xs text-[#686058]">
                      Placed {formatDateIN(order.createdAt)} ·{" "}
                      {order.paymentMethod} ({order.paymentStatus})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#F3EFE9] text-xs font-bold text-[#141210]">
                      {order.status}
                    </span>
                    {order.returnStatus !== "NONE" && (
                      <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
                        Return: {order.returnStatus}
                      </span>
                    )}
                    <span className="text-base font-bold">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="w-12 h-12 rounded-lg object-cover bg-[#F3EFE9]"
                      />
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/products/${item.productSlug}`}
                          className="text-sm font-medium hover:text-[#B84A27]"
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

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F3EFE9]">
                  <Link
                    href={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
                    className="text-xs font-semibold text-[#B84A27] hover:underline inline-flex items-center gap-1.5"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    Track Shipment
                  </Link>
                  {order.status === "DELIVERED" &&
                    order.returnStatus === "NONE" && (
                      <button
                        type="button"
                        onClick={() => setReturnOrderId(order.id)}
                        className="text-xs font-semibold text-[#686058] hover:text-[#141210] inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Request Return / Refund
                      </button>
                    )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Saved Addresses */}
      {tab === "addresses" && (
        <div className="space-y-5">
          <div className="flex justify-between items-center">
            <h2 className="font-editorial text-2xl font-semibold">
              Delivery Addresses
            </h2>
            <button
              type="button"
              onClick={() => setShowAddrForm((v) => !v)}
              className="px-4 py-2 rounded-full bg-[#141210] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#B84A27]"
            >
              <Plus className="w-4 h-4" />
              Add New Address
            </button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={handleCreateAddress}
              className="bg-white rounded-2xl border border-[#E6DFD5] p-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <input
                type="text"
                required
                placeholder="Label (Home / Work)"
                value={newAddr.label}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, label: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
              />
              <input
                type="text"
                required
                placeholder="Recipient Full Name"
                value={newAddr.fullName}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, fullName: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
              />
              <input
                type="tel"
                required
                pattern="[6-9][0-9]{9}"
                placeholder="10-digit Mobile"
                value={newAddr.phone}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, phone: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
              />
              <input
                type="text"
                required
                pattern="\d{6}"
                placeholder="6-digit PIN Code"
                value={newAddr.postalCode}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, postalCode: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
              />
              <input
                type="text"
                required
                placeholder="Address Line 1"
                value={newAddr.line1}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, line1: e.target.value })
                }
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
              />
              <input
                type="text"
                required
                placeholder="City"
                value={newAddr.city}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, city: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
              />
              <select
                value={newAddr.state}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, state: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm bg-white"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <div className="sm:col-span-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddrForm(false)}
                  className="px-5 py-2.5 rounded-full border border-[#E6DFD5] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#B84A27] text-white text-xs font-semibold"
                >
                  Save Address
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="bg-white rounded-2xl border border-[#E6DFD5] p-5 flex justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase text-[#B84A27]">
                      {addr.label}
                    </span>
                    {addr.isDefault && (
                      <span className="text-[10px] bg-[#2F4F3E] text-white px-2 py-0.5 rounded-full">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="font-semibold">{addr.fullName}</p>
                  <p className="text-[#686058]">
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ""}
                  </p>
                  <p className="text-[#686058]">
                    {addr.city}, {addr.state} - {addr.postalCode}
                  </p>
                  <p className="text-xs text-[#8E847B]">+91 {addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteAddress(addr.id)}
                  className="text-[#8E847B] hover:text-red-600 h-fit p-1.5"
                  aria-label="Delete address"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Profile */}
      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-2xl border border-[#E6DFD5] p-6 max-w-xl space-y-4"
        >
          <h2 className="font-editorial text-2xl font-semibold">
            Personal Information
          </h2>
          <div>
            <label className="block text-xs font-medium text-[#686058] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#686058] mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#686058] mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              value={profileMobile}
              onChange={(e) => setProfileMobile(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-3 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-sm font-semibold"
          >
            {savingProfile ? "Saving..." : "Save Profile Changes"}
          </button>
        </form>
      )}

      {/* Return Modal */}
      {returnOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setReturnOrderId(null)}
          />
          <form
            onSubmit={handleRequestReturn}
            className="relative z-10 w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-editorial text-2xl font-semibold">
              Request Return or Refund
            </h3>
            <p className="text-xs text-[#686058]">
              Let us know why you&apos;d like to return this order. Reverse pickup is complimentary within 14 days.
            </p>
            <textarea
              required
              rows={3}
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder="e.g. Size didn't fit / prefer another color"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReturnOrderId(null)}
                className="px-4 py-2 rounded-full border border-[#E6DFD5] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#B84A27] text-white text-xs font-semibold"
              >
                Submit Return Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
