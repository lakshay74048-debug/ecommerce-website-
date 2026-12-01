"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AddressDTO, CartItem, UserSessionDTO } from "@/types/store";
import { apiFetch, clearAuthToken } from "@/lib/api";

const CART_STORAGE_KEY = "kaira_cart_v1";
const GUEST_WISHLIST_KEY = "kaira_wishlist_v1";

interface ToastMessage {
  id: string;
  text: string;
  type: "success" | "error" | "info";
}

interface StoreContextValue {
  user: UserSessionDTO | null;
  authLoading: boolean;
  addresses: AddressDTO[];
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: CartItem, openDrawer?: boolean) => void;
  updateCartQty: (productId: string, variantSummary: string, quantity: number) => void;
  removeFromCart: (productId: string, variantSummary: string) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  notify: (text: string, type?: "success" | "error" | "info") => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSessionDTO | null>(null);
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (text: string, type: "success" | "error" | "info" = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, text, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const refreshAuth = useCallback(async () => {
    try {
      const res = await apiFetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user || null);
      setAddresses(data.addresses || []);
      if (data.user && Array.isArray(data.wishlistIds)) {
        setWishlistIds(data.wishlistIds);
      } else {
        try {
          const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
          setWishlistIds(raw ? JSON.parse(raw) : []);
        } catch {
          setWishlistIds([]);
        }
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      setCart([]);
    }
    setCartHydrated(true);
    void refreshAuth();
  }, [refreshAuth]);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart, cartHydrated]);

  const logout = useCallback(async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    clearAuthToken();
    setUser(null);
    setAddresses([]);
    notify("Signed out successfully", "info");
  }, [notify]);

  const addToCart = useCallback(
    (item: CartItem, openDrawer = true) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) =>
            i.productId === item.productId &&
            i.variantSummary === item.variantSummary
        );
        if (idx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(
            updated[idx].quantity + item.quantity,
            item.maxStock || 20
          );
          updated[idx] = { ...updated[idx], quantity: nextQty };
          return updated;
        }
        return [...prev, item];
      });
      if (openDrawer) setCartOpen(true);
      notify(`Added ${item.name} to bag`);
    },
    [notify]
  );

  const updateCartQty = useCallback(
    (productId: string, variantSummary: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) =>
          prev.filter(
            (i) =>
              !(
                i.productId === productId &&
                i.variantSummary === variantSummary
              )
          )
        );
        return;
      }
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId && i.variantSummary === variantSummary
            ? { ...i, quantity: Math.min(quantity, i.maxStock || 20) }
            : i
        )
      );
    },
    []
  );

  const removeFromCart = useCallback(
    (productId: string, variantSummary: string) => {
      setCart((prev) =>
        prev.filter(
          (i) =>
            !(i.productId === productId && i.variantSummary === variantSummary)
        )
      );
      notify("Item removed from bag", "info");
    },
    [notify]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        setWishlistIds((prev) => {
          const exists = prev.includes(productId);
          const next = exists
            ? prev.filter((id) => id !== productId)
            : [...prev, productId];
          try {
            localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
          } catch {}
          notify(
            exists ? "Removed from wishlist" : "Saved to wishlist",
            "info"
          );
          return next;
        });
        return;
      }

      try {
        const res = await apiFetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        const data = await res.json();
        if (res.ok) {
          setWishlistIds((prev) =>
            data.wishlisted
              ? [...new Set([...prev, productId])]
              : prev.filter((id) => id !== productId)
          );
          notify(
            data.wishlisted ? "Saved to your wishlist" : "Removed from wishlist",
            "info"
          );
        }
      } catch {
        notify("Could not update wishlist", "error");
      }
    },
    [user, notify]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, i) => sum + i.quantity, 0),
    [cart]
  );
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [cart]
  );

  const value = useMemo(
    () => ({
      user,
      authLoading,
      addresses,
      refreshAuth,
      logout,
      cart,
      cartCount,
      cartSubtotal,
      cartOpen,
      setCartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      wishlistIds,
      toggleWishlist,
      notify,
    }),
    [
      user,
      authLoading,
      addresses,
      refreshAuth,
      logout,
      cart,
      cartCount,
      cartSubtotal,
      cartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      wishlistIds,
      toggleWishlist,
      notify,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      {/* Toast Stack */}
      <div
        className="fixed bottom-24 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto animate-fade-in rounded-xl px-4 py-3 text-sm font-medium shadow-lg border backdrop-blur-md ${
              t.type === "error"
                ? "bg-red-950/95 text-white border-red-800"
                : t.type === "info"
                ? "bg-[#141210]/95 text-[#FAF8F5] border-[#332E29]"
                : "bg-[#2F4F3E]/95 text-white border-[#3F6953]"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
