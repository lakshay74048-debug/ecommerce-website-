"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, CheckCircle2 } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { apiFetch } from "@/lib/api";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { notify } = useStore();
  const [step, setStep] = useState<1 | 2>(1);
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [demoHint, setDemoHint] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send verification code.");
      } else {
        setDemoHint(data.demoOtp || null);
        setStep(2);
        notify("Verification code sent!");
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/auth/forgot-password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, otp, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
      } else {
        notify("Password updated! Please sign in.");
        router.push("/login");
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-[#E6DFD5] p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-full bg-[#F3EFE9] flex items-center justify-center mx-auto mb-2">
            <KeyRound className="w-5 h-5 text-[#B84A27]" />
          </div>
          <h1 className="font-editorial text-3xl font-semibold">
            Reset Password
          </h1>
          <p className="text-xs text-[#686058]">
            {step === 1
              ? "Enter your registered email or mobile number"
              : "Enter the 6-digit code and choose a new password"}
          </p>
        </div>

        {step === 1 ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="aarav@example.com or 9876543210"
              className="w-full px-4 py-3 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#B84A27]"
            />
            {error && (
              <p className="text-xs text-red-700 bg-red-50 p-3 rounded-xl">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-sm font-semibold"
            >
              {loading ? "Sending Code..." : "Send Verification Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            {demoHint && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Demo OTP dispatched: <strong>{demoHint}</strong>
                </span>
              </div>
            )}
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit OTP"
              className="w-full px-4 py-3 rounded-xl border border-[#E6DFD5] text-sm tracking-widest font-semibold"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="w-full px-4 py-3 rounded-xl border border-[#E6DFD5] text-sm"
            />
            {error && (
              <p className="text-xs text-red-700 bg-red-50 p-3 rounded-xl">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#B84A27] hover:bg-[#9B3B1D] text-white text-sm font-semibold"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-[#686058]">
          Remembered it?{" "}
          <Link href="/login" className="text-[#141210] font-semibold underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
