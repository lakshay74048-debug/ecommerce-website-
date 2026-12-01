import React, { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ShopCatalogClient } from "@/components/shop/ShopCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Collections",
  description:
    "Browse handcrafted apparel, audio tech, home living, leather carry, timepieces & footwear with smart filters.",
};

export default async function ShopPage() {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: { select: { id: true, name: true, slug: true } } },
      orderBy: [{ isFeatured: "desc" }, { soldCount: "desc" }],
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
      },
    }),
  ]);

  const brands = Array.from(new Set(products.map((p) => p.brand))).sort();

  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#686058]">
          Loading curated catalog...
        </div>
      }
    >
      <ShopCatalogClient
        initialProducts={products}
        categories={categories}
        brands={brands}
      />
    </Suspense>
  );
}
