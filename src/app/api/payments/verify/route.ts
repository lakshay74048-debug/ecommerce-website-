import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { dispatchOrderNotifications } from "@/lib/notifications";
import { parseJsonSafe } from "@/lib/format";
import { z } from "zod";

const verifySchema = z.object({
  orderId: z.string().min(1),
  gatewayOrderId: z.string().min(1),
  gatewayPaymentId: z.string().min(1),
  signature: z.string().min(1),
  paymentMaskedRef: z.string().max(80).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Missing payment verification fields." },
        { status: 400 }
      );
    }

    const { orderId, gatewayOrderId, gatewayPaymentId, signature, paymentMaskedRef } =
      parsed.data;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.paymentStatus === "PAID") {
      return NextResponse.json({ verified: true, order });
    }

    if (order.gatewayOrderId !== gatewayOrderId) {
      return NextResponse.json(
        { error: "Gateway order mismatch." },
        { status: 400 }
      );
    }

    const mode =
      order.gatewayProvider === "RAZORPAY" ? "RAZORPAY" : "RAZORPAY_DEMO";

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
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const existingTimeline = parseJsonSafe<
      Array<{ status: string; timestamp: string; note: string }>
    >(order.timeline, []);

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
      message: `Payment received! Your KAIRA order ${updatedOrder.orderNumber} for ₹${updatedOrder.totalAmount.toLocaleString(
        "en-IN"
      )} is confirmed.`,
    });

    return NextResponse.json({ verified: true, order: updatedOrder });
  } catch (err) {
    console.error("Payment verify error:", err);
    return NextResponse.json(
      { error: "Unable to verify payment." },
      { status: 500 }
    );
  }
}
