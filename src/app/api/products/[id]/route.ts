import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
    },
    include: {
      category: true,
      reviews: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const related = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      isActive: true,
    },
    take: 4,
    include: { category: true },
  });

  return NextResponse.json({ product, related });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const body = await req.json();
  const nextPrice = body.price !== undefined ? Number(body.price) : existing.price;
  const nextMrp = Math.max(
    body.mrp !== undefined ? Number(body.mrp) : existing.mrp,
    nextPrice
  );
  const discountPercent = Math.round(((nextMrp - nextPrice) / nextMrp) * 100);

  const updated = await prisma.product.update({
    where: { id },
    data: {
      name: body.name ?? existing.name,
      sku: body.sku ?? existing.sku,
      brand: body.brand ?? existing.brand,
      shortDescription: body.shortDescription ?? existing.shortDescription,
      description: body.description ?? existing.description,
      price: nextPrice,
      mrp: nextMrp,
      discountPercent,
      stock: body.stock !== undefined ? Number(body.stock) : existing.stock,
      lowStockThreshold:
        body.lowStockThreshold !== undefined
          ? Number(body.lowStockThreshold)
          : existing.lowStockThreshold,
      categoryId: body.categoryId ?? existing.categoryId,
      images: body.images ? JSON.stringify(body.images) : existing.images,
      variants:
        body.sizes !== undefined || body.colors !== undefined
          ? JSON.stringify({
              sizes: body.sizes ?? [],
              colors: body.colors ?? [],
            })
          : existing.variants,
      highlights: body.highlights
        ? JSON.stringify(body.highlights)
        : existing.highlights,
      isFeatured: body.isFeatured ?? existing.isFeatured,
      isTrending: body.isTrending ?? existing.isTrending,
      isBestSeller: body.isBestSeller ?? existing.isBestSeller,
      isNewArrival: body.isNewArrival ?? existing.isNewArrival,
      isActive: body.isActive ?? existing.isActive,
    },
    include: { category: true },
  });

  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const orderCount = await prisma.orderItem.count({ where: { productId: id } });
  if (orderCount > 0) {
    // Soft-archive if referenced by historical orders so order history stays intact
    await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
    return NextResponse.json({ archived: true });
  }

  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
