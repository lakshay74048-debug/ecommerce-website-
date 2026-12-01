import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getServerApiUrl } from "@/lib/api";
import { ShopCatalogClient } from "@/components/shop/ShopCatalogClient";
import type { CategoryDTO, ProductDTO } from "@/types/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Collections",
  description:
    "Browse handcrafted apparel, audio tech, home living, leather carry, timepieces & footwear with smart filters.",
};

export default async function ShopPage() {
  let products: ProductDTO[] = [];
  let categories: CategoryDTO[] = [];
  let brands: string[] = [];

  try {
    const [prodRes, catRes] = await Promise.all([
      fetch(getServerApiUrl("/api/products"), { cache: "no-store" }),
      fetch(getServerApiUrl("/api/categories"), { cache: "no-store" }),
    ]);

    if (prodRes.ok) {
      const prodData = await prodRes.json();
      products = prodData.products || [];
      brands = prodData.brands || [];
    }
    if (catRes.ok) {
      const catData = await catRes.json();
      categories = (catData.categories || []).filter(
        (c: CategoryDTO) => c.isActive
      );
    }
  } catch (err) {
    console.error("Failed to fetch catalog from backend:", err);
  }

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
