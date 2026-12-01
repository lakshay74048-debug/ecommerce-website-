import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const productCount = await prisma.product.count();
    return NextResponse.json({ ok: true, productCount });
  } catch (err) {
    console.error("Health check error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
