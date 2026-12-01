import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAdminMiddleware } from "../lib/auth";
import { couponInputSchema } from "../lib/validators";

const router = Router();
router.use(requireAdminMiddleware);

router.get("/overview", async (_req, res) => {
  const [orders, products, customerCount, notifications] = await Promise.all([
    prisma.order.findMany({
      include: {
        items: {
          include: {
            product: { select: { category: { select: { name: true } } } },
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
    prisma.notificationLog.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
  ]);

  const validOrders = orders.filter((o) => o.status !== "CANCELLED");
  const totalRevenue = validOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalOrders = orders.length;
  const averageOrderValue =
    validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

  const pendingReturns = orders.filter(
    (o) => o.returnStatus === "REQUESTED" || o.returnStatus === "APPROVED"
  ).length;
  const lowStockProducts = products.filter((p) => p.stock <= p.lowStockThreshold);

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

  res.json({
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
});

router.get("/coupons", async (_req, res) => {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  res.json({ coupons });
});

router.post("/coupons", async (req, res) => {
  try {
    const parsed = couponInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid coupon data" });
      return;
    }
    const d = parsed.data;
    const coupon = await prisma.coupon.create({
      data: {
        code: d.code,
        description: d.description,
        discountType: d.discountType,
        discountValue: d.discountValue,
        minOrderAmount: d.minOrderAmount,
        maxDiscount: d.maxDiscount ?? null,
        usageLimit: d.usageLimit ?? null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        isActive: d.isActive,
      },
    });
    res.status(201).json({ coupon });
  } catch (err) {
    console.error("Create coupon error:", err);
    res.status(400).json({ error: "Unable to create coupon (code may already exist)." });
  }
});

router.patch("/coupons/:id", async (req, res) => {
  const id = String(req.params.id);
  const body = req.body;
  const coupon = await prisma.coupon.update({
    where: { id },
    data: {
      isActive: body.isActive,
      description: body.description,
      discountValue: body.discountValue,
      minOrderAmount: body.minOrderAmount,
      maxDiscount: body.maxDiscount,
    },
  });
  res.json({ coupon });
});

router.delete("/coupons/:id", async (req, res) => {
  await prisma.coupon.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

router.get("/customers", async (_req, res) => {
  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      createdAt: true,
      orders: { select: { id: true, totalAmount: true, status: true, createdAt: true } },
      _count: { select: { addresses: true, wishlistItems: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const enriched = customers.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    mobile: c.mobile,
    createdAt: c.createdAt,
    orderCount: c.orders.length,
    totalSpend: c.orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((s, o) => s + o.totalAmount, 0),
    savedAddresses: c._count.addresses,
    wishlistCount: c._count.wishlistItems,
  }));

  res.json({ customers: enriched });
});

export default router;
