"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { apiFetch } from "@/lib/api";
import type { ProductDTO } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";

export default function WishlistPage() {
  const { user, wishlistIds } = useStore();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        if (user) {
          const res = await apiFetch("/api/wishlist", { cache: "no-store" });
          const data = await res.json();
          setProducts(data.items || []);
        } else if (wishlistIds.length > 0) {
          const res = await apiFetch("/api/products");
          const data = await res.json();
          const idSet = new Set(wishlistIds);
          setProducts(
            (data.products || []).filter((p: ProductDTO) => idSet.has(p.id))
          );
        } else {
          setProducts([]);
        }
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [user, wishlistIds]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6DFD5]">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold mb-1">
            Curated Favourites
          </p>
          <h1 className="font-editorial text-4xl font-semibold text-[#141210]">
            Your Wishlist ({products.length})
          </h1>
        </div>
        {!user && (
          <p className="text-xs text-[#686058]">
            <Link href="/login" className="text-[#B84A27] font-semibold underline">
              Sign in
            </Link>{" "}
            to sync your wishlist across devices.
          </p>
        )}
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#686058]">
          Loading saved pieces...
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E6DFD5] p-14 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-[#F3EFE9] flex items-center justify-center mx-auto">
            <Heart className="w-7 h-7 text-[#686058]" />
          </div>
          <h2 className="font-editorial text-3xl text-[#141210]">
            Your wishlist is empty
          </h2>
          <p className="text-sm text-[#686058] max-w-md mx-auto">
            Tap the heart icon on any product to save it here for later.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-sm font-semibold transition-colors"
          >
            Explore Catalog <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
