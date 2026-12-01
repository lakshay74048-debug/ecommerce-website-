import { prisma } from "./prisma";

export async function dispatchOrderNotifications(params: {
  userId?: string | null;
  orderId: string;
  orderNumber: string;
  email?: string | null;
  phone?: string | null;
  subject: string;
  message: string;
}) {
  const logs: Array<{
    userId: string | null;
    orderId: string;
    channel: string;
    recipient: string;
    subject: string;
    message: string;
    status: string;
  }> = [];

  if (params.email) {
    logs.push({
      userId: params.userId ?? null,
      orderId: params.orderId,
      channel: "EMAIL",
      recipient: params.email,
      subject: params.subject,
      message: params.message,
      status: "SENT",
    });
  }

  if (params.phone) {
    logs.push({
      userId: params.userId ?? null,
      orderId: params.orderId,
      channel: "WHATSAPP",
      recipient: params.phone,
      subject: params.subject,
      message: `${params.message} Track at /track-order?order=${params.orderNumber}`,
      status: "SENT",
    });
  }

  if (logs.length > 0) {
    await prisma.notificationLog.createMany({ data: logs });
  }
}
