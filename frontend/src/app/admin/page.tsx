import React from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { ShieldAlert } from "lucide-react";
import { getServerApiUrl } from "@/lib/api";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const cookieStore = await cookies();
  const bearer =
    cookieStore.get("kaira_bearer")?.value ||
    cookieStore.get("kaira_session")?.value;

  let user: { role?: string } | null = null;
  if (bearer) {
    try {
      const res = await fetch(getServerApiUrl("/api/auth/me"), {
        headers: { Authorization: `Bearer ${bearer}` },
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        user = data.user || null;
      }
    } catch {
      user = null;
    }
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8 text-[#B84A27]" />
        </div>
        <h1 className="font-editorial text-4xl font-semibold text-[#141210]">
          Admin Access Required
        </h1>
        <p className="text-sm text-[#686058]">
          {user
            ? "Your account does not have administrator privileges."
            : "Please sign in with an administrator account to access the KAIRA Operations Dashboard."}
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/login?next=/admin"
            className="px-7 py-3 rounded-full bg-[#141210] hover:bg-[#B84A27] text-white text-sm font-semibold transition-colors"
          >
            Sign In as Admin
          </Link>
          <Link
            href="/"
            className="px-7 py-3 rounded-full border border-[#E6DFD5] bg-white text-sm font-semibold"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    );
  }

  return <AdminDashboardClient />;
}
