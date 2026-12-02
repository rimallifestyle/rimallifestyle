"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { useUserSync } from "@/context/UserSync";
import { AuthModal } from "@/components/store/AuthModal";
import { CartSidebar } from "@/components/store/CartSidebar";
import { SearchOverlay } from "@/components/store/SearchOverlay";
import { MobileNav } from "@/components/store/MobileNav";
import { FloatingWhatsApp } from "@/components/store/FloatingWhatsApp";

export function GlobalModals() {
  const pathname = usePathname();
  const {
    isLoggedIn,
    setIsLoggedIn,
    setUserProfile,
    showAuthModal,
    setShowAuthModal,
  } = useUserSync();

  // Do not render storefront modals, bottom navbar, or WhatsApp widget on admin routes
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const handleAuthComplete = (authData: { name: string; email: string }) => {
    setIsLoggedIn(true);
    setUserProfile({
      name: authData.name,
      email: authData.email,
    } as any);
    setShowAuthModal(false);
  };

  return (
    <>
      {showAuthModal && !isLoggedIn && (
        <AuthModal onComplete={handleAuthComplete} onCancel={() => setShowAuthModal(false)} />
      )}
      <CartSidebar />
      <SearchOverlay />
      <MobileNav />
      <FloatingWhatsApp />
    </>
  );
}
