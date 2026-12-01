"use client";

import React, { useState } from "react";
import { MessageCircle, X, ExternalLink, Send } from "lucide-react";

export function WhatsAppSupport() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210";

  const quickTopics = [
    "Track my recent order",
    "Size guide for Linen Overshirt",
    "UPI / COD payment assistance",
    "14-day return or exchange",
  ];

  function openWhatsApp(text: string) {
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(
      `Hi KAIRA Concierge, ${text}`
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open && (
        <div className="mb-3 w-80 bg-white rounded-2xl shadow-2xl border border-[#E6DFD5] overflow-hidden animate-fade-in">
          <div className="bg-[#2F4F3E] text-white px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">KAIRA WhatsApp Concierge</p>
              <p className="text-[11px] text-emerald-100">
                Typically replies in under 5 minutes
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-full hover:bg-white/15"
              aria-label="Close support chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 space-y-3 bg-[#FAF8F5]">
            <p className="text-xs text-[#686058]">
              Select a topic or type your question to chat directly on WhatsApp:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {quickTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => openWhatsApp(topic)}
                  className="text-left text-xs px-3 py-1.5 rounded-full bg-white border border-[#E6DFD5] hover:border-[#2F4F3E] hover:text-[#2F4F3E] transition-colors"
                >
                  {topic}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!question.trim()) return;
                openWhatsApp(question.trim());
                setQuestion("");
              }}
              className="flex gap-2 pt-1"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask anything..."
                className="flex-1 px-3 py-2 text-xs rounded-xl bg-white border border-[#E6DFD5] focus:outline-none focus:border-[#2F4F3E]"
              />
              <button
                type="submit"
                className="p-2 rounded-xl bg-[#2F4F3E] text-white hover:bg-[#243E30]"
                aria-label="Send via WhatsApp"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            <button
              type="button"
              onClick={() => openWhatsApp("I would like styling & order help.")}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              Open WhatsApp Chat
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white shadow-xl font-semibold text-sm transition-transform hover:scale-105"
        aria-label="WhatsApp Customer Support"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">WhatsApp Help</span>
      </button>
    </div>
  );
}
