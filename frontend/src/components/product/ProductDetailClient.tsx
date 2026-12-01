"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  Heart,
  ShoppingBag,
  Zap,
  Check,
  Truck,
  ShieldCheck,
  RotateCcw,
  Plus,
  Minus,
  ChevronRight,
} from "lucide-react";
import type { ProductDTO, ProductVariants } from "@/types/store";
import { formatINR, formatDateIN, parseJsonSafe } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { apiFetch } from "@/lib/api";
import { ProductCard } from "@/components/product/ProductCard";

interface ReviewDTO {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string | Date;
}

interface Props {
  product: ProductDTO & { reviews: ReviewDTO[] };
  related: ProductDTO[];
}

export function ProductDetailClient({ product, related }: Props) {
  const router = useRouter();
  const { user, addToCart, wishlistIds, toggleWishlist, notify } = useStore();

  const images = parseJsonSafe<string[]>(product.images, [
    "/images/categories/apparel.svg",
  ]);
  const variants = parseJsonSafe<ProductVariants>(product.variants, {
    sizes: [],
    colors: [],
  });
  const highlights = parseJsonSafe<string[]>(product.highlights, []);

  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(variants.sizes[0] || "");
  const [selectedColor, setSelectedColor] = useState(
    variants.colors[0]?.name || ""
  );
  const [quantity, setQuantity] = useState(1);

  // Reviews state
  const [reviews, setReviews] = useState<ReviewDTO[]>(product.reviews);
  const [ratingAvg, setRatingAvg] = useState(product.ratingAvg);
  const [reviewCount, setReviewCount] = useState(product.reviewCount);
  const [revName, setRevName] = useState(user?.name || "");
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const outOfStock = product.stock <= 0;

  function buildVariantSummary() {
    return [selectedSize, selectedColor].filter(Boolean).join(" · ");
  }

  function handleAddToCart() {
    if (outOfStock) return;
    addToCart(
      {
        productId: product.id,
        name: product.name,
        slug: product.slug,
        image: images[0],
        brand: product.brand,
        price: product.price,
        mrp: product.mrp,
        quantity,
        variantSummary: buildVariantSummary(),
        maxStock: product.stock,
      },
      true
    );
  }

  function handleBuyNow() {
    if (outOfStock) return;
    addToCart(
      {
        productId: product.id,
        name: product.name,
        slug: product.slug,
        image: images[0],
        brand: product.brand,
        price: product.price,
        mrp: product.mrp,
        quantity,
        variantSummary: buildVariantSummary(),
        maxStock: product.stock,
      },
      false
    );
    router.push("/checkout");
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await apiFetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          authorName: user?.name || revName || "Verified Shopper",
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Could not submit review", "error");
        return;
      }
      const nextReviews = [data.review, ...reviews];
      setReviews(nextReviews);
      const total = nextReviews.reduce((s, r) => s + r.rating, 0);
      setRatingAvg(Number((total / nextReviews.length).toFixed(1)));
      setReviewCount(nextReviews.length);
      setRevTitle("");
      setRevComment("");
      notify("Thank you! Your review has been published.");
    } catch {
      notify("Network error submitting review.", "error");
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-16">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[#686058]">
        <Link href="/" className="hover:text-[#141210]">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link
          href={`/shop?category=${product.category?.slug || ""}`}
          className="hover:text-[#141210]"
        >
          {product.category?.name || "Shop"}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-[#141210] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Multi-Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-square rounded-3xl overflow-hidden bg-[#F3EFE9] border border-[#E6DFD5] relative group">
            <img
              src={images[activeImage] || images[0]}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {product.discountPercent > 0 && (
              <span className="absolute top-5 left-5 px-3.5 py-1.5 rounded-full bg-[#B84A27] text-white text-xs font-bold shadow-md">
                Save {product.discountPercent}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-4 gap-3">
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImage(idx)}
                className={`aspect-square rounded-2xl overflow-hidden border-2 transition-all bg-[#F3EFE9] ${
                  activeImage === idx
                    ? "border-[#B84A27] ring-2 ring-[#B84A27]/20"
                    : "border-[#E6DFD5] opacity-75 hover:opacity-100"
                }`}
              >
                <img
                  src={img}
                  alt={`${product.name} view ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Product Info & Actions */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#B84A27]">
                {product.brand}
              </span>
              <span className="text-xs text-[#686058]">SKU: {product.sku}</span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141210] leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 mt-3">
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F3EFE9] text-xs font-semibold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{ratingAvg.toFixed(1)}</span>
              </div>
              <a
                href="#reviews"
                className="text-xs text-[#686058] hover:text-[#141210] underline underline-offset-2"
              >
                {reviewCount} Verified Reviews
              </a>
              <span className="text-xs text-[#2F4F3E] font-medium">
                {product.soldCount}+ sold
              </span>
            </div>
          </div>

          {/* Pricing */}
          <div className="p-4 rounded-2xl bg-white border border-[#E6DFD5]">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-[#141210]">
                {formatINR(product.price)}
              </span>
              {product.mrp > product.price && (
                <>
                  <span className="text-base text-[#8E847B] line-through">
                    {formatINR(product.mrp)}
                  </span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                    You save {formatINR(product.mrp - product.price)}
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-[#686058] mt-1">
              Inclusive of all taxes (12% GST). Free Express Shipping above ₹1,999.
            </p>
          </div>

          <p className="text-sm text-[#4A443E] leading-relaxed">
            {product.description}
          </p>

          {/* Color Variants */}
          {variants.colors.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#686058] mb-2.5">
                Color: <span className="text-[#141210]">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {variants.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-medium transition-all ${
                      selectedColor === c.name
                        ? "border-[#141210] bg-[#141210] text-white"
                        : "border-[#E6DFD5] bg-white text-[#141210] hover:border-[#141210]"
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/40"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size / Variation */}
          {variants.sizes.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#686058] mb-2.5">
                Size / Edition: <span className="text-[#141210]">{selectedSize}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {variants.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`px-4 py-2 rounded-xl border text-xs font-semibold transition-all ${
                      selectedSize === s
                        ? "border-[#B84A27] bg-[#B84A27] text-white"
                        : "border-[#E6DFD5] bg-white text-[#141210] hover:border-[#141210]"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stock & Quantity */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <div>
              {outOfStock ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 px-3 py-1.5 rounded-full">
                  Currently Out of Stock
                </span>
              ) : product.stock <= product.lowStockThreshold ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full">
                  Hurry! Only {product.stock} left in stock
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F4F3E] bg-emerald-50 px-3 py-1.5 rounded-full">
                  <Check className="w-3.5 h-3.5" />
                  In Stock ({product.stock} ready to ship)
                </span>
              )}
            </div>

            {!outOfStock && (
              <div className="inline-flex items-center border border-[#E6DFD5] rounded-full bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 hover:text-[#B84A27]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stock, q + 1))
                  }
                  className="p-2.5 hover:text-[#B84A27]"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Primary CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAddToCart}
              className="flex-1 py-4 px-6 rounded-full bg-[#141210] hover:bg-[#2B2723] disabled:opacity-50 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Cart
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="flex-1 py-4 px-6 rounded-full bg-[#B84A27] hover:bg-[#9B3B1D] disabled:opacity-50 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-md"
            >
              <Zap className="w-4 h-4" />
              Buy Now
            </button>
            <button
              type="button"
              onClick={() => void toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className={`p-4 rounded-full border transition-colors ${
                isWishlisted
                  ? "bg-[#B84A27] text-white border-[#B84A27]"
                  : "bg-white text-[#141210] border-[#E6DFD5] hover:border-[#141210]"
              }`}
            >
              <Heart className={`w-5 h-5 ${isWishlisted ? "fill-current" : ""}`} />
            </button>
          </div>

          {/* Highlights */}
          {highlights.length > 0 && (
            <div className="p-5 rounded-2xl bg-[#F3EFE9] border border-[#E6DFD5] space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#141210]">
                Craft & Specifications
              </p>
              <ul className="space-y-2">
                {highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2 text-sm text-[#4A443E]">
                    <Check className="w-4 h-4 text-[#2F4F3E] shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Guarantees */}
          <div className="grid grid-cols-3 gap-2 pt-2 text-center text-[11px] text-[#686058]">
            <div className="p-3 rounded-xl bg-white border border-[#E6DFD5]">
              <Truck className="w-4 h-4 mx-auto mb-1 text-[#B84A27]" />
              2-4 Day Dispatch
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E6DFD5]">
              <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-[#2F4F3E]" />
              UPI & COD Ready
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E6DFD5]">
              <RotateCcw className="w-4 h-4 mx-auto mb-1 text-[#141210]" />
              14-Day Return
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews & Write a Review */}
      <section id="reviews" className="pt-8 border-t border-[#E6DFD5]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold mb-1">
                Verified Feedback
              </p>
              <h2 className="font-editorial text-3xl font-semibold text-[#141210]">
                Customer Reviews ({reviewCount})
              </h2>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-4xl font-bold text-[#141210]">
                  {ratingAvg.toFixed(1)}
                </span>
                <div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= Math.round(ratingAvg)
                            ? "fill-amber-400 text-amber-400"
                            : "text-[#D8CFC3]"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-[#686058]">
                    Based on {reviewCount} ratings
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleSubmitReview}
              className="bg-white rounded-2xl border border-[#E6DFD5] p-6 space-y-4"
            >
              <h3 className="font-semibold text-base text-[#141210]">
                Write a Review
              </h3>
              {!user && (
                <div>
                  <label className="block text-xs font-medium text-[#686058] mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="e.g. Kabir Mehta"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRevRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= revRating
                            ? "fill-amber-400 text-amber-400"
                            : "text-[#D8CFC3]"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  Review Headline
                </label>
                <input
                  type="text"
                  required
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Summarize your experience"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  Detailed Review
                </label>
                <textarea
                  required
                  rows={3}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="How is the fit, build quality, and delivery?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-3 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {submittingReview ? "Publishing..." : "Publish Review"}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white border border-[#E6DFD5] text-center text-sm text-[#686058]">
                No reviews yet. Be the first to share your thoughts!
              </div>
            ) : (
              reviews.map((r) => (
                <div
                  key={r.id}
                  className="p-6 rounded-2xl bg-white border border-[#E6DFD5] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#141210]">
                        {r.authorName}
                      </span>
                      {r.isVerifiedPurchase && (
                        <span className="text-[11px] font-medium text-[#2F4F3E] bg-emerald-50 px-2 py-0.5 rounded-full">
                          Verified Buyer
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#8E847B]">
                      {formatDateIN(r.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                  <h4 className="font-semibold text-sm text-[#141210]">
                    {r.title}
                  </h4>
                  <p className="text-sm text-[#575049] leading-relaxed">
                    {r.comment}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-8 border-t border-[#E6DFD5]">
          <h2 className="font-editorial text-3xl font-semibold text-[#141210] mb-6">
            Pairs Beautifully With
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
