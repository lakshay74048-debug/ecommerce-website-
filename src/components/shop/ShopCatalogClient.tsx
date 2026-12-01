"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, Search, X, Star, RotateCcw } from "lucide-react";
import type { CategoryDTO, ProductDTO } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";

interface Props {
  initialProducts: ProductDTO[];
  categories: CategoryDTO[];
  brands: string[];
}

export function ShopCatalogClient({
  initialProducts,
  categories,
  brands,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [brand, setBrand] = useState(searchParams.get("brand") || "all");
  const [priceRange, setPriceRange] = useState(searchParams.get("price") || "all");
  const [minRating, setMinRating] = useState(searchParams.get("minRating") || "0");
  const [inStock, setInStock] = useState(searchParams.get("inStock") === "true");
  const [sort, setSort] = useState(searchParams.get("sort") || "featured");
  const [flagFilter, setFlagFilter] = useState(
    searchParams.get("featured") === "true"
      ? "featured"
      : searchParams.get("newArrival") === "true"
      ? "newArrival"
      : searchParams.get("trending") === "true"
      ? "trending"
      : "all"
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setQ(searchParams.get("q") || "");
    setCategory(searchParams.get("category") || "all");
    setSort(searchParams.get("sort") || "featured");
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    const queryLower = q.trim().toLowerCase();
    const minRatingNum = Number(minRating);

    const list = initialProducts.filter((p) => {
      if (category !== "all" && p.category?.slug !== category) return false;
      if (brand !== "all" && p.brand !== brand) return false;
      if (inStock && p.stock <= 0) return false;
      if (minRatingNum > 0 && p.ratingAvg < minRatingNum) return false;
      if (flagFilter === "featured" && !p.isFeatured) return false;
      if (flagFilter === "newArrival" && !p.isNewArrival) return false;
      if (flagFilter === "trending" && !p.isTrending) return false;

      if (priceRange === "under-3000" && p.price >= 3000) return false;
      if (priceRange === "3000-7500" && (p.price < 3000 || p.price > 7500))
        return false;
      if (priceRange === "7500-15000" && (p.price < 7500 || p.price > 15000))
        return false;
      if (priceRange === "above-15000" && p.price <= 15000) return false;

      if (queryLower) {
        const hay = `${p.name} ${p.brand} ${p.shortDescription} ${p.category?.name || ""}`.toLowerCase();
        if (!hay.includes(queryLower)) return false;
      }

      return true;
    });

    const sorted = [...list];
    switch (sort) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        sorted.sort(
          (a, b) => Number(b.isNewArrival) - Number(a.isNewArrival)
        );
        break;
      case "bestselling":
        sorted.sort((a, b) => b.soldCount - a.soldCount);
        break;
      case "rating":
        sorted.sort((a, b) => b.ratingAvg - a.ratingAvg);
        break;
      default:
        sorted.sort(
          (a, b) =>
            Number(b.isFeatured) - Number(a.isFeatured) ||
            b.soldCount - a.soldCount
        );
    }

    return sorted;
  }, [
    initialProducts,
    q,
    category,
    brand,
    priceRange,
    minRating,
    inStock,
    sort,
    flagFilter,
  ]);

  function resetAll() {
    setQ("");
    setCategory("all");
    setBrand("all");
    setPriceRange("all");
    setMinRating("0");
    setInStock(false);
    setFlagFilter("all");
    setSort("featured");
    router.push("/shop");
  }

  const filterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-sm uppercase tracking-wider text-[#141210]">
          Filters
        </h2>
        <button
          type="button"
          onClick={resetAll}
          className="text-xs font-medium text-[#B84A27] hover:underline inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Category */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#686058] mb-2.5">
          Category
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors ${
              category === "all"
                ? "bg-[#141210] text-white font-semibold"
                : "hover:bg-[#F3EFE9] text-[#141210]"
            }`}
          >
            All Departments
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.slug)}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm flex items-center justify-between transition-colors ${
                category === c.slug
                  ? "bg-[#141210] text-white font-semibold"
                  : "hover:bg-[#F3EFE9] text-[#141210]"
              }`}
            >
              <span>{c.name}</span>
              <span className="text-xs opacity-70">{c._count?.products ?? ""}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#686058] mb-2.5">
          Price (INR)
        </h3>
        <div className="space-y-1.5 text-sm">
          {[
            { id: "all", label: "All Prices" },
            { id: "under-3000", label: "Under ₹3,000" },
            { id: "3000-7500", label: "₹3,000 – ₹7,500" },
            { id: "7500-15000", label: "₹7,500 – ₹15,000" },
            { id: "above-15000", label: "Above ₹15,000" },
          ].map((opt) => (
            <label
              key={opt.id}
              className="flex items-center gap-2.5 cursor-pointer py-1"
            >
              <input
                type="radio"
                name="priceRange"
                checked={priceRange === opt.id}
                onChange={() => setPriceRange(opt.id)}
                className="accent-[#B84A27]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#686058] mb-2.5">
          Brand
        </h3>
        <select
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
        >
          <option value="all">All Brands</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Ratings */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#686058] mb-2.5">
          Customer Rating
        </h3>
        <div className="space-y-1.5 text-sm">
          {[
            { val: "0", label: "Any Rating" },
            { val: "4.5", label: "4.5★ & above" },
            { val: "4", label: "4.0★ & above" },
          ].map((r) => (
            <label key={r.val} className="flex items-center gap-2.5 cursor-pointer py-1">
              <input
                type="radio"
                name="minRating"
                checked={minRating === r.val}
                onChange={() => setMinRating(r.val)}
                className="accent-[#B84A27]"
              />
              <span className="inline-flex items-center gap-1">
                {r.val !== "0" && (
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                )}
                {r.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="pt-2 border-t border-[#E6DFD5]">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-medium text-[#141210]">
            In Stock Only
          </span>
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => setInStock(e.target.checked)}
            className="w-4 h-4 accent-[#B84A27]"
          />
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E6DFD5]">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#B84A27] font-semibold mb-1.5">
            Curated Catalog
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#141210]">
            {category === "all"
              ? "All Creations"
              : categories.find((c) => c.slug === category)?.name || "Shop"}
          </h1>
        </div>

        {/* Search + Sort Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#686058] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter in catalog..."
              className="w-full pl-9 pr-8 py-2.5 text-sm bg-white border border-[#E6DFD5] rounded-full focus:outline-none focus:border-[#B84A27]"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E847B] hover:text-[#141210]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="px-4 py-2.5 rounded-full bg-white border border-[#E6DFD5] text-sm font-medium focus:outline-none focus:border-[#B84A27]"
          >
            <option value="featured">Sort: Featured & Popular</option>
            <option value="bestselling">Sort: Best Selling</option>
            <option value="newest">Sort: Newest First</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#141210] text-white text-sm font-semibold"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>
        </div>
      </div>

      {/* Quick Collection Tabs */}
      <div className="flex flex-wrap items-center gap-2 py-5">
        {[
          { id: "all", label: "All Items" },
          { id: "featured", label: "Featured" },
          { id: "trending", label: "Trending" },
          { id: "newArrival", label: "New Arrivals" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFlagFilter(tab.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              flagFilter === tab.id
                ? "bg-[#B84A27] text-white border-[#B84A27]"
                : "bg-white text-[#4A443E] border-[#E6DFD5] hover:border-[#141210]"
            }`}
          >
            {tab.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-[#686058]">
          Showing <strong>{filteredProducts.length}</strong> results
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white rounded-2xl border border-[#E6DFD5] p-6 sticky top-28">
            {filterPanel}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#E6DFD5] p-12 text-center">
              <p className="font-editorial text-3xl text-[#141210] mb-2">
                No matching pieces found
              </p>
              <p className="text-sm text-[#686058] mb-6">
                Try clearing some filters or searching for another term.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="px-6 py-3 rounded-full bg-[#141210] text-white text-sm font-semibold hover:bg-[#B84A27]"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-80 max-w-full bg-[#FAF8F5] h-full p-6 overflow-y-auto z-10">
            <div className="flex justify-end mb-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 rounded-full bg-white border border-[#E6DFD5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
