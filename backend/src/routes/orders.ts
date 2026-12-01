import { Router } from "express";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { getSessionUser, requireAuthMiddleware, type AuthUser } from "../lib/auth";
import { createOrderSchema } from "../lib/validators";
import { calculateOrderTotals, computeCouponDiscount } from "../lib/pricing";
import {
  createGatewayOrder,
  generateDemoSignature,
  isLiveRazorpayConfigured,
  verifyRazorpaySignature,
} from "../lib/razorpay";
import { dispatchOrderNotifications } from "../lib/notifications";
import { parseJsonSafe } from "../lib/format";

const router = Router();

function generateOrderNumber(): string {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(now.getDate()).padStart(2, "0")}`;
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `KRA-${ymd}-${rand}`;
}

router.post("/coupons/validate", async (req, res) => {
  try {
    const code = String(req.body.code || "").trim().toUpperCase();
    const subtotal = Number(req.body.subtotal || 0);

    if (!code) {
      res.status(400).json({ valid: false, message: "Enter a coupon code." });
      return;
    }

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (!coupon) {
      res.status(404).json({ valid: false, message: "Coupon code not recognized." });
      return;
    }

    const result = computeCouponDiscount(coupon, subtotal);
    res.json({
      ...result,
      coupon: result.valid
        ? {
            code: coupon.code,
            description: coupon.description,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
          }
        : null,
    });
  } catch (err) {
    console.error("Coupon validate error:", err);
    res.status(500).json({ valid: false, message: "Unable to validate coupon." });
  }
});

router.get("/orders", requireAuthMiddleware, async (req, res) => {
  const user = (req as typeof req & { authUser: AuthUser }).authUser;
  const scope = req.query.scope;
  const isAdminScope = scope === "admin" && user.role === "ADMIN";

  const orders = await prisma.order.findMany({
    where: isAdminScope ? {} : { userId: user.id },
    include: {
      items: true,
      user: { select: { id: true, name: true, email: true, mobile: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  res.json({ orders });
});

router.get("/orders/track", async (req, res) => {
  const orderNumber = String(req.query.orderNumber || "").trim().toUpperCase();
  if (!orderNumber) {
    res.status(400).json({ error: "Order number is required." });
    return;
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });

  if (!order) {
    res.status(404).json({ error: "No order found matching that order number." });
    return;
  }

  res.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      trackingNumber: order.trackingNumber,
      courierName: order.courierName,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      paymentMaskedRef: order.paymentMaskedRef,
      totalAmount: order.totalAmount,
      subtotal: order.subtotal,
      couponDiscount: order.couponDiscount,
      shippingFee: order.shippingFee,
      codFee: order.codFee,
      returnStatus: order.returnStatus,
      returnReason: order.returnReason,
      timeline: order.timeline,
      shippingAddress: order.shippingAddress,
      createdAt: order.createdAt,
      items: order.items,
    },
  });
});

router.get("/orders/:id", async (req, res) => {
  const id = String(req.params.id);
  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id }] },
    include: {
      items: true,
      notifications: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json({ order });
});

router.post("/orders", async (req, res) => {
  try {
    const user = await getSessionUser(req);
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid checkout details" });
      return;
    }

    const d = parsed.data;
    const billingAddress = d.sameAsShipping
      ? d.shippingAddress
      : d.billingAddress || d.shippingAddress;

    const contactEmail = user?.email || d.guestEmail || "";
    const contactPhone = user?.mobile || d.guestPhone || d.shippingAddress.phone;

    if (!user && !contactEmail && !contactPhone) {
      res.status(400).json({ error: "Guest checkout requires an email or mobile number." });
      return;
    }

    const productIds = [...new Set(d.items.map((i) => i.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));
    const pricedItems: Array<{
      productId: string;
      productName: string;
      productSlug: string;
      productImage: string;
      sku: string;
      variantSummary: string;
      quantity: number;
      unitPrice: number;
      mrp: number;
      totalPrice: number;
    }> = [];

    for (const item of d.items) {
      const product = productMap.get(item.productId);
      if (!product) {
        res.status(400).json({ error: "One or more products in your cart are no longer available." });
        return;
      }
      if (product.stock < item.quantity) {
        res.status(400).json({ error: `Only ${product.stock} unit(s) left for ${product.name}.` });
        return;
      }
      const images = parseJsonSafe<string[]>(product.images, []);
      pricedItems.push({
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        productImage: images[0] || "/images/categories/apparel.svg",
        sku: product.sku,
        variantSummary: item.variantSummary || "",
        quantity: item.quantity,
        unitPrice: product.price,
        mrp: product.mrp,
        totalPrice: product.price * item.quantity,
      });
    }

    const preliminarySubtotal = pricedItems.reduce((sum, item) => sum + item.totalPrice, 0);

    let appliedCouponCode: string | null = null;
    let couponDiscount = 0;

    if (d.couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: d.couponCode.trim().toUpperCase() },
      });
      if (!coupon) {
        res.status(400).json({ error: "Invalid coupon code." });
        return;
      }
      const couponCheck = computeCouponDiscount(coupon, preliminarySubtotal);
      if (!couponCheck.valid) {
        res.status(400).json({ error: couponCheck.message });
        return;
      }
      appliedCouponCode = coupon.code;
      couponDiscount = couponCheck.discount;
    }

    const totals = calculateOrderTotals({
      items: pricedItems.map((i) => ({
        price: i.unitPrice,
        mrp: i.mrp,
        quantity: i.quantity,
      })),
      couponDiscount,
      paymentMethod: d.paymentMethod,
    });

    const orderNumber = generateOrderNumber();
    const isCod = d.paymentMethod === "COD";

    const gatewayInfo = isCod
      ? null
      : await createGatewayOrder({
          amountInRupees: totals.totalAmount,
          receipt: orderNumber,
          notes: { orderNumber, paymentMethod: d.paymentMethod },
        });

    const timeline = [
      {
        status: "PLACED",
        timestamp: new Date().toISOString(),
        note: `Order placed via ${d.paymentMethod}`,
      },
      ...(isCod
        ? [
            {
              status: "CONFIRMED",
              timestamp: new Date().toISOString(),
              note: "Cash on Delivery confirmed",
            },
          ]
        : []),
    ];

    const createdOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: user?.id ?? null,
          guestEmail: contactEmail || null,
          guestPhone: contactPhone || null,
          shippingAddress: JSON.stringify(d.shippingAddress),
          billingAddress: JSON.stringify(billingAddress),
          status: isCod ? "CONFIRMED" : "PLACED",
          paymentMethod: d.paymentMethod,
          paymentStatus: isCod ? "COD_PENDING" : "PENDING",
          gatewayProvider: isCod ? "COD" : gatewayInfo!.mode,
          gatewayOrderId: gatewayInfo?.gatewayOrderId ?? null,
          paymentMaskedRef: isCod ? "Cash on Delivery" : null,
          subtotal: totals.subtotal,
          productDiscount: totals.productDiscount,
          couponCode: appliedCouponCode,
          couponDiscount: totals.couponDiscount,
          shippingFee: totals.shippingFee,
          codFee: totals.codFee,
          taxAmount: totals.taxAmount,
          totalAmount: totals.totalAmount,
          notes: d.notes || null,
          timeline: JSON.stringify(timeline),
          items: { create: pricedItems },
        },
        include: { items: true },
      });

      if (isCod) {
        for (const item of pricedItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { decrement: item.quantity },
              soldCount: { increment: item.quantity },
            },
          });
        }
        if (appliedCouponCode) {
          await tx.coupon.update({
            where: { code: appliedCouponCode },
            data: { usedCount: { increment: 1 } },
          });
        }
      }

      return order;
    });

    if (isCod) {
      await dispatchOrderNotifications({
        userId: user?.id,
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        email: contactEmail,
        phone: contactPhone,
        subject: `Order Confirmed: ${createdOrder.orderNumber}`,
        message: `Your COD order ${createdOrder.orderNumber} for ₹${createdOrder.totalAmount.toLocaleString("en-IN")} is confirmed!`,
      });
    }

    res.status(201).json({ order: createdOrder, gateway: gatewayInfo });
  } catch (err) {
    console.error("Create order error:", err);
    res.status(500).json({ error: "Unable to place order right now." });
  }
});

router.patch("/orders/:id", requireAuthMiddleware, async (req, res) => {
  const user = (req as typeof req & { authUser: AuthUser }).authUser;
  const id = String(req.params.id);
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const body = req.body;

  if (user.role !== "ADMIN") {
    if (order.userId !== user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    if (body.action === "REQUEST_RETURN") {
      if (order.status !== "DELIVERED") {
        res.status(400).json({ error: "Returns can only be requested for delivered orders." });
        return;
      }
      const updated = await prisma.order.update({
        where: { id },
        data: {
          returnStatus: "REQUESTED",
          returnReason: String(body.returnReason || "Size / fit / preference issue"),
        },
      });
      res.json({ order: updated });
      return;
    }
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const timeline = parseJsonSafe<Array<{ status: string; timestamp: string; note: string }>>(
    order.timeline,
    []
  );

  const updates: Record<string, unknown> = {};
  if (body.status && body.status !== order.status) {
    updates.status = body.status;
    timeline.push({
      status: body.status,
      timestamp: new Date().toISOString(),
      note:
        body.statusNote ||
        `Order marked ${String(body.status).replaceAll("_", " ").toLowerCase()} by admin`,
    });
    updates.timeline = JSON.stringify(timeline);
  }
  if (body.trackingNumber !== undefined) updates.trackingNumber = body.trackingNumber;
  if (body.courierName !== undefined) updates.courierName = body.courierName;
  if (body.paymentStatus !== undefined) updates.paymentStatus = body.paymentStatus;

  if (body.returnStatus !== undefined) {
    updates.returnStatus = body.returnStatus;
    if (body.returnStatus === "REFUNDED") {
      updates.paymentStatus = "REFUNDED";
      updates.refundAmount = body.refundAmount ?? order.totalAmount;
    }
  }

  const updated = await prisma.order.update({
    where: { id },
    data: updates,
    include: { items: true },
  });

  if (body.status && body.status !== order.status) {
    await dispatchOrderNotifications({
      userId: updated.userId,
      orderId: updated.id,
      orderNumber: updated.orderNumber,
      email: updated.guestEmail,
      phone: updated.guestPhone,
      subject: `Order ${updated.orderNumber} Update: ${updated.status}`,
      message: `Your KAIRA order ${updated.orderNumber} status is now ${updated.status}${
        updated.trackingNumber ? ` (Tracking: ${updated.trackingNumber})` : ""
      }.`,
    });
  }

  res.json({ order: updated });
});

const demoAuthSchema = z.object({ gatewayOrderId: z.string().min(1) });

router.post("/payments/demo-authorize", (req, res) => {
  if (isLiveRazorpayConfigured()) {
    res.status(403).json({ error: "Demo authorization disabled when live Razorpay keys are set." });
    return;
  }

  const parsed = demoAuthSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid gateway order ID" });
    return;
  }

  const gatewayPaymentId = `pay_demo_${crypto.randomBytes(8).toString("hex")}`;
  const signature = generateDemoSignature(parsed.data.gatewayOrderId, gatewayPaymentId);

  res.json({
    gatewayOrderId: parsed.data.gatewayOrderId,
    gatewayPaymentId,
    signature,
  });
});

const verifySchema = z.object({
  orderId: z.string().min(1),
  gatewayOrderId: z.string().min(1),
  gatewayPaymentId: z.string().min(1),
  signature: z.string().min(1),
  paymentMaskedRef: z.string().max(80).optional(),
});

router.post("/payments/verify", async (req, res) => {
  try {
    const parsed = verifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Missing payment verification fields." });
      return;
    }

    const { orderId, gatewayOrderId, gatewayPaymentId, signature, paymentMaskedRef } =
      parsed.data;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      res.status(404).json({ error: "Order not found." });
      return;
    }
    if (order.paymentStatus === "PAID") {
      res.json({ verified: true, order });
      return;
    }
    if (order.gatewayOrderId !== gatewayOrderId) {
      res.status(400).json({ error: "Gateway order mismatch." });
      return;
    }

    const mode = order.gatewayProvider === "RAZORPAY" ? "RAZORPAY" : "RAZORPAY_DEMO";
    const isValid = verifyRazorpaySignature({
      gatewayOrderId,
      gatewayPaymentId,
      signature,
      mode,
    });

    if (!isValid) {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: "FAILED" },
      });
      res.status(400).json({ error: "Payment signature verification failed." });
      return;
    }

    const existingTimeline = parseJsonSafe<Array<{ status: string; timestamp: string; note: string }>>(
      order.timeline,
      []
    );
    const nextTimeline = [
      ...existingTimeline,
      {
        status: "CONFIRMED",
        timestamp: new Date().toISOString(),
        note: `Payment verified (${paymentMaskedRef || order.paymentMethod})`,
      },
    ];

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "PAID",
          status: "CONFIRMED",
          gatewayPaymentId,
          paymentMaskedRef: paymentMaskedRef || `${order.paymentMethod} Verified`,
          timeline: JSON.stringify(nextTimeline),
        },
        include: { items: true },
      });

      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { decrement: item.quantity },
            soldCount: { increment: item.quantity },
          },
        });
      }

      if (order.couponCode) {
        await tx.coupon.update({
          where: { code: order.couponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      return updated;
    });

    await dispatchOrderNotifications({
      userId: updatedOrder.userId,
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      email: updatedOrder.guestEmail,
      phone: updatedOrder.guestPhone,
      subject: `Order Confirmed: ${updatedOrder.orderNumber}`,
      message: `Payment received! Your KAIRA order ${updatedOrder.orderNumber} for ₹${updatedOrder.totalAmount.toLocaleString("en-IN")} is confirmed.`,
    });

    res.json({ verified: true, order: updatedOrder });
  } catch (err) {
    console.error("Payment verify error:", err);
    res.status(500).json({ error: "Unable to verify payment." });
  }
});

export default router;
