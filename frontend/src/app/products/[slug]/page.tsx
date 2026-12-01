import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerApiUrl } from "@/lib/api";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await fetch(getServerApiUrl(`/api/products/${slug}`), {
      cache: "no-store",
    });
    if (!res.ok) return { title: "Product Not Found" };
    const { product } = await res.json();
    if (!product) return { title: "Product Not Found" };
    return {
      title: `${product.name} by ${product.brand}`,
      description: `${product.shortDescription} Buy online at ₹${Number(
        product.price
      ).toLocaleString("en-IN")} with UPI, Cards, NetBanking & COD.`,
    };
  } catch {
    return { title: "Product" };
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const res = await fetch(getServerApiUrl(`/api/products/${slug}`), {
    cache: "no-store",
  });

  if (!res.ok) {
    notFound();
  }

  const data = await res.json();
  if (!data.product || !data.product.isActive) {
    notFound();
  }

  return <ProductDetailClient product={data.product} related={data.related || []} />;
}
