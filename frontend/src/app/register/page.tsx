"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus, ArrowRight } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { apiFetch, saveAuthToken } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshAuth, notify } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, mobile, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        setLoading(false);
        return;
      }
      saveAuthToken(data.token);
      await refreshAuth();
      notify("Welcome to KAIRA!");
      router.push("/account");
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-[#E6DFD5] p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-full bg-[#F3EFE9] flex items-center justify-center mx-auto mb-2">
            <UserPlus className="w-5 h-5 text-[#B84A27]" />
          </div>
          <h1 className="font-editorial text-3xl font-semibold text-[#141210]">
            Create Account
          </h1>
          <p className="text-xs text-[#686058]">
            Register with your email, mobile number, or both
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#686058] mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ananya Iyer"
              className="w-full px-4 py-3 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#686058] mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#686058] mb-1">
              Mobile Number (10-digit Indian)
            </label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="9876543210"
              className="w-full px-4 py-3 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#686058] mb-1">
              Password (min 6 characters) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
            />
          </div>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 p-3 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[#B84A27] hover:bg-[#9B3B1D] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Create Account"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-center text-xs text-[#686058]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-[#141210] font-semibold hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
