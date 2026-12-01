import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
  Star,
  Quote,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/product/ProductCard";
import { PromoBanner } from "@/components/home/PromoBanner";

export const dynamic = "force-dynamic";

export default async function HomePage() {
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
        where: { isActive: true, OR: [{ isTrending: true }, { isBestSeller: true }] },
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

  return (
    <div className="space-y-16 pb-8">
      {/* 1. Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="relative rounded-3xl overflow-hidden bg-[#EFE9E0] border border-[#E6DFD5] grid grid-cols-1 lg:grid-cols-12 min-h-[500px] lg:min-h-[560px]">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-6 z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 border border-[#E6DFD5] text-xs font-semibold uppercase tracking-[0.18em] text-[#B84A27] w-fit">
              <Sparkles className="w-3.5 h-3.5" />
              Winter & Festive Collection &apos;26
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.06] text-[#141210]">
              Objects of Craft, <br />
              Built for Modern India.
            </h1>

            <p className="text-base sm:text-lg text-[#575049] max-w-lg leading-relaxed">
              Handloom Jaipur linen, beryllium-tuned wireless audio, solid Kansa brass lighting, and full-grain vegetable-tanned carry — curated under one roof.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/shop"
                className="px-7 py-3.5 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 shadow-md"
              >
                Shop Collection
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/shop?newArrival=true"
                className="px-7 py-3.5 rounded-full bg-white hover:bg-[#F3EFE9] text-[#141210] border border-[#D8CFC3] text-sm font-semibold transition-colors"
              >
                Explore New Arrivals
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#DFD6CA] max-w-md">
              <div>
                <p className="font-editorial text-2xl font-bold text-[#141210]">4.8★</p>
                <p className="text-[11px] text-[#686058]">12,400+ Verified Reviews</p>
              </div>
              <div>
                <p className="font-editorial text-2xl font-bold text-[#141210]">48 Hr</p>
                <p className="text-[11px] text-[#686058]">Metro Express Dispatch</p>
              </div>
              <div>
                <p className="font-editorial text-2xl font-bold text-[#141210]">UPI & COD</p>
                <p className="text-[11px] text-[#686058]">Razorpay Secured</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[300px] lg:min-h-full">
            <img
              src="/images/hero-banner.jpg"
              alt="KAIRA Curated Lifestyle Collection"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#EFE9E0] via-transparent to-transparent" />
          </div>
        </div>

        {/* Trust Value Props Bar */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              icon: Truck,
              title: "Free Express Pan-India Shipping",
              desc: "Complimentary insured delivery on orders above ₹1,999",
            },
            {
              icon: ShieldCheck,
              title: "100% Secure Indian Payments",
              desc: "UPI, RuPay, Cards, NetBanking, Wallets & Cash on Delivery",
            },
            {
              icon: RotateCcw,
              title: "14-Day Effortless Returns",
              desc: "Doorstep reverse pickup with instant UPI/bank refunds",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-[#E6DFD5]"
            >
              <div className="p-2.5 rounded-xl bg-[#F3EFE9] text-[#B84A27] shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#141210]">{item.title}</p>
                <p className="text-xs text-[#686058] mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Product Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold mb-1.5">
              Curated Departments
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141210]">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-semibold text-[#141210] hover:text-[#B84A27] inline-flex items-center gap-1"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group bg-white rounded-2xl border border-[#E6DFD5] overflow-hidden hover:shadow-lg hover:border-[#B84A27]/50 transition-all"
            >
              <div className="aspect-square bg-[#F3EFE9] overflow-hidden">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-3.5 text-center">
                <p className="text-sm font-semibold text-[#141210] group-hover:text-[#B84A27] transition-colors">
                  {cat.name}
                </p>
                <p className="text-[11px] text-[#686058] mt-0.5">
                  {cat._count.products} Products
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold mb-1.5">
              Editor&apos;s Selection
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141210]">
              Featured Icons
            </h2>
          </div>
          <Link
            href="/shop?featured=true"
            className="text-sm font-semibold text-[#141210] hover:text-[#B84A27] inline-flex items-center gap-1"
          >
            See Featured <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 4. Special Discounts & Promotional Offers */}
      <PromoBanner />

      {/* 5. Trending & Best-Selling Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#2F4F3E] font-semibold mb-1.5">
              Most Loved Across India
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141210]">
              Trending & Best Sellers
            </h2>
          </div>
          <Link
            href="/shop?sort=bestselling"
            className="text-sm font-semibold text-[#141210] hover:text-[#B84A27] inline-flex items-center gap-1"
          >
            View Bestsellers <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {trendingProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 6. New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold mb-1.5">
              Just Landed
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141210]">
              New Arrivals
            </h2>
          </div>
          <Link
            href="/shop?sort=newest"
            className="text-sm font-semibold text-[#141210] hover:text-[#B84A27] inline-flex items-center gap-1"
          >
            Shop New In <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {newArrivals.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 7. Customer Testimonials & Reviews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#F3EFE9] rounded-3xl border border-[#E6DFD5] p-8 sm:p-12">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold mb-2">
              Verified Buyers
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141210]">
              Loved by Discerning Homes & Studios
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-2xl p-6 border border-[#E6DFD5] flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="w-4 h-4 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>
                    <Quote className="w-5 h-5 text-[#D8CFC3]" />
                  </div>
                  <h3 className="font-semibold text-base text-[#141210]">
                    {r.title}
                  </h3>
                  <p className="text-sm text-[#575049] leading-relaxed">
                    &ldquo;{r.comment}&rdquo;
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F3EFE9] flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-[#141210]">{r.authorName}</p>
                    <p className="text-[#2F4F3E] font-medium">Verified Purchase</p>
                  </div>
                  <Link
                    href={`/products/${r.product.slug}`}
                    className="text-[#B84A27] hover:underline font-medium truncate max-w-[130px]"
                  >
                    {r.product.name}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
