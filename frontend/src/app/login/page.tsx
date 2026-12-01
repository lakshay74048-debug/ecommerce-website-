"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ArrowRight } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { apiFetch, saveAuthToken } from "@/lib/api";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAuth, notify } = useStore();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      saveAuthToken(data.token);
      await refreshAuth();
      notify(`Welcome back, ${data.user.name}!`);
      const nextUrl =
        searchParams.get("next") ||
        (data.user.role === "ADMIN" ? "/admin" : "/account");
      router.push(nextUrl);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  function fillDemo(id: string, pw: string) {
    setIdentifier(id);
    setPassword(pw);
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-[#E6DFD5] p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-full bg-[#F3EFE9] flex items-center justify-center mx-auto mb-2">
            <Lock className="w-5 h-5 text-[#B84A27]" />
          </div>
          <h1 className="font-editorial text-3xl font-semibold text-[#141210]">
            Welcome Back
          </h1>
          <p className="text-xs text-[#686058]">
            Sign in with your email address or 10-digit mobile number
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#686058] mb-1">
              Email or Mobile Number
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="aarav@example.com or 9876543210"
              className="w-full px-4 py-3 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-[#686058]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-[#B84A27] hover:underline font-medium"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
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
            className="w-full py-3.5 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Credentials */}
        <div className="pt-4 border-t border-[#F3EFE9] space-y-2">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-[#686058] text-center">
            Quick Demo Access
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo("aarav@example.com", "Customer@123")}
              className="px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E6DFD5] hover:border-[#141210] text-xs font-medium text-left"
            >
              <span className="block font-semibold">Customer Demo</span>
              <span className="text-[10px] text-[#686058]">aarav@example.com</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin@kaira.in", "Admin@123")}
              className="px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E6DFD5] hover:border-[#B84A27] text-xs font-medium text-left"
            >
              <span className="block font-semibold text-[#B84A27]">Admin Demo</span>
              <span className="text-[10px] text-[#686058]">admin@kaira.in</span>
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-[#686058]">
          New to KAIRA?{" "}
          <Link
            href="/register"
            className="text-[#B84A27] font-semibold hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
