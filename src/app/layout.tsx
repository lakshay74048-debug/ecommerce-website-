import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { WhatsAppSupport } from "@/components/layout/WhatsAppSupport";

export const metadata: Metadata = {
  title: {
    default: "KAIRA | Modern Indian Craft, Tech & Lifestyle Atelier",
    template: "%s | KAIRA India",
  },
  description:
    "Shop curated handloom apparel, precision acoustic audio, stoneware home living, full-grain leather carry, and minimalist timepieces. Free express shipping across India.",
  keywords: [
    "KAIRA",
    "Indian D2C ecommerce",
    "linen overshirt",
    "wireless ANC headphones",
    "leather weekender India",
    "stoneware",
  ],
  openGraph: {
    title: "KAIRA | Modern Indian Craft, Tech & Lifestyle Atelier",
    description:
      "Curated design-forward apparel, audio tech, home objects & leather goods.",
    type: "website",
    locale: "en_IN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#141210]">
        <StoreProvider>
          <Navbar />
          <CartDrawer />
          <main className="flex-1">{children}</main>
          <Footer />
          <WhatsAppSupport />
        </StoreProvider>
      </body>
    </html>
  );
}
