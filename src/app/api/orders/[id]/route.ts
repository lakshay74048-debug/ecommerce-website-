import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { parseJsonSafe } from "@/lib/format";
import { dispatchOrderNotifications } from "@/lib/notifications";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id }] },
    include: {
      items: true,
      notifications: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const body = await req.json();

  // Customer self-service: request return on a DELIVERED order
  if (user.role !== "ADMIN") {
    if (order.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (body.action === "REQUEST_RETURN") {
      if (order.status !== "DELIVERED") {
        return NextResponse.json(
          { error: "Returns can only be requested for delivered orders." },
          { status: 400 }
        );
      }
      const updated = await prisma.order.update({
        where: { id },
        data: {
          returnStatus: "REQUESTED",
          returnReason: String(body.returnReason || "Size / fit / preference issue"),
        },
      });
      return NextResponse.json({ order: updated });
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Admin updates: order status, courier/tracking, return/refund status
  const timeline = parseJsonSafe<
    Array<{ status: string; timestamp: string; note: string }>
  >(order.timeline, []);

  const updates: Record<string, unknown> = {};
  if (body.status && body.status !== order.status) {
    updates.status = body.status;
    timeline.push({
      status: body.status,
      timestamp: new Date().toISOString(),
      note:
        body.statusNote ||
        `Order marked ${body.status.replaceAll("_", " ").toLowerCase()} by admin`,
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

  return NextResponse.json({ order: updated });
}
