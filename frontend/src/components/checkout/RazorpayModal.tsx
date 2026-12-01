"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  Smartphone,
  CreditCard,
  Landmark,
  Wallet,
  X,
  Lock,
  Loader2,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import { apiFetch } from "@/lib/api";

interface Props {
  open: boolean;
  orderNumber: string;
  amountInRupees: number;
  initialMethod: "UPI" | "CARD" | "NETBANKING" | "WALLET";
  gatewayOrderId: string;
  customerEmail?: string;
  customerPhone?: string;
  onSuccess: (result: {
    gatewayOrderId: string;
    gatewayPaymentId: string;
    signature: string;
    paymentMaskedRef: string;
  }) => Promise<void>;
  onClose: () => void;
}

export function RazorpayModal({
  open,
  orderNumber,
  amountInRupees,
  initialMethod,
  gatewayOrderId,
  customerEmail,
  customerPhone,
  onSuccess,
  onClose,
}: Props) {
  const [tab, setTab] = useState<"UPI" | "CARD" | "NETBANKING" | "WALLET">(
    initialMethod
  );
  const [upiId, setUpiId] = useState("customer@okicici");
  const [cardLast4Input, setCardLast4Input] = useState("4242");
  const [cardBrand, setCardBrand] = useState("Visa");
  const [bank, setBank] = useState("HDFC Bank");
  const [wallet, setWallet] = useState("Amazon Pay");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  async function handleAuthorizePayment(e: React.FormEvent) {
    e.preventDefault();
    setProcessing(true);
    setError("");

    try {
      const authRes = await apiFetch("/api/payments/demo-authorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gatewayOrderId }),
      });
      const authData = await authRes.json();
      if (!authRes.ok) {
        setError(authData.error || "Payment authorization failed.");
        setProcessing(false);
        return;
      }

      let maskedRef = "";
      if (tab === "UPI") {
        maskedRef = `UPI · ${upiId.trim() || "verified@upi"}`;
      } else if (tab === "CARD") {
        // Notice: raw card PAN/CVV are never submitted to or stored by KAIRA servers
        const cleanLast4 = cardLast4Input.replace(/\D/g, "").slice(-4) || "4242";
        maskedRef = `${cardBrand} •••• ${cleanLast4}`;
      } else if (tab === "NETBANKING") {
        maskedRef = `${bank} NetBanking`;
      } else {
        maskedRef = `${wallet} Wallet`;
      }

      await onSuccess({
        gatewayOrderId: authData.gatewayOrderId,
        gatewayPaymentId: authData.gatewayPaymentId,
        signature: authData.signature,
        paymentMaskedRef: maskedRef,
      });
    } catch {
      setError("Gateway connection error. Please try again.");
      setProcessing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={() => !processing && onClose()}
      />

      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-[#E6DFD5] animate-fade-in">
        {/* Razorpay-style Branded Header */}
        <div className="bg-[#0F2342] text-white px-6 py-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold tracking-wide text-sm">
                KAIRA Atelier
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/30 border border-blue-300/30">
                Razorpay Secured
              </span>
            </div>
            <p className="text-xs text-blue-200 mt-1">
              Order {orderNumber} · {customerEmail || customerPhone || "India"}
            </p>
          </div>
          <div className="text-right flex items-center gap-3">
            <div>
              <p className="text-xs text-blue-200">Payable</p>
              <p className="text-lg font-bold">{formatINR(amountInRupees)}</p>
            </div>
            <button
              type="button"
              disabled={processing}
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/10"
              aria-label="Cancel payment"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Method Tabs */}
        <div className="grid grid-cols-4 border-b border-[#E6DFD5] bg-[#FAF8F5] text-xs font-semibold">
          {[
            { id: "UPI", label: "UPI", icon: Smartphone },
            { id: "CARD", label: "Card", icon: CreditCard },
            { id: "NETBANKING", label: "Bank", icon: Landmark },
            { id: "WALLET", label: "Wallet", icon: Wallet },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setTab(m.id as typeof tab)}
              className={`py-3 flex flex-col items-center gap-1 border-b-2 transition-colors ${
                tab === m.id
                  ? "border-[#0F2342] text-[#0F2342] bg-white"
                  : "border-transparent text-[#686058] hover:text-[#141210]"
              }`}
            >
              <m.icon className="w-4 h-4" />
              {m.label}
            </button>
          ))}
        </div>

        {/* Payment Form */}
        <form onSubmit={handleAuthorizePayment} className="p-6 space-y-4">
          {tab === "UPI" && (
            <div className="space-y-3">
              <p className="text-xs text-[#686058]">
                Pay instantaneously via GPay, PhonePe, Paytm, or BHIM UPI:
              </p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {["GPay", "PhonePe", "Paytm UPI"].map((app) => (
                  <button
                    key={app}
                    type="button"
                    onClick={() =>
                      setUpiId(`demo@${app.toLowerCase().replace(/\s+/g, "")}`)
                    }
                    className="py-2 px-3 rounded-xl border border-[#E6DFD5] hover:border-[#0F2342] font-medium"
                  >
                    {app}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-xs font-medium text-[#686058] mb-1">
                  Enter UPI ID / VPA
                </label>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD5] text-sm focus:outline-none focus:border-[#0F2342]"
                />
              </div>
            </div>
          )}

          {tab === "CARD" && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                Tokenized Sandbox Gateway: Raw card numbers and CVVs are never stored on KAIRA servers.
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#686058] mb-1">
                    Card Network
                  </label>
                  <select
                    value={cardBrand}
                    onChange={(e) => setCardBrand(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
                  >
                    <option value="Visa">Visa</option>
                    <option value="Mastercard">Mastercard</option>
                    <option value="RuPay">RuPay</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#686058] mb-1">
                    Last 4 Digits (Test Ref)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLast4Input}
                    onChange={(e) => setCardLast4Input(e.target.value)}
                    placeholder="4242"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E6DFD5] text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === "NETBANKING" && (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-[#686058]">
                Select Indian Bank
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  "HDFC Bank",
                  "ICICI Bank",
                  "State Bank of India",
                  "Axis Bank",
                  "Kotak Mahindra",
                  "Yes Bank",
                ].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBank(b)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-medium text-left ${
                      bank === b
                        ? "border-[#0F2342] bg-[#0F2342]/5 text-[#0F2342] font-semibold"
                        : "border-[#E6DFD5]"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "WALLET" && (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-[#686058]">
                Select Digital Wallet
              </label>
              <div className="grid grid-cols-2 gap-2">
                {["Amazon Pay", "PhonePe Wallet", "Paytm Wallet", "Mobikwik"].map(
                  (w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWallet(w)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium text-left ${
                        wallet === w
                          ? "border-[#0F2342] bg-[#0F2342]/5 text-[#0F2342] font-semibold"
                          : "border-[#E6DFD5]"
                      }`}
                    >
                      {w}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={processing}
            className="w-full py-3.5 rounded-xl bg-[#0F2342] hover:bg-[#193663] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Verifying HMAC Signature...
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                Authorize & Pay {formatINR(amountInRupees)}
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-[#686058] flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            256-bit encrypted · PCI-DSS Compliant Gateway Flow
          </p>
        </form>
      </div>
    </div>
  );
}
