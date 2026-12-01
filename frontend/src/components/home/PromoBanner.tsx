"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Copy, Check, Sparkles, ArrowRight } from "lucide-react";

export function PromoBanner() {
  const [copied, setCopied] = useState<string | null>(null);

  function copyCode(code: string) {
    navigator.clipboard?.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="relative rounded-3xl overflow-hidden bg-[#141210] text-[#FAF8F5] grid grid-cols-1 lg:grid-cols-12 shadow-xl">
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center space-y-5 z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#B84A27]/25 border border-[#B84A27]/40 text-[#F4A27E] text-xs font-semibold w-fit">
            <Sparkles className="w-3.5 h-3.5" />
            FESTIVE ATELIER OFFERS
          </div>
          <h2 className="font-editorial text-3xl sm:text-5xl font-semibold leading-tight">
            Up to 25% Off + Extra Festive Savings
          </h2>
          <p className="text-sm sm:text-base text-[#C9C0B6] max-w-lg">
            Stack seasonal markdowns with curated Indian checkout codes. Instant UPI, Cards, NetBanking & Cash on Delivery supported.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            {[
              { code: "KAIRA10", desc: "10% Off above ₹1,500" },
              { code: "FESTIVE20", desc: "20% Off above ₹5,000" },
              { code: "WELCOME500", desc: "₹500 Off above ₹2,499" },
            ].map((offer) => (
              <button
                key={offer.code}
                type="button"
                onClick={() => copyCode(offer.code)}
                className="group flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#221F1B] border border-[#3B352F] hover:border-[#F4A27E] transition-all text-left"
              >
                <div>
                  <span className="block text-xs font-bold tracking-wider text-[#F4A27E]">
                    {offer.code}
                  </span>
                  <span className="block text-[11px] text-[#B3AAA0]">
                    {offer.desc}
                  </span>
                </div>
                {copied === offer.code ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#8E847B] group-hover:text-white shrink-0" />
                )}
              </button>
            ))}
          </div>

          <div className="pt-2">
            <Link
              href="/shop?sort=bestselling"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#B84A27] hover:bg-[#9B3B1D] text-white text-sm font-semibold transition-colors"
            >
              Shop Festive Bestsellers
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[400px]">
          <img
            src="/images/promo-festive.jpg"
            alt="KAIRA Festive Studio Edit"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#141210] via-[#141210]/30 to-transparent" />
        </div>
      </div>
    </section>
  );
}
