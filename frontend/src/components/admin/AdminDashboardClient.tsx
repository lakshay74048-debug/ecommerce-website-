"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Package,
  ShoppingBag,
  Users,
  Tag,
  AlertTriangle,
  RotateCcw,
  Plus,
  Trash2,
  Edit3,
  FolderTree,
  Mail,
  Check,
  X,
} from "lucide-react";
import { formatINR, formatDateIN, parseJsonSafe } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { apiFetch } from "@/lib/api";
import type { CategoryDTO, ProductDTO } from "@/types/store";

interface OverviewData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    customerCount: number;
    pendingReturns: number;
    lowStockCount: number;
  };
  dailySeries: Array<{ date: string; revenue: number; orders: number }>;
  categoryBreakdown: Array<{ name: string; revenue: number }>;
  lowStockProducts: ProductDTO[];
  recentOrders: AdminOrder[];
  notifications: Array<{
    id: string;
    channel: string;
    recipient: string;
    subject: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
}

interface AdminOrder {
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
  refundAmount: number;
  guestEmail: string | null;
  guestPhone: string | null;
  createdAt: string;
  user?: { name: string; email: string | null } | null;
  items: Array<{ id: string; productName: string; quantity: number }>;
}

interface AdminCoupon {
  id: string;
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
}

interface AdminCustomer {
  id: string;
  name: string;
  email: string | null;
  mobile: string | null;
  createdAt: string;
  orderCount: number;
  totalSpend: number;
  savedAddresses: number;
  wishlistCount: number;
}

type AdminTab =
  | "overview"
  | "products"
  | "categories"
  | "orders"
  | "coupons"
  | "customers";

