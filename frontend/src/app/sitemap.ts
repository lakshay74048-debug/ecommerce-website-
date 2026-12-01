import type { MetadataRoute } from "next";
import { getServerApiUrl } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  let products: Array<{ slug: string; updatedAt?: string }> = [];
  let categories: Array<{ slug: string; updatedAt?: string }> = [];

  try {
    const [prodRes, catRes] = await Promise.all([
      fetch(getServerApiUrl("/api/products"), { cache: "no-store" }),
      fetch(getServerApiUrl("/api/categories"), { cache: "no-store" }),
    ]);
    if (prodRes.ok) {
      const pData = await prodRes.json();
      products = pData.products || [];
    }
    if (catRes.ok) {
      const cData = await catRes.json();
      categories = cData.categories || [];
    }
  } catch {
    // Graceful fallback when backend is unreachable at build time
  }

  return [
    { url: baseUrl, lastModified: new Date(), priority: 1.0 },
    { url: `${baseUrl}/shop`, lastModified: new Date(), priority: 0.9 },
    { url: `${baseUrl}/track-order`, lastModified: new Date(), priority: 0.6 },
    ...categories.map((c) => ({
      url: `${baseUrl}/shop?category=${c.slug}`,
      lastModified: c.updatedAt ? new Date(c.updatedAt) : new Date(),
      priority: 0.8,
    })),
    ...products.map((p) => ({
      url: `${baseUrl}/products/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
      priority: 0.8,
    })),
  ];
}
