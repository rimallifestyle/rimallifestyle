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
      {/* Liquid Glass Outer Pill */}
      <div className="relative overflow-hidden flex items-center justify-between rounded-full p-1.5 h-[66px] w-full bg-[#1a0505]/45 backdrop-blur-2xl backdrop-saturate-[180%] border border-white/25 shadow-[0_16px_42px_rgba(0,0,0,0.58),inset_0_1px_1px_rgba(255,255,255,0.38),inset_0_-2px_8px_rgba(0,0,0,0.35)]">
        {/* Top specular refraction highlight */}
        <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
        {/* Soft internal liquid glass sheen */}
        <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/[0.16] via-white/[0.03] to-black/25" />

        {NAV_ITEMS.map((item, index) => {
          const isActive = activeIndex === index;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleItemClick(index, item.id)}
              className={`relative z-10 flex items-center justify-center h-[50px] rounded-full cursor-pointer select-none transition-all duration-300 active:scale-95 ${
                isActive
                  ? "px-4 sm:px-5 text-[#140404] flex-shrink-0"
                  : "w-12 text-white/75 hover:text-white flex-shrink-0"
              }`}
            >
              {/* Animated Liquid Glass Active Pill Fill */}
              {isActive && (
                <motion.span
                  layoutId="storeMobileNavLiquidPill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-gradient-to-b from-gold/95 via-gold/85 to-amber-500/80 backdrop-blur-md border border-white/45 shadow-[0_6px_20px_rgba(212,175,55,0.45),inset_0_1px_1px_rgba(255,255,255,0.7),inset_0_-1px_3px_rgba(0,0,0,0.2)]"
                />
              )}

              <div className="relative z-10 flex items-center gap-2">
                {item.id === "profile" ? (
                  isLoggedIn ? (
                    <div
                      className={`flex items-center justify-center rounded-full font-bold uppercase text-xs transition-all duration-300 ${
                        isActive
                          ? "w-5 h-5 bg-black/20 text-[#140404] border border-black/15"
                          : "w-7 h-7 bg-white/15 text-white border border-white/30 backdrop-blur-md"
                      }`}
                    >
                      {initial}
                    </div>
                  ) : (
                    <item.icon
                      strokeWidth={isActive ? 2.4 : 1.9}
                      className={`transition-all duration-300 ${isActive ? "h-[19px] w-[19px]" : "h-[22px] w-[22px]"}`}
                    />
                  )
                ) : (
                  <item.icon
                    strokeWidth={isActive ? 2.4 : 1.9}
                    className={`transition-all duration-300 ${isActive ? "h-[19px] w-[19px]" : "h-[22px] w-[22px]"}`}
                  />
                )}

                {isActive && (
                  <span className="font-semibold text-[13px] tracking-wide overflow-hidden whitespace-nowrap">
                    {item.id === "profile" && isLoggedIn ? (userProfile?.name?.split(" ")[0] || "Account") : item.label}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
}


