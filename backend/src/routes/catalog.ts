import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { getSessionUser, requireAdminMiddleware } from "../lib/auth";
import { productInputSchema, reviewSchema } from "../lib/validators";
import { slugify } from "../lib/format";

const router = Router();

// Single aggregated endpoint for Homepage SSR
router.get("/storefront/home", async (_req, res) => {
  try {
    const [categories, featuredProducts, trendingProducts, newArrivals, reviews] =
      await Promise.all([
        prisma.category.findMany({
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
          include: {
            _count: { select: { products: { where: { isActive: true } } } },
          },
        }),
        prisma.product.findMany({
          where: { isActive: true, isFeatured: true },
          take: 4,
          orderBy: { soldCount: "desc" },
          include: { category: true },
        }),
        prisma.product.findMany({
          where: {
            isActive: true,
            OR: [{ isTrending: true }, { isBestSeller: true }],
          },
          take: 4,
          orderBy: { soldCount: "desc" },
          include: { category: true },
        }),
        prisma.product.findMany({
          where: { isActive: true, isNewArrival: true },
          take: 4,
          orderBy: { createdAt: "desc" },
          include: { category: true },
        }),
        prisma.review.findMany({
          where: { rating: { gte: 5 } },
          take: 3,
          orderBy: { createdAt: "desc" },
          include: { product: { select: { name: true, slug: true } } },
        }),
      ]);

    res.json({
      categories,
      featuredProducts,
      trendingProducts,
      newArrivals,
      reviews,
    });
  } catch (err) {
    console.error("Home feed error:", err);
    res.status(500).json({ error: "Failed to load storefront home feed." });
  }
});

// Categories
router.get("/categories", async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: { displayOrder: "asc" },
    include: {
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });
  res.json({ categories });
});

const categorySchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().optional(),
  description: z.string().trim().min(4),
  image: z.string().trim().default("/images/categories/apparel.svg"),
  displayOrder: z.number().int().default(10),
  isActive: z.boolean().default(true),
});

router.post("/categories", requireAdminMiddleware, async (req, res) => {
  try {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid category" });
      return;
    }

    const slug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.name);
    const category = await prisma.category.create({
      data: {
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        image: parsed.data.image,
        displayOrder: parsed.data.displayOrder,
        isActive: parsed.data.isActive,
      },
    });
    res.status(201).json({ category });
  } catch (err) {
    console.error("Category create error:", err);
    res.status(400).json({ error: "Unable to create category (slug may already exist)." });
  }
});

router.patch("/categories/:id", requireAdminMiddleware, async (req, res) => {
  const id = String(req.params.id);
  const body = req.body;
  const updated = await prisma.category.update({
    where: { id },
    data: {
      name: body.name,
      description: body.description,
      image: body.image,
      displayOrder: body.displayOrder,
      isActive: body.isActive,
    },
  });
  res.json({ category: updated });
});

router.delete("/categories/:id", requireAdminMiddleware, async (req, res) => {
  const id = String(req.params.id);
  const productCount = await prisma.product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    res.status(400).json({ error: "Cannot delete category that still contains products." });
    return;
  }
  await prisma.category.delete({ where: { id } });
  res.json({ ok: true });
});

// Products
router.get("/products", async (req, res) => {
  try {
    const sp = req.query;
    const q = typeof sp.q === "string" ? sp.q.trim() : "";
    const category = typeof sp.category === "string" ? sp.category.trim() : "";
    const brand = typeof sp.brand === "string" ? sp.brand.trim() : "";
    const minPrice = sp.minPrice ? Number(sp.minPrice) : undefined;
    const maxPrice = sp.maxPrice ? Number(sp.maxPrice) : undefined;
    const minRating = sp.minRating ? Number(sp.minRating) : undefined;
    const inStock = sp.inStock === "true";
    const featured = sp.featured === "true";
    const trending = sp.trending === "true";
    const bestSeller = sp.bestSeller === "true";
    const newArrival = sp.newArrival === "true";
    const suggest = sp.suggest === "1";
    const includeInactive = sp.includeInactive === "true";
    const sort = typeof sp.sort === "string" ? sp.sort : "featured";
    const limit = sp.limit ? Math.min(Number(sp.limit), 100) : 48;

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

    if (category && category !== "all") where.category = { slug: category };
    if (brand && brand !== "all") where.brand = brand;
    if (minPrice !== undefined && !Number.isNaN(minPrice)) {
      where.price = { ...(where.price as object), gte: minPrice };
    }
    if (maxPrice !== undefined && !Number.isNaN(maxPrice)) {
      where.price = { ...(where.price as object), lte: maxPrice };
    }
    if (minRating !== undefined && !Number.isNaN(minRating)) {
      where.ratingAvg = { gte: minRating };
    }
    if (inStock) where.stock = { gt: 0 };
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
      res.json({ suggestions });
      return;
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

    res.json({
      products,
      brands: allBrands.map((b) => b.brand).sort(),
    });
  } catch (err) {
    console.error("Products GET error:", err);
    res.status(500).json({ error: "Failed to fetch products." });
  }
});

router.post("/products", requireAdminMiddleware, async (req, res) => {
  try {
    const parsed = productInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid product data" });
      return;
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

    res.status(201).json({ product });
  } catch (err) {
    console.error("Product POST error:", err);
    res.status(400).json({ error: "Unable to create product. SKU or slug may already exist." });
  }
});

router.get("/products/:id", async (req, res) => {
  const id = String(req.params.id);
  const product = await prisma.product.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    include: {
      category: true,
      reviews: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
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

  res.json({ product, related });
});

router.patch("/products/:id", requireAdminMiddleware, async (req, res) => {
  const id = String(req.params.id);
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const body = req.body;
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

  res.json({ product: updated });
});

router.delete("/products/:id", requireAdminMiddleware, async (req, res) => {
  const id = String(req.params.id);
  const orderCount = await prisma.orderItem.count({ where: { productId: id } });
  if (orderCount > 0) {
    await prisma.product.update({ where: { id }, data: { isActive: false } });
    res.json({ archived: true });
    return;
  }
  await prisma.product.delete({ where: { id } });
  res.json({ deleted: true });
});

// Reviews
router.post("/reviews", async (req, res) => {
  try {
    const user = await getSessionUser(req);
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid review" });
      return;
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

    res.status(201).json({ review });
  } catch (err) {
    console.error("Review POST error:", err);
    res.status(500).json({ error: "Unable to submit review." });
  }
});

export default router;
