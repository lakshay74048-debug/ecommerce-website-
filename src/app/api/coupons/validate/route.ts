import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeCouponDiscount } from "@/lib/pricing";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.code || "")
      .trim()
      .toUpperCase();
    const subtotal = Number(body.subtotal || 0);

    if (!code) {
      return NextResponse.json(
        { valid: false, message: "Enter a coupon code." },
        { status: 400 }
      );
    }

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (!coupon) {
      return NextResponse.json(
        { valid: false, message: "Coupon code not recognized." },
        { status: 404 }
      );
    }

    const result = computeCouponDiscount(coupon, subtotal);
    return NextResponse.json({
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
    return NextResponse.json(
      { valid: false, message: "Unable to validate coupon." },
      { status: 500 }
    );
  }
}
