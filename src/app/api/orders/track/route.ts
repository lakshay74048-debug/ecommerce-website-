import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const orderNumber = req.nextUrl.searchParams.get("orderNumber")?.trim().toUpperCase();
  if (!orderNumber) {
    return NextResponse.json(
      { error: "Order number is required." },
      { status: 400 }
    );
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json(
      { error: "No order found matching that order number." },
      { status: 404 }
    );
  }

  return NextResponse.json({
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
}
