"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  ShieldCheck,
  ChevronRight,
  LogOut,
  Package,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { apiFetch } from "@/lib/api";
import { formatINR, parseJsonSafe } from "@/lib/format";

interface SuggestionItem {
  id: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  mrp: number;
  discountPercent: number;
  images: string;
  category: { name: string; slug: string };
}

const NAV_LINKS = [
  { label: "Shop All", href: "/shop" },
  { label: "Apparel", href: "/shop?category=apparel" },
  { label: "Audio & Tech", href: "/shop?category=audio-tech" },
  { label: "Home & Living", href: "/shop?category=home-living" },
  { label: "Leather & Carry", href: "/shop?category=leather-carry" },
  { label: "Timepieces", href: "/shop?category=timepieces" },
  { label: "Footwear", href: "/shop?category=footwear" },
];

export function Navbar() {
  const router = useRouter();
  const { user, logout, cartCount, setCartOpen, wishlistIds } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch(
          `/api/products?suggest=1&q=${encodeURIComponent(trimmed)}`
        );
        const data = await res.json();
        setSuggestions(data.suggestions || []);
        setShowSuggest(true);
      } catch {
        setSuggestions([]);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        searchWrapRef.current &&
        !searchWrapRef.current.contains(e.target as Node)
      ) {
        setShowSuggest(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setShowSuggest(false);
    setMobileOpen(false);
    const trimmed = query.trim();
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
  }

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Top Announcement Strip */}
      <div className="bg-[#141210] text-[#FAF8F5] text-xs py-2 px-4 text-center tracking-wide">
        <span className="font-medium">FESTIVE EDIT:</span> Free Express Shipping across India above ₹1,999 · Use{" "}
        <span className="font-semibold text-[#F4A27E]">KAIRA10</span> for 10% Off ·{" "}
        <Link href="/track-order" className="underline underline-offset-2 hover:text-[#F4A27E] ml-1">
          Track Order
        </Link>
      </div>

      {/* Main Navigation */}
      <div className="bg-[#FAF8F5]/90 backdrop-blur-lg border-b border-[#E6DFD5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Mobile Menu + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg text-[#141210] hover:bg-[#F3EFE9]"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link
              href="/"
              className="flex items-baseline gap-2 group"
            >
              <span className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[#141210]">
                KAIRA
              </span>
              <span className="hidden sm:inline-block text-[10px] uppercase tracking-[0.22em] text-[#B84A27] font-semibold">
                Atelier India
              </span>
            </Link>
          </div>

          {/* Desktop Category Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#4A443E]">
            {NAV_LINKS.slice(0, 6).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-[#B84A27] transition-colors whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Search + Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Search Box with Live Suggestions */}
            <div ref={searchWrapRef} className="relative hidden md:block w-60 lg:w-72">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="w-4 h-4 text-[#686058] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => {
                    if (suggestions.length > 0) setShowSuggest(true);
                  }}
                  placeholder="Search linen, audio, leather..."
                  className="w-full pl-9 pr-4 py-2 text-sm bg-[#F3EFE9] border border-[#E6DFD5] rounded-full focus:outline-none focus:border-[#B84A27] focus:bg-white transition-all placeholder:text-[#8E847B]"
                />
              </form>

              {showSuggest && suggestions.length > 0 && (
                <div className="absolute right-0 mt-2 w-88 bg-white rounded-2xl shadow-xl border border-[#E6DFD5] overflow-hidden z-50">
                  <div className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#686058] bg-[#FAF8F5] border-b border-[#E6DFD5]">
                    Instant Matches
                  </div>
                  <div className="divide-y divide-[#F3EFE9] max-h-80 overflow-y-auto">
                    {suggestions.map((s) => {
                      const imgs = parseJsonSafe<string[]>(s.images, []);
                      return (
                        <Link
                          key={s.id}
                          href={`/products/${s.slug}`}
                          onClick={() => setShowSuggest(false)}
                          className="flex items-center gap-3 p-3 hover:bg-[#FAF8F5] transition-colors"
                        >
                          <img
                            src={imgs[0] || "/images/categories/apparel.svg"}
                            alt={s.name}
                            className="w-11 h-11 rounded-lg object-cover bg-[#F3EFE9] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#141210] truncate">
                              {s.name}
                            </p>
                            <p className="text-xs text-[#686058]">
                              {s.brand} · {s.category.name}
                            </p>
                          </div>
                          <span className="text-sm font-semibold text-[#141210]">
                            {formatINR(s.price)}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full py-2.5 text-xs font-semibold text-[#B84A27] bg-[#FAF8F5] hover:bg-[#F3EFE9] border-t border-[#E6DFD5] flex items-center justify-center gap-1"
                  >
                    See all results for &ldquo;{query}&rdquo;
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Wishlist */}
            <Link
              href="/wishlist"
              className="relative p-2 rounded-full hover:bg-[#F3EFE9] text-[#141210] transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B84A27] text-white text-[10px] font-bold flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {/* Account Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                className="flex items-center gap-1.5 p-2 rounded-full hover:bg-[#F3EFE9] text-[#141210] transition-colors"
                aria-label="Account menu"
              >
                <User className="w-5 h-5" />
                {user && (
                  <span className="hidden xl:inline text-xs font-medium max-w-[90px] truncate">
                    {user.name.split(" ")[0]}
                  </span>
                )}
              </button>

              {accountOpen && (
                <div
                  onMouseLeave={() => setAccountOpen(false)}
                  className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-[#E6DFD5] py-2 z-50"
                >
                  {user ? (
                    <>
                      <div className="px-4 py-2 border-b border-[#F3EFE9]">
                        <p className="text-sm font-semibold text-[#141210] truncate">
                          {user.name}
                        </p>
                        <p className="text-xs text-[#686058] truncate">
                          {user.email || user.mobile}
                        </p>
                      </div>
                      <Link
                        href="/account"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#141210] hover:bg-[#FAF8F5]"
                      >
                        <User className="w-4 h-4 text-[#686058]" />
                        My Account & Orders
                      </Link>
                      <Link
                        href="/track-order"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#141210] hover:bg-[#FAF8F5]"
                      >
                        <Package className="w-4 h-4 text-[#686058]" />
                        Track Order
                      </Link>
                      {user.role === "ADMIN" && (
                        <Link
                          href="/admin"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#B84A27] hover:bg-[#FAF8F5]"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          Admin Dashboard
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          setAccountOpen(false);
                          await logout();
                          router.push("/");
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-700 hover:bg-red-50 mt-1 border-t border-[#F3EFE9]"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        onClick={() => setAccountOpen(false)}
                        className="block px-4 py-2 text-sm font-semibold text-[#141210] hover:bg-[#FAF8F5]"
                      >
                        Sign In
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setAccountOpen(false)}
                        className="block px-4 py-2 text-sm text-[#686058] hover:bg-[#FAF8F5]"
                      >
                        Create Account
                      </Link>
                      <Link
                        href="/track-order"
                        onClick={() => setAccountOpen(false)}
                        className="block px-4 py-2 text-sm text-[#686058] hover:bg-[#FAF8F5] border-t border-[#F3EFE9]"
                      >
                        Track Guest Order
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Cart Trigger */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#141210] text-[#FAF8F5] hover:bg-[#B84A27] transition-colors text-xs font-semibold"
              aria-label="Open shopping bag"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FAF8F5] text-[#141210] text-[10px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#E6DFD5] bg-[#FAF8F5] px-4 py-4 space-y-4">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-[#686058] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, brands..."
                className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-[#E6DFD5] rounded-xl focus:outline-none focus:border-[#B84A27]"
              />
            </form>
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-xl bg-white border border-[#E6DFD5] text-sm font-medium text-[#141210]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
