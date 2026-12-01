"use client";

import React from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Star } from "lucide-react";
import type { ProductDTO, ProductVariants } from "@/types/store";
import { formatINR, parseJsonSafe } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";

export function ProductCard({ product }: { product: ProductDTO }) {
  const { wishlistIds, toggleWishlist, addToCart } = useStore();
  const images = parseJsonSafe<string[]>(product.images, [
    "/images/categories/apparel.svg",
  ]);
  const variants = parseJsonSafe<ProductVariants>(product.variants, {
    sizes: [],
    colors: [],
  });

  const isWishlisted = wishlistIds.includes(product.id);
  const outOfStock = product.stock <= 0;

  function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;

    const defaultSize = variants.sizes[0] || "";
    const defaultColor = variants.colors[0]?.name || "";
    const variantSummary = [defaultSize, defaultColor]
      .filter(Boolean)
      .join(" · ");

    addToCart({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      image: images[0],
      brand: product.brand,
      price: product.price,
      mrp: product.mrp,
      quantity: 1,
      variantSummary,
      maxStock: product.stock,
    });
  }

  return (
    <div className="group bg-white rounded-2xl border border-[#E6DFD5] overflow-hidden hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-square bg-[#F3EFE9] overflow-hidden block"
      >
        <img
          src={images[0]}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {images[1] && (
          <img
            src={images[1]}
            alt={`${product.name} alternate view`}
            className="w-full h-full object-cover absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          />
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.discountPercent > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#B84A27] text-white text-[11px] font-bold tracking-wide shadow-xs">
              {product.discountPercent}% OFF
            </span>
          )}
          {product.isNewArrival && (
            <span className="px-2.5 py-1 rounded-full bg-[#141210] text-white text-[10px] font-semibold uppercase tracking-wider">
              New
            </span>
          )}
          {product.stock > 0 && product.stock <= product.lowStockThreshold && (
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-semibold">
              Only {product.stock} left
            </span>
          )}
          {outOfStock && (
            <span className="px-2.5 py-1 rounded-full bg-neutral-800 text-white text-[10px] font-semibold">
              Sold Out
            </span>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void toggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute top-3 right-3 p-2.5 rounded-full backdrop-blur-md border transition-colors ${
            isWishlisted
              ? "bg-[#B84A27] text-white border-[#B84A27]"
              : "bg-white/85 text-[#141210] border-[#E6DFD5] hover:bg-white"
          }`}
        >
          <Heart
            className={`w-4 h-4 ${isWishlisted ? "fill-current" : ""}`}
          />
        </button>

        {/* Quick Add Overlay */}
        {!outOfStock && (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="absolute bottom-3 left-3 right-3 py-2.5 rounded-xl bg-[#141210]/92 hover:bg-[#B84A27] text-white text-xs font-semibold backdrop-blur-md opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 flex items-center justify-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Quick Add to Bag
          </button>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-2">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#686058]">
              {product.brand}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#141210]">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {product.ratingAvg.toFixed(1)}
              <span className="text-[#8E847B] font-normal">
                ({product.reviewCount})
              </span>
            </span>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="font-semibold text-[15px] text-[#141210] hover:text-[#B84A27] transition-colors line-clamp-1"
          >
            {product.name}
          </Link>
          <p className="text-xs text-[#686058] line-clamp-1 mt-0.5">
            {product.shortDescription}
          </p>
        </div>

        <div className="pt-2 flex items-baseline justify-between gap-2 border-t border-[#F3EFE9]">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-[#141210]">
              {formatINR(product.price)}
            </span>
            {product.mrp > product.price && (
              <span className="text-xs text-[#8E847B] line-through">
                {formatINR(product.mrp)}
              </span>
            )}
          </div>
          {variants.colors.length > 0 && (
            <div className="flex items-center gap-1">
              {variants.colors.slice(0, 3).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="w-3 h-3 rounded-full border border-black/15"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
