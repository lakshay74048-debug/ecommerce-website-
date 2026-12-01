import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { productInputSchema } from "@/lib/validators";
import { slugify } from "@/lib/format";
import { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = sp.get("q")?.trim() || "";
    const category = sp.get("category")?.trim() || "";
    const brand = sp.get("brand")?.trim() || "";
    const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined;
    const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined;
    const minRating = sp.get("minRating")
      ? Number(sp.get("minRating"))
      : undefined;
    const inStock = sp.get("inStock") === "true";
    const featured = sp.get("featured") === "true";
    const trending = sp.get("trending") === "true";
    const bestSeller = sp.get("bestSeller") === "true";
    const newArrival = sp.get("newArrival") === "true";
    const suggest = sp.get("suggest") === "1";
    const includeInactive = sp.get("includeInactive") === "true";
    const sort = sp.get("sort") || "featured";
    const limit = sp.get("limit") ? Math.min(Number(sp.get("limit")), 100) : 48;

    const where: Prisma.ProductWhereInput = {};
    if (!includeInactive) where.isActive = true;

    if (q) {
      where.OR = [
        { name: { contains: q } },
        { brand: { contains: q } },
        { shortDescription: { contains: q } },
        { sku: { contains: q } },
      ];
    }

    if (category && category !== "all") {
      where.category = { slug: category };
    }
    if (brand && brand !== "all") {
      where.brand = brand;
    }
    if (minPrice !== undefined && !Number.isNaN(minPrice)) {
      where.price = { ...(where.price as object), gte: minPrice };
    }
    if (maxPrice !== undefined && !Number.isNaN(maxPrice)) {
      where.price = { ...(where.price as object), lte: maxPrice };
    }
    if (minRating !== undefined && !Number.isNaN(minRating)) {
      where.ratingAvg = { gte: minRating };
    }
    if (inStock) {
      where.stock = { gt: 0 };
    }
    if (featured) where.isFeatured = true;
    if (trending) where.isTrending = true;
    if (bestSeller) where.isBestSeller = true;
    if (newArrival) where.isNewArrival = true;

    if (suggest) {
      const suggestions = await prisma.product.findMany({
        where,
        take: 6,
        select: {
          id: true,
          name: true,
          slug: true,
          brand: true,
          price: true,
          mrp: true,
          discountPercent: true,
          images: true,
          category: { select: { name: true, slug: true } },
        },
      });
      return NextResponse.json({ suggestions });
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [
      { isFeatured: "desc" },
      { soldCount: "desc" },
    ];

    switch (sort) {
      case "price-asc":
        orderBy = [{ price: "asc" }];
        break;
      case "price-desc":
        orderBy = [{ price: "desc" }];
        break;
      case "newest":
        orderBy = [{ isNewArrival: "desc" }, { createdAt: "desc" }];
        break;
      case "bestselling":
        orderBy = [{ soldCount: "desc" }];
        break;
      case "rating":
        orderBy = [{ ratingAvg: "desc" }, { reviewCount: "desc" }];
        break;
      default:
        orderBy = [{ isFeatured: "desc" }, { soldCount: "desc" }];
    }

    const [products, allBrands] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.product.findMany({
        where: { isActive: true },
        select: { brand: true },
        distinct: ["brand"],
      }),
    ]);

    return NextResponse.json({
      products,
      brands: allBrands.map((b) => b.brand).sort(),
    });
  } catch (err) {
    console.error("Products GET error:", err);
    return NextResponse.json(
      { error: "Failed to fetch products." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = productInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const mrp = Math.max(d.mrp, d.price);
    const discountPercent = Math.round(((mrp - d.price) / mrp) * 100);
    const slug = d.slug ? slugify(d.slug) : `${slugify(d.name)}-${Date.now().toString(36).slice(-4)}`;

    const product = await prisma.product.create({
      data: {
        name: d.name,
        slug,
        sku: d.sku,
        brand: d.brand,
        shortDescription: d.shortDescription,
        description: d.description,
        price: d.price,
        mrp,
        discountPercent,
        stock: d.stock,
        lowStockThreshold: d.lowStockThreshold,
        categoryId: d.categoryId,
        images: JSON.stringify(d.images),
        variants: JSON.stringify({ sizes: d.sizes, colors: d.colors }),
        highlights: JSON.stringify(d.highlights),
        isFeatured: d.isFeatured,
        isTrending: d.isTrending,
        isBestSeller: d.isBestSeller,
        isNewArrival: d.isNewArrival,
        isActive: d.isActive,
      },
      include: { category: true },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("Product POST error:", err);
    return NextResponse.json(
      { error: "Unable to create product. SKU or slug may already exist." },
      { status: 400 }
    );
  }
}