export function AdminDashboardClient() {
  const { notify } = useStore();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState({
    name: "",
    sku: "",
    brand: "KAIRA Studio",
    categoryId: "",
    shortDescription: "",
    description: "",
    price: 2999,
    mrp: 3999,
    stock: 20,
    lowStockThreshold: 5,
    imageUrl: "/images/products/terracotta-linen-overshirt-1.svg",
    sizesText: "S, M, L, XL",
    highlightsText: "Handcrafted finish, Express India dispatch",
    isFeatured: false,
    isTrending: false,
    isBestSeller: false,
    isNewArrival: true,
  });

  // Category form
  const [catForm, setCatForm] = useState({
    name: "",
    description: "",
    image: "/images/categories/apparel.svg",
  });

  // Coupon form
  const [couponForm, setCouponForm] = useState({
    code: "",
    description: "",
    discountType: "PERCENTAGE" as "PERCENTAGE" | "FLAT",
    discountValue: 15,
    minOrderAmount: 1500,
    maxDiscount: 2000,
  });

  // Order edit state
  const [editingOrder, setEditingOrder] = useState<AdminOrder | null>(null);
  const [orderUpdate, setOrderUpdate] = useState({
    status: "CONFIRMED",
    courierName: "BlueDart Express",
    trackingNumber: "",
    returnStatus: "NONE",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, prRes, catRes, ordRes, cpRes, cuRes] = await Promise.all([
        apiFetch("/api/admin/overview", { cache: "no-store" }),
        apiFetch("/api/products?includeInactive=true&limit=100", { cache: "no-store" }),
        apiFetch("/api/categories", { cache: "no-store" }),
        apiFetch("/api/orders?scope=admin", { cache: "no-store" }),
        apiFetch("/api/admin/coupons", { cache: "no-store" }),
        apiFetch("/api/admin/customers", { cache: "no-store" }),
      ]);
      const [ov, pr, cat, ord, cp, cu] = await Promise.all([
        ovRes.json(),
        prRes.json(),
        catRes.json(),
        ordRes.json(),
        cpRes.json(),
        cuRes.json(),
      ]);
      setOverview(ov);
      setProducts(pr.products || []);
      setCategories(cat.categories || []);
      setOrders(ord.orders || []);
      setCoupons(cp.coupons || []);
      setCustomers(cu.customers || []);
      if (cat.categories?.length && !prodForm.categoryId) {
        setProdForm((f) => ({ ...f, categoryId: cat.categories[0].id }));
      }
    } catch {
      notify("Failed to load admin metrics", "error");
    } finally {
      setLoading(false);
    }
  }, [notify, prodForm.categoryId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  function openNewProductModal() {
    setEditingProductId(null);
    setProdForm({
      name: "",
      sku: `KRA-${Date.now().toString().slice(-5)}`,
      brand: "KAIRA Studio",
      categoryId: categories[0]?.id || "",
      shortDescription: "",
      description: "",
      price: 2999,
      mrp: 3999,
      stock: 15,
      lowStockThreshold: 5,
      imageUrl: "/images/products/terracotta-linen-overshirt-1.svg",
      sizesText: "S, M, L, XL",
      highlightsText: "Small-batch craft, 14-day returns",
      isFeatured: false,
      isTrending: false,
      isBestSeller: false,
      isNewArrival: true,
    });
    setProductModalOpen(true);
  }

  function openEditProductModal(p: ProductDTO) {
    const imgs = parseJsonSafe<string[]>(p.images, []);
    const vars = parseJsonSafe<{ sizes: string[] }>(p.variants, { sizes: [] });
    const hls = parseJsonSafe<string[]>(p.highlights, []);
    setEditingProductId(p.id);
    setProdForm({
      name: p.name,
      sku: p.sku,
      brand: p.brand,
      categoryId: p.categoryId,
      shortDescription: p.shortDescription,
      description: p.description,
      price: p.price,
      mrp: p.mrp,
      stock: p.stock,
      lowStockThreshold: p.lowStockThreshold,
      imageUrl: imgs[0] || "/images/categories/apparel.svg",
      sizesText: vars.sizes.join(", "),
      highlightsText: hls.join(", "),
      isFeatured: p.isFeatured,
      isTrending: p.isTrending,
      isBestSeller: p.isBestSeller,
      isNewArrival: p.isNewArrival,
    });
    setProductModalOpen(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name: prodForm.name,
      sku: prodForm.sku,
      brand: prodForm.brand,
      categoryId: prodForm.categoryId,
      shortDescription: prodForm.shortDescription,
      description: prodForm.description,
      price: Number(prodForm.price),
      mrp: Number(prodForm.mrp),
      stock: Number(prodForm.stock),
      lowStockThreshold: Number(prodForm.lowStockThreshold),
      images: [prodForm.imageUrl],
      sizes: prodForm.sizesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      colors: [{ name: "Signature", hex: "#B84A27" }],
      highlights: prodForm.highlightsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      isFeatured: prodForm.isFeatured,
      isTrending: prodForm.isTrending,
      isBestSeller: prodForm.isBestSeller,
      isNewArrival: prodForm.isNewArrival,
      isActive: true,
    };

    const url = editingProductId
      ? `/api/products/${editingProductId}`
      : "/api/products";
    const method = editingProductId ? "PATCH" : "POST";

    const res = await apiFetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      notify(editingProductId ? "Product updated!" : "Product created!");
      setProductModalOpen(false);
      void loadAll();
    } else {
      notify(data.error || "Could not save product", "error");
    }
  }

  async function handleQuickStock(product: ProductDTO, delta: number) {
    const nextStock = Math.max(0, product.stock + delta);
    const res = await apiFetch(`/api/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock: nextStock }),
    });
    if (res.ok) {
      notify(`Updated ${product.name} stock to ${nextStock}`);
      void loadAll();
    }
  }

  async function handleDeleteProduct(id: string) {
    const res = await apiFetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Product removed/archived", "info");
      void loadAll();
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(catForm),
    });
    const data = await res.json();
    if (res.ok) {
      setCatForm({
        name: "",
        description: "",
        image: "/images/categories/apparel.svg",
      });
      notify("Category created!");
      void loadAll();
    } else {
      notify(data.error || "Failed to create category", "error");
    }
  }

  async function handleDeleteCategory(id: string) {
    const res = await apiFetch(`/api/categories/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      notify("Category deleted", "info");
      void loadAll();
    } else {
      notify(data.error || "Could not delete category", "error");
    }
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...couponForm,
        discountValue: Number(couponForm.discountValue),
        minOrderAmount: Number(couponForm.minOrderAmount),
        maxDiscount:
          couponForm.discountType === "PERCENTAGE"
            ? Number(couponForm.maxDiscount)
            : null,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCouponForm({
        code: "",
        description: "",
        discountType: "PERCENTAGE",
        discountValue: 15,
        minOrderAmount: 1500,
        maxDiscount: 2000,
      });
      notify("Coupon created!");
      void loadAll();
    } else {
      notify(data.error || "Could not create coupon", "error");
    }
  }

  async function toggleCouponActive(c: AdminCoupon) {
    const res = await apiFetch(`/api/admin/coupons/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    if (res.ok) {
      notify(`Coupon ${c.code} ${c.isActive ? "paused" : "activated"}`);
      void loadAll();
    }
  }

  async function handleUpdateOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!editingOrder) return;
    const res = await apiFetch(`/api/orders/${editingOrder.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderUpdate),
    });
    if (res.ok) {
      notify(`Order ${editingOrder.orderNumber} updated & customer notified!`);
      setEditingOrder(null);
      void loadAll();
    } else {
      notify("Failed to update order", "error");
    }
  }

  if (loading && !overview) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#686058]">
        Loading Admin Control Center...
      </div>
    );
  }

  const maxDailyRev = Math.max(
    1,
    ...(overview?.dailySeries.map((d) => d.revenue) || [1])
  );

  const displayedProducts = lowStockOnly
    ? products.filter((p) => p.stock <= p.lowStockThreshold)
    : products;

  const displayedOrders =
    orderStatusFilter === "ALL"
      ? orders
      : orderStatusFilter === "RETURNS"
      ? orders.filter((o) => o.returnStatus !== "NONE")
      : orders.filter((o) => o.status === orderStatusFilter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E6DFD5]">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold mb-1">
            Secure Operations Console
          </p>
          <h1 className="font-editorial text-4xl font-semibold text-[#141210]">
            KAIRA Admin Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "overview", label: "Overview", icon: BarChart3 },
            { id: "products", label: `Products (${products.length})`, icon: Package },
            { id: "categories", label: `Categories (${categories.length})`, icon: FolderTree },
            { id: "orders", label: `Orders & Returns (${orders.length})`, icon: ShoppingBag },
            { id: "coupons", label: `Coupons (${coupons.length})`, icon: Tag },
            { id: "customers", label: `Customers (${customers.length})`, icon: Users },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as AdminTab)}
              className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                tab === item.id
                  ? "bg-[#141210] text-white"
                  : "bg-white border border-[#E6DFD5] text-[#686058] hover:text-[#141210]"
              }`}
            >
              <item.icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {tab === "overview" && overview && (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {[
              {
                label: "Total Revenue",
                value: formatINR(overview.kpis.totalRevenue),
                accent: "text-[#2F4F3E]",
              },
              {
                label: "Total Orders",
                value: String(overview.kpis.totalOrders),
                accent: "text-[#141210]",
              },
              {
                label: "Avg Order Value",
                value: formatINR(overview.kpis.averageOrderValue),
                accent: "text-[#141210]",
              },
              {
                label: "Customers",
                value: String(overview.kpis.customerCount),
                accent: "text-[#141210]",
              },
              {
                label: "Low Stock Alerts",
                value: String(overview.kpis.lowStockCount),
                accent:
                  overview.kpis.lowStockCount > 0
                    ? "text-amber-700"
                    : "text-[#2F4F3E]",
              },
              {
                label: "Pending Returns",
                value: String(overview.kpis.pendingReturns),
                accent:
                  overview.kpis.pendingReturns > 0
                    ? "text-[#B84A27]"
                    : "text-[#2F4F3E]",
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white rounded-2xl border border-[#E6DFD5] p-5"
              >
                <p className="text-xs text-[#686058] mb-1">{kpi.label}</p>
                <p className={`text-2xl font-bold ${kpi.accent}`}>
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          {/* Revenue Chart + Category Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-semibold">
                  10-Day Sales Revenue
                </h2>
                <span className="text-xs text-[#686058]">INR (₹)</span>
              </div>
              <div className="h-52 flex items-end gap-2 pt-4">
                {overview.dailySeries.map((day) => {
                  const pct = Math.max(
                    6,
                    Math.round((day.revenue / maxDailyRev) * 100)
                  );
                  return (
                    <div
                      key={day.date}
                      className="flex-1 flex flex-col items-center gap-1.5 group"
                    >
                      <span className="text-[10px] font-semibold text-[#686058] opacity-0 group-hover:opacity-100 transition-opacity">
                        {formatINR(day.revenue)}
                      </span>
                      <div className="w-full h-36 flex items-end">
                        <div
                          className="w-full rounded-t-lg bg-[#B84A27]/85 group-hover:bg-[#B84A27] transition-all"
                          style={{ height: `${pct}%` }}
                          title={`${day.date}: ${formatINR(day.revenue)} (${day.orders} orders)`}
                        />
                      </div>
                      <span className="text-[10px] text-[#686058] truncate max-w-full">
                        {day.date}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4">
              <h2 className="font-editorial text-2xl font-semibold">
                Revenue by Category
              </h2>
              <div className="space-y-3">
                {overview.categoryBreakdown.map((cat) => {
                  const maxCat = Math.max(
                    1,
                    overview.categoryBreakdown[0]?.revenue || 1
                  );
                  const w = Math.round((cat.revenue / maxCat) * 100);
                  return (
                    <div key={cat.name} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span>{cat.name}</span>
                        <span className="font-bold">
                          {formatINR(cat.revenue)}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#F3EFE9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2F4F3E] rounded-full"
                          style={{ width: `${w}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Low-Stock Alerts & Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-base flex items-center gap-2 text-amber-800">
                  <AlertTriangle className="w-4 h-4" />
                  Low-Stock Monitor ({overview.lowStockProducts.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setLowStockOnly(true);
                    setTab("products");
                  }}
                  className="text-xs font-semibold text-[#B84A27] hover:underline"
                >
                  Restock in Inventory →
                </button>
              </div>
              <div className="divide-y divide-[#F3EFE9]">
                {overview.lowStockProducts.map((p) => (
                  <div
                    key={p.id}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-xs text-[#686058]">
                        SKU: {p.sku} · Threshold: {p.lowStockThreshold}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                      {p.stock} left
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4">
              <h2 className="font-semibold text-base flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#B84A27]" />
                Recent Email & WhatsApp Notifications
              </h2>
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {overview.notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E6DFD5] text-xs"
                  >
                    <div className="flex justify-between font-semibold">
                      <span>
                        [{n.channel}] {n.recipient}
                      </span>
                      <span className="text-[#2F4F3E]">{n.status}</span>
                    </div>
                    <p className="text-[#686058] mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS & INVENTORY */}
      {tab === "products" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLowStockOnly(false)}
                className={`px-4 py-2 rounded-full text-xs font-semibold ${
                  !lowStockOnly
                    ? "bg-[#141210] text-white"
                    : "bg-white border border-[#E6DFD5]"
                }`}
              >
                All Products ({products.length})
              </button>
              <button
                type="button"
                onClick={() => setLowStockOnly(true)}
                className={`px-4 py-2 rounded-full text-xs font-semibold ${
                  lowStockOnly
                    ? "bg-amber-700 text-white"
                    : "bg-white border border-[#E6DFD5] text-amber-800"
                }`}
              >
                Low Stock Only (
                {products.filter((p) => p.stock <= p.lowStockThreshold).length})
              </button>
            </div>
            <button
              type="button"
              onClick={openNewProductModal}
              className="px-5 py-2.5 rounded-full bg-[#B84A27] hover:bg-[#9B3B1D] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add New Product
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#E6DFD5] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#E6DFD5] text-xs uppercase tracking-wider text-[#686058]">
                <tr>
                  <th className="p-4">Product</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Price / MRP</th>
                  <th className="p-4">Stock Control</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE9]">
                {displayedProducts.map((p) => {
                  const imgs = parseJsonSafe<string[]>(p.images, []);
                  const isLow = p.stock <= p.lowStockThreshold;
                  return (
                    <tr key={p.id} className="hover:bg-[#FAF8F5]/60">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={imgs[0] || "/images/categories/apparel.svg"}
                            alt={p.name}
                            className="w-11 h-11 rounded-lg object-cover bg-[#F3EFE9]"
                          />
                          <div>
                            <p className="font-semibold text-[#141210]">
                              {p.name}
                            </p>
                            <p className="text-xs text-[#686058]">
                              {p.sku} · {p.brand}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-xs text-[#686058]">
                        {p.category?.name}
                      </td>
                      <td className="p-4">
                        <span className="font-semibold">
                          {formatINR(p.price)}
                        </span>
                        <span className="block text-xs text-[#8E847B] line-through">
                          {formatINR(p.mrp)}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleQuickStock(p, -1)}
                            className="w-6 h-6 rounded-md border border-[#E6DFD5] hover:bg-[#F3EFE9] text-xs font-bold"
                          >
                            -
                          </button>
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                              isLow
                                ? "bg-amber-100 text-amber-900"
                                : "bg-emerald-50 text-[#2F4F3E]"
                            }`}
                          >
                            {p.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleQuickStock(p, 5)}
                            className="w-6 h-6 rounded-md border border-[#E6DFD5] hover:bg-[#F3EFE9] text-xs font-bold"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                      <td className="p-4 text-xs">
                        {p.isActive ? (
                          <span className="text-[#2F4F3E] font-semibold">
                            Active
                          </span>
                        ) : (
                          <span className="text-[#8E847B]">Archived</span>
                        )}
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditProductModal(p)}
                          className="p-1.5 rounded-lg hover:bg-[#F3EFE9] text-[#141210]"
                          title="Edit product"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(p.id)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                          title="Delete / Archive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {tab === "categories" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCategory}
            className="lg:col-span-4 bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4 h-fit"
          >
            <h2 className="font-editorial text-2xl font-semibold">
              Add Category
            </h2>
            <input
              type="text"
              required
              placeholder="Category Name"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="Category Description"
              value={catForm.description}
              onChange={(e) =>
                setCatForm({ ...catForm, description: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-xs font-semibold"
            >
              Create Category
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white rounded-2xl border border-[#E6DFD5] p-5 flex items-start justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="w-14 h-14 rounded-xl object-cover bg-[#F3EFE9]"
                  />
                  <div>
                    <p className="font-semibold">{cat.name}</p>
                    <p className="text-xs text-[#686058]">
                      /{cat.slug} · {cat._count?.products ?? 0} products
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteCategory(cat.id)}
                  className="p-1.5 text-[#8E847B] hover:text-red-600"
                  title="Delete empty category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ORDERS & RETURNS */}
      {tab === "orders" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {[
              "ALL",
              "PLACED",
              "CONFIRMED",
              "PACKED",
              "SHIPPED",
              "DELIVERED",
              "RETURNS",
            ].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOrderStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                  orderStatusFilter === st
                    ? "bg-[#141210] text-white"
                    : "bg-white border border-[#E6DFD5] text-[#686058]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-[#E6DFD5] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#E6DFD5] text-xs uppercase tracking-wider text-[#686058]">
                <tr>
                  <th className="p-4">Order</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Return / Refund</th>
                  <th className="p-4 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE9]">
                {displayedOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FAF8F5]/60">
                    <td className="p-4">
                      <p className="font-bold">{o.orderNumber}</p>
                      <p className="text-xs text-[#686058]">
                        {formatDateIN(o.createdAt)} · {o.items.length} item(s)
                      </p>
                    </td>
                    <td className="p-4 text-xs">
                      <p className="font-semibold text-[#141210]">
                        {o.user?.name || "Guest Shopper"}
                      </p>
                      <p className="text-[#686058]">
                        {o.guestEmail || o.guestPhone}
                      </p>
                    </td>
                    <td className="p-4 text-xs">
                      <p className="font-bold">{formatINR(o.totalAmount)}</p>
                      <p className="text-[#686058]">
                        {o.paymentMethod} · {o.paymentStatus}
                      </p>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full bg-[#F3EFE9] text-xs font-bold">
                        {o.status}
                      </span>
                      {o.trackingNumber && (
                        <span className="block text-[11px] text-[#686058] mt-1">
                          {o.trackingNumber}
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-xs">
                      {o.returnStatus === "NONE" ? (
                        <span className="text-[#8E847B]">—</span>
                      ) : (
                        <div>
                          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-bold">
                            {o.returnStatus}
                          </span>
                          {o.returnReason && (
                            <p className="text-[11px] text-[#686058] mt-1 max-w-[180px] truncate">
                              {o.returnReason}
                            </p>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingOrder(o);
                          setOrderUpdate({
                            status: o.status,
                            courierName: o.courierName || "BlueDart Express",
                            trackingNumber: o.trackingNumber || "",
                            returnStatus: o.returnStatus,
                          });
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-xs font-semibold"
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: COUPONS */}
      {tab === "coupons" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCoupon}
            className="lg:col-span-4 bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4 h-fit"
          >
            <h2 className="font-editorial text-2xl font-semibold">
              Create Coupon
            </h2>
            <input
              type="text"
              required
              placeholder="Code (e.g. WINTER15)"
              value={couponForm.code}
              onChange={(e) =>
                setCouponForm({ ...couponForm, code: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm uppercase"
            />
            <input
              type="text"
              required
              placeholder="Description"
              value={couponForm.description}
              onChange={(e) =>
                setCouponForm({ ...couponForm, description: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={couponForm.discountType}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    discountType: e.target.value as "PERCENTAGE" | "FLAT",
                  })
                }
                className="px-3 py-2.5 rounded-xl border border-[#E6DFD5] text-sm bg-white"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FLAT">Flat (₹)</option>
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Value"
                value={couponForm.discountValue}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    discountValue: Number(e.target.value),
                  })
                }
                className="px-3 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-[#686058]">Min Order (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={couponForm.minOrderAmount}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      minOrderAmount: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DFD5] text-sm"
                />
              </div>
              {couponForm.discountType === "PERCENTAGE" && (
                <div>
                  <label className="text-[11px] text-[#686058]">
                    Max Cap (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={couponForm.maxDiscount}
                    onChange={(e) =>
                      setCouponForm({
                        ...couponForm,
                        maxDiscount: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD5] text-sm"
                  />
                </div>
              )}
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#B84A27] text-white text-xs font-semibold"
            >
              Launch Coupon
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-[#E6DFD5] p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base text-[#B84A27]">
                      {c.code}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        c.isActive
                          ? "bg-emerald-50 text-[#2F4F3E]"
                          : "bg-neutral-100 text-neutral-500"
                      }`}
                    >
                      {c.isActive ? "ACTIVE" : "PAUSED"}
                    </span>
                  </div>
                  <p className="text-xs text-[#686058] mt-1">{c.description}</p>
                  <p className="text-[11px] text-[#8E847B] mt-1">
                    Used {c.usedCount} times · Min Order{" "}
                    {formatINR(c.minOrderAmount)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleCouponActive(c)}
                  className="px-4 py-2 rounded-full border border-[#E6DFD5] text-xs font-semibold hover:border-[#141210]"
                >
                  {c.isActive ? "Pause" : "Activate"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: CUSTOMERS */}
      {tab === "customers" && (
        <div className="bg-white rounded-2xl border border-[#E6DFD5] overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F5] border-b border-[#E6DFD5] text-xs uppercase tracking-wider text-[#686058]">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Orders</th>
                <th className="p-4">Lifetime Spend</th>
                <th className="p-4">Saved Addresses</th>
                <th className="p-4">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFE9]">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="p-4 font-semibold">{c.name}</td>
                  <td className="p-4 text-xs text-[#686058]">
                    {c.email || "—"} · {c.mobile || "—"}
                  </td>
                  <td className="p-4 font-medium">{c.orderCount}</td>
                  <td className="p-4 font-bold text-[#2F4F3E]">
                    {formatINR(c.totalSpend)}
                  </td>
                  <td className="p-4 text-xs">{c.savedAddresses}</td>
                  <td className="p-4 text-xs text-[#686058]">
                    {formatDateIN(c.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PRODUCT CREATE / EDIT MODAL */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setProductModalOpen(false)}
          />
          <form
            onSubmit={handleSaveProduct}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E6DFD5] pb-3">
              <h3 className="font-editorial text-2xl font-semibold">
                {editingProductId ? "Edit Product" : "Add New Product"}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F3EFE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input
                type="text"
                required
                placeholder="Product Name"
                value={prodForm.name}
                onChange={(e) =>
                  setProdForm({ ...prodForm, name: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5]"
              />
              <input
                type="text"
                required
                placeholder="SKU"
                value={prodForm.sku}
                onChange={(e) =>
                  setProdForm({ ...prodForm, sku: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5]"
              />
              <input
                type="text"
                required
                placeholder="Brand"
                value={prodForm.brand}
                onChange={(e) =>
                  setProdForm({ ...prodForm, brand: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5]"
              />
              <select
                value={prodForm.categoryId}
                onChange={(e) =>
                  setProdForm({ ...prodForm, categoryId: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div>
                <label className="text-[11px] text-[#686058]">
                  Selling Price (₹)
                </label>
                <input
                  type="number"
                  required
                  value={prodForm.price}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, price: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#686058]">MRP (₹)</label>
                <input
                  type="number"
                  required
                  value={prodForm.mrp}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, mrp: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#686058]">Stock Qty</label>
                <input
                  type="number"
                  required
                  value={prodForm.stock}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, stock: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#686058]">
                  Low-Stock Alert Threshold
                </label>
                <input
                  type="number"
                  required
                  value={prodForm.lowStockThreshold}
                  onChange={(e) =>
                    setProdForm({
                      ...prodForm,
                      lowStockThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6DFD5]"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Image Path or URL"
                value={prodForm.imageUrl}
                onChange={(e) =>
                  setProdForm({ ...prodForm, imageUrl: e.target.value })
                }
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E6DFD5]"
              />
              <input
                type="text"
                required
                placeholder="Short Description"
                value={prodForm.shortDescription}
                onChange={(e) =>
                  setProdForm({ ...prodForm, shortDescription: e.target.value })
                }
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E6DFD5]"
              />
              <textarea
                required
                rows={3}
                placeholder="Full Product Description"
                value={prodForm.description}
                onChange={(e) =>
                  setProdForm({ ...prodForm, description: e.target.value })
                }
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E6DFD5]"
              />
              <input
                type="text"
                placeholder="Sizes (comma separated)"
                value={prodForm.sizesText}
                onChange={(e) =>
                  setProdForm({ ...prodForm, sizesText: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5]"
              />
              <input
                type="text"
                placeholder="Highlights (comma separated)"
                value={prodForm.highlightsText}
                onChange={(e) =>
                  setProdForm({ ...prodForm, highlightsText: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#E6DFD5]"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs pt-1">
              {[
                { key: "isFeatured", label: "Featured" },
                { key: "isTrending", label: "Trending" },
                { key: "isBestSeller", label: "Best Seller" },
                { key: "isNewArrival", label: "New Arrival" },
              ].map((flag) => (
                <label key={flag.key} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(prodForm[flag.key as keyof typeof prodForm])}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        [flag.key]: e.target.checked,
                      })
                    }
                    className="accent-[#B84A27]"
                  />
                  {flag.label}
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E6DFD5]">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-5 py-2.5 rounded-full border border-[#E6DFD5] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#B84A27] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ORDER UPDATE & RETURN/REFUND MODAL */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setEditingOrder(null)}
          />
          <form
            onSubmit={handleUpdateOrder}
            className="relative z-10 w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl font-semibold">
                Manage {editingOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1.5 rounded-full hover:bg-[#F3EFE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-[#686058] mb-1">
                  Fulfillment Status
                </label>
                <select
                  value={orderUpdate.status}
                  onChange={(e) =>
                    setOrderUpdate({ ...orderUpdate, status: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] bg-white"
                >
                  {[
                    "PLACED",
                    "CONFIRMED",
                    "PACKED",
                    "SHIPPED",
                    "OUT_FOR_DELIVERY",
                    "DELIVERED",
                    "CANCELLED",
                  ].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#686058] mb-1">
                  Courier Partner
                </label>
                <input
                  type="text"
                  value={orderUpdate.courierName}
                  onChange={(e) =>
                    setOrderUpdate({
                      ...orderUpdate,
                      courierName: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#686058] mb-1">
                  Tracking / AWB Number
                </label>
                <input
                  type="text"
                  value={orderUpdate.trackingNumber}
                  onChange={(e) =>
                    setOrderUpdate({
                      ...orderUpdate,
                      trackingNumber: e.target.value,
                    })
                  }
                  placeholder="BLUEDART-12345678"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#686058] mb-1 flex items-center gap-1">
                  <RotateCcw className="w-3.5 h-3.5" />
                  Return / Refund Status
                </label>
                <select
                  value={orderUpdate.returnStatus}
                  onChange={(e) =>
                    setOrderUpdate({
                      ...orderUpdate,
                      returnStatus: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] bg-white"
                >
                  {["NONE", "REQUESTED", "APPROVED", "REFUNDED", "REJECTED"].map(
                    (rs) => (
                      <option key={rs} value={rs}>
                        {rs}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 rounded-full border border-[#E6DFD5] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-xs font-semibold"
              >
                Save & Notify Customer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
