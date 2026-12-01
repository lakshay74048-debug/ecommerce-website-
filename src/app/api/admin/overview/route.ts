import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [orders, products, customerCount, notifications] = await Promise.all([
    prisma.order.findMany({
      include: {
        items: {
          include: {
            product: {
              select: { category: { select: { name: true } } },
            },
          },
        },
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: { select: { name: true } } },
      orderBy: { stock: "asc" },
    }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.notificationLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  const validOrders = orders.filter((o) => o.status !== "CANCELLED");
  const totalRevenue = validOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalOrders = orders.length;
  const averageOrderValue =
    validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

  const pendingReturns = orders.filter(
    (o) => o.returnStatus === "REQUESTED" || o.returnStatus === "APPROVED"
  ).length;

  const lowStockProducts = products.filter(
    (p) => p.stock <= p.lowStockThreshold
  );

  // Build 10-day revenue series
  const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
  for (let i = 9; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    dailyMap.set(key, { date: label, revenue: 0, orders: 0 });
  }

  for (const o of validOrders) {
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    const entry = dailyMap.get(key);
    if (entry) {
      entry.revenue += o.totalAmount;
      entry.orders += 1;
    }
  }

  // Category revenue breakdown
  const catRevMap = new Map<string, number>();
  for (const o of validOrders) {
    for (const item of o.items) {
      const catName = item.product?.category?.name || "Other";
      catRevMap.set(catName, (catRevMap.get(catName) || 0) + item.totalPrice);
    }
  }

  const categoryBreakdown = Array.from(catRevMap.entries())
    .map(([name, revenue]) => ({ name, revenue }))
    .sort((a, b) => b.revenue - a.revenue);

  return NextResponse.json({
    kpis: {
      totalRevenue,
      totalOrders,
      averageOrderValue,
      customerCount,
      pendingReturns,
      lowStockCount: lowStockProducts.length,
    },
    dailySeries: Array.from(dailyMap.values()),
    categoryBreakdown,
    lowStockProducts,
    recentOrders: orders.slice(0, 10),
    notifications,
  });
}
