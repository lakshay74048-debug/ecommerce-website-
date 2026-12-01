import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { createOrderSchema } from "@/lib/validators";
import { calculateOrderTotals, computeCouponDiscount } from "@/lib/pricing";
import { createGatewayOrder } from "@/lib/razorpay";
import { dispatchOrderNotifications } from "@/lib/notifications";
import { parseJsonSafe } from "@/lib/format";
import crypto from "crypto";

function generateOrderNumber(): string {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(now.getDate()).padStart(2, "0")}`;
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `KRA-${ymd}-${rand}`;
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const scope = req.nextUrl.searchParams.get("scope");
  const isAdminScope = scope === "admin" && user.role === "ADMIN";

  const orders = await prisma.order.findMany({
    where: isAdminScope ? {} : { userId: user.id },
    include: {
      items: true,
      user: { select: { id: true, name: true, email: true, mobile: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid checkout details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const billingAddress = d.sameAsShipping
      ? d.shippingAddress
      : d.billingAddress || d.shippingAddress;

    const contactEmail = user?.email || d.guestEmail || "";
    const contactPhone = user?.mobile || d.guestPhone || d.shippingAddress.phone;

    if (!user && !contactEmail && !contactPhone) {
      return NextResponse.json(
        { error: "Guest checkout requires an email or mobile number." },
        { status: 400 }
      );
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
        return NextResponse.json(
          { error: "One or more products in your cart are no longer available." },
          { status: 400 }
        );
      }
      if (product.stock < item.quantity) {
        return NextResponse.json(
          {
            error: `Only ${product.stock} unit(s) left for ${product.name}.`,
          },
          { status: 400 }
        );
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

    const preliminarySubtotal = pricedItems.reduce(
      (sum, item) => sum + item.totalPrice,
      0
    );

    let appliedCouponCode: string | null = null;
    let couponDiscount = 0;

    if (d.couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: d.couponCode.trim().toUpperCase() },
      });
      if (!coupon) {
        return NextResponse.json(
          { error: "Invalid coupon code." },
          { status: 400 }
        );
      }
      const couponCheck = computeCouponDiscount(coupon, preliminarySubtotal);
      if (!couponCheck.valid) {
        return NextResponse.json(
          { error: couponCheck.message },
          { status: 400 }
        );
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
          items: {
            create: pricedItems,
          },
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
        message: `Your COD order ${createdOrder.orderNumber} for ₹${createdOrder.totalAmount.toLocaleString(
          "en-IN"
        )} is confirmed!`,
      });
    }

    return NextResponse.json(
      {
        order: createdOrder,
        gateway: gatewayInfo,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json(
      { error: "Unable to place order right now." },
      { status: 500 }
    );
  }
}
