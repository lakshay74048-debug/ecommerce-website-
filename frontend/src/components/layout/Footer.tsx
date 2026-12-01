"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Instagram, Youtube, Twitter, Mail, ShieldCheck, ArrowRight } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleNewsletter(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await apiFetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus({ type: "ok", text: data.message });
        setEmail("");
      } else {
        setStatus({ type: "err", text: data.error || "Failed to subscribe." });
      }
    } catch {
      setStatus({ type: "err", text: "Network error. Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="bg-[#141210] text-[#FAF8F5] mt-20">
      {/* Newsletter Band */}
      <div className="border-b border-[#2B2723]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#F4A27E] font-semibold mb-2">
              The KAIRA Inner Circle
            </p>
            <h3 className="font-editorial text-3xl sm:text-4xl font-semibold">
              Early access to small-batch drops & 10% off your first order.
            </h3>
          </div>
          <form onSubmit={handleNewsletter} className="space-y-2">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-[#8E847B] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full pl-11 pr-4 py-3.5 rounded-full bg-[#211E1B] border border-[#38332D] text-sm text-white placeholder:text-[#8E847B] focus:outline-none focus:border-[#F4A27E]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3.5 rounded-full bg-[#B84A27] hover:bg-[#9B3B1D] text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? "Joining..." : "Subscribe"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            {status && (
              <p
                className={`text-xs ${
                  status.type === "ok" ? "text-emerald-400" : "text-red-400"
                }`}
              >
                {status.text}
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-2 md:grid-cols-4 gap-10">
        <div className="col-span-2 md:col-span-1 space-y-4">
          <Link href="/" className="inline-block">
            <span className="font-editorial text-3xl font-semibold tracking-tight">
              KAIRA
            </span>
          </Link>
          <p className="text-sm text-[#B3AAA0] leading-relaxed">
            Modern Indian craft meets precision daily objects. Designed in Bengaluru, shipped pan-India with 14-day effortless returns.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="p-2.5 rounded-full bg-[#211E1B] hover:bg-[#B84A27] transition-colors"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
              className="p-2.5 rounded-full bg-[#211E1B] hover:bg-[#B84A27] transition-colors"
            >
              <Youtube className="w-4 h-4" />
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="X / Twitter"
              className="p-2.5 rounded-full bg-[#211E1B] hover:bg-[#B84A27] transition-colors"
            >
              <Twitter className="w-4 h-4" />
            </a>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B3AAA0] mb-4">
            Collections
          </h4>
          <ul className="space-y-2.5 text-sm text-[#E2DCD5]">
            <li><Link href="/shop?category=apparel" className="hover:text-[#F4A27E]">Atelier Apparel</Link></li>
            <li><Link href="/shop?category=audio-tech" className="hover:text-[#F4A27E]">Audio & Tech</Link></li>
            <li><Link href="/shop?category=home-living" className="hover:text-[#F4A27E]">Home & Living</Link></li>
            <li><Link href="/shop?category=leather-carry" className="hover:text-[#F4A27E]">Leather & Carry</Link></li>
            <li><Link href="/shop?category=timepieces" className="hover:text-[#F4A27E]">Timepieces</Link></li>
            <li><Link href="/shop?category=footwear" className="hover:text-[#F4A27E]">Footwear</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B3AAA0] mb-4">
            Customer Care
          </h4>
          <ul className="space-y-2.5 text-sm text-[#E2DCD5]">
            <li><Link href="/track-order" className="hover:text-[#F4A27E]">Track Your Order</Link></li>
            <li><Link href="/account" className="hover:text-[#F4A27E]">My Account & Returns</Link></li>
            <li><Link href="/wishlist" className="hover:text-[#F4A27E]">Saved Wishlist</Link></li>
            <li><Link href="/cart" className="hover:text-[#F4A27E]">Shopping Bag</Link></li>
            <li><Link href="/admin" className="hover:text-[#F4A27E]">Admin Console</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B3AAA0] mb-4">
            Trusted Payments
          </h4>
          <div className="flex flex-wrap gap-2 text-xs text-[#E2DCD5]">
            {["UPI / GPay / PhonePe", "Visa / Mastercard", "RuPay", "NetBanking", "Wallets", "Cash on Delivery"].map(
              (badge) => (
                <span
                  key={badge}
                  className="px-2.5 py-1 rounded-md bg-[#211E1B] border border-[#38332D]"
                >
                  {badge}
                </span>
              )
            )}
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-[#B3AAA0]">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>256-bit SSL & Razorpay Verified. Raw card numbers never stored.</span>
          </div>
        </div>
      </div>

      <div className="border-t border-[#2B2723]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8E847B]">
          <p>© {new Date().getFullYear()} KAIRA Atelier Pvt. Ltd. · Indiranagar, Bengaluru 560038.</p>
          <p>GSTIN: 29AABCK1234F1Z5 · Support: care@kaira.in</p>
        </div>
      </div>
    </footer>
  );
}
