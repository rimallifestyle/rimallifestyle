"use client";

import { useState, useEffect } from "react";
import { Home, Store, Tag, Heart, User } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useUserSync } from "@/context/UserSync";

const NAV_ITEMS = [
  { id: "home",     icon: Home,  label: "Home",   path: "/" },
  { id: "offers",   icon: Tag,   label: "Offers", path: "/shop?sale=true" },
  { id: "shop",     icon: Store, label: "Shop",   path: "/shop" },
  { id: "wishlist", icon: Heart, label: "Saved",  path: "/account#wishlist" },
  { id: "profile",  icon: User,  label: "Profile" },
];

export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { setShowAuthModal, isLoggedIn, isCartOpen, userProfile } = useUserSync();

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const path = pathname;
    const search = typeof window !== "undefined" ? window.location.search : "";
    const hash = typeof window !== "undefined" ? window.location.hash : "";

    if (path === "/") {
      setActiveIndex(0);
    } else if (path === "/shop") {
      setActiveIndex(search.includes("sale=true") ? 1 : 2);
    } else if (path === "/account") {
      setActiveIndex(hash === "#wishlist" ? 3 : 4);
    }
  }, [pathname]);

  // Hide on admin routes, product pages, or when cart is open
  const isAdminPage = pathname?.startsWith("/admin");
  const isProductPage = pathname?.startsWith("/product/");
  if (isAdminPage || isProductPage || isCartOpen) return null;

  const handleItemClick = (index: number, id: string) => {
    setActiveIndex(index);

    switch (id) {
      case "home":
        router.push("/");
        break;
      case "offers":
        router.push("/shop?sale=true");
        break;
      case "shop":
        router.push("/shop");
        break;
      case "wishlist":
        if (isLoggedIn) {
          router.push("/account");
          setTimeout(() => { window.location.hash = "wishlist"; }, 50);
        } else {
          setShowAuthModal(true);
        }
        break;
      case "profile":
        if (isLoggedIn) {
          router.push("/account");
        } else {
          setShowAuthModal(true);
        }
        break;
    }
  };

  const initial = (userProfile?.name || userProfile?.email || "U").charAt(0).toUpperCase();

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-[calc(0.9rem+env(safe-area-inset-bottom))] left-3.5 right-3.5 z-[60] md:hidden transform-gpu will-change-transform"
    >
      {/* Liquid Glass Outer Pill (Frosted translucent bar, distinct from website bg) */}
      <div className="relative flex items-center justify-around rounded-full px-2 py-1.5 h-[64px] w-full bg-white/[0.12] backdrop-blur-2xl backdrop-saturate-[180%] border border-white/25 shadow-[0_16px_42px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.45),inset_0_-2px_8px_rgba(0,0,0,0.28)]">
        {/* Clipped glass highlight & liquid sheen layer */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
          <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />
          <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/[0.2] via-white/[0.04] to-black/20" />
        </div>

        {NAV_ITEMS.map((item, index) => {
          const isActive = activeIndex === index;
          const label =
            item.id === "profile" && isLoggedIn
              ? userProfile?.name?.split(" ")[0] || "Account"
              : item.label;

          return (
            <button
              key={item.id}
              type="button"
              aria-label={label}
              title={label}
              onClick={() => handleItemClick(index, item.id)}
              className={`relative z-10 flex items-center justify-center w-12 h-12 rounded-full cursor-pointer select-none transition-all duration-300 active:scale-95 flex-shrink-0 ${
                isActive ? "text-white" : "text-white/80 hover:text-white"
              }`}
            >
              {/* Floating Liquid Glass Label above the Active Circle Pill */}
              {isActive && (
                <motion.span
                  key={item.id}
                  initial={{ opacity: 0, y: 6, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 450, damping: 28 }}
                  className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide text-white whitespace-nowrap bg-[#7A1111]/90 backdrop-blur-xl backdrop-saturate-[180%] border border-amber-300/45 shadow-[0_6px_18px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.4)]"
                >
                  {label}
                </motion.span>
              )}

              {/* Animated Maroon Liquid Glass Active Circle Pill */}
              {isActive && (
                <motion.span
                  layoutId="storeMobileNavLiquidPill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-gradient-to-b from-[#A61C28]/95 via-[#7A1111]/95 to-[#550000]/95 backdrop-blur-md border border-amber-300/55 shadow-[0_6px_22px_rgba(166,28,40,0.6),0_0_10px_rgba(212,175,55,0.2),inset_0_1px_1px_rgba(255,255,255,0.45),inset_0_-1px_3px_rgba(0,0,0,0.3)]"
                />
              )}

              <div className="relative z-10 flex items-center justify-center">
                {item.id === "profile" ? (
                  isLoggedIn ? (
                    <div
                      className={`flex items-center justify-center rounded-full font-bold uppercase text-xs transition-all duration-300 ${
                        isActive
                          ? "w-7 h-7 bg-white/20 text-white border border-white/45"
                          : "w-7 h-7 bg-white/15 text-white border border-white/30 backdrop-blur-md"
                      }`}
                    >
                      {initial}
                    </div>
                  ) : (
                    <item.icon
                      strokeWidth={isActive ? 2.4 : 1.9}
                      className="h-[22px] w-[22px] transition-all duration-300"
                    />
                  )
                ) : (
                  <item.icon
                    strokeWidth={isActive ? 2.4 : 1.9}
                    className="h-[22px] w-[22px] transition-all duration-300"
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
}


