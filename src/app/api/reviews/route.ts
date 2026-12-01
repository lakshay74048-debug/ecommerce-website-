import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { reviewSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review" },
        { status: 400 }
      );
    }

    const { productId, authorName, rating, title, comment } = parsed.data;

    let isVerifiedPurchase = false;
    if (user) {
      const purchased = await prisma.orderItem.findFirst({
        where: {
          productId,
          order: { userId: user.id, status: { not: "CANCELLED" } },
        },
      });
      isVerifiedPurchase = Boolean(purchased);
    }

    const review = await prisma.review.create({
      data: {
        productId,
        userId: user?.id ?? null,
        authorName: user?.name || authorName,
        rating,
        title,
        comment,
        isVerifiedPurchase,
      },
    });

    const stats = await prisma.review.aggregate({
      where: { productId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await prisma.product.update({
      where: { id: productId },
      data: {
        ratingAvg: Number((stats._avg.rating ?? rating).toFixed(1)),
        reviewCount: stats._count.rating,
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    console.error("Review POST error:", err);
    return NextResponse.json(
      { error: "Unable to submit review." },
      { status: 500 }
    );
  }
}
