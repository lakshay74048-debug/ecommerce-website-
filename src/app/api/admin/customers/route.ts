import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      createdAt: true,
      orders: {
        select: {
          id: true,
          totalAmount: true,
          status: true,
          createdAt: true,
        },
      },
      _count: {
        select: { addresses: true, wishlistItems: true },
      },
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

  return NextResponse.json({ customers: enriched });
}
