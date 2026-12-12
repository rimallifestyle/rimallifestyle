"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check } from "lucide-react";
import { useUserSync } from "@/context/UserSync";
import { productImage } from "@/components/store/products";

type Phase = "enter" | "settle" | "fly";

/**
 * Smooth 60fps Custom Rimal 3D Luxury Shopping Bag Animation:
 * 1. Bag scales in cleanly at screen center (larger on desktop).
 * 2. Product glides smoothly from above down inside the open 3D bag collar.
 * 3. Bag settles with a gentle bounce, then arcs smoothly into the Header Cart icon.
 */
export function AddToCartBagAnimation() {
  const { bagAnimation, clearBagAnimation, triggerCartPulse, setIsCartOpen } = useUserSync();
  const [phase, setPhase] = useState<Phase>("enter");
  const [targetOffset, setTargetOffset] = useState<{ x: number; y: number }>({ x: 180, y: -280 });

  useEffect(() => {
    if (!bagAnimation) return;

    setPhase("enter");

    // Measure live position of the Header Cart button once at start (no per-frame layout reads)
    const targetEl = document.querySelector('[data-cart-target="true"]') as HTMLElement | null;
    if (targetEl && typeof window !== "undefined") {
      const rect = targetEl.getBoundingClientRect();
      setTargetOffset({
        x: rect.left + rect.width / 2 - window.innerWidth / 2,
        y: rect.top + rect.height / 2 - window.innerHeight / 2,
      });
    } else if (typeof window !== "undefined") {
      setTargetOffset({
        x: window.innerWidth / 2 - 44,
        y: -window.innerHeight / 2 + 40,
      });
    }

    // Smooth, unhurried timeline (~2.35s total)
    const settleTimer = setTimeout(() => {
      setPhase("settle");
    }, 1020);

    const flyTimer = setTimeout(() => {
      setPhase("fly");
    }, 1480);

    const pulseTimer = setTimeout(() => {
      triggerCartPulse();
    }, 2160);

    const finishTimer = setTimeout(() => {
      const shouldOpen = bagAnimation.openCartAfter !== false;
      clearBagAnimation();
      if (shouldOpen) {
        setIsCartOpen(true);
      }
    }, 2340);

    return () => {
      clearTimeout(settleTimer);
      clearTimeout(flyTimer);
      clearTimeout(pulseTimer);
      clearTimeout(finishTimer);
    };
  }, [bagAnimation?.key]);

  if (!bagAnimation) return null;

  const { product } = bagAnimation;
  const isCustomImage = Boolean(product.image && product.image !== productImage);

  return (
    <AnimatePresence>
      <div
        key={bagAnimation.key}
        className="pointer-events-none fixed inset-0 z-[95] flex items-center justify-center overflow-hidden"
        aria-hidden="true"
      >
        {/* Lightweight GPU-friendly dark spotlight vignette (no expensive fullscreen backdrop-blur) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: phase === "fly" ? 0 : 1 }}
          transition={{ duration: 0.38, ease: "easeOut" }}
          className="absolute inset-0 bg-black/45"
        />

        {/* Soft ambient floor glow under the bag */}
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{
            opacity: phase === "fly" ? 0 : 0.85,
            scale: phase === "settle" ? 1.08 : 1,
          }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="absolute w-52 h-14 md:w-72 md:h-16 translate-y-24 md:translate-y-36 rounded-full bg-black/70 blur-xl"
        />

        {/* Entire 3D Bag Assembly — separate X & Y bezier curves create a pure silky parabolic arc */}
        <motion.div
          initial={{ opacity: 0, scale: 0.55, y: 28 }}
          animate={
            phase === "fly"
              ? {
                  x: targetOffset.x,
                  y: targetOffset.y,
                  scale: 0.14,
                  rotate: -6,
                  opacity: 0,
                }
              : phase === "settle"
              ? {
                  opacity: 1,
                  x: 0,
                  y: -10,
                  scale: 1.03,
                  rotate: 0,
                }
              : {
                  opacity: 1,
                  x: 0,
                  y: 0,
                  scale: 1,
                  rotate: 0,
                }
          }
          transition={
            phase === "fly"
              ? {
                  // Different ease curves for X vs Y trace a single continuous arc with zero midpoint kink
                  x: { duration: 0.72, ease: [0.42, 0, 0.2, 1] },
                  y: { duration: 0.72, ease: [0.16, 1, 0.3, 1] },
                  scale: { duration: 0.72, ease: [0.4, 0, 0.2, 1] },
                  rotate: { duration: 0.72, ease: "easeOut" },
                  opacity: { duration: 0.24, delay: 0.48, ease: "easeIn" },
                }
              : phase === "settle"
              ? { duration: 0.38, ease: [0.22, 1, 0.36, 1] }
              : { type: "spring", stiffness: 260, damping: 24 }
          }
          style={{ willChange: "transform, opacity" }}
          className="relative flex flex-col items-center justify-center"
        >
          {/* Realistic 3D Boutique Rimal Bag (Larger on Desktop: md:w-64 md:h-[300px]) */}
          <div className="relative w-44 h-52 md:w-64 md:h-[300px] flex items-end justify-center">
            {/* LAYER 1 (Back): Open 3D Interior Lining, Side Gusset Rim & Rear Rope Handle */}
            <svg
              viewBox="0 0 240 280"
              className="absolute inset-0 w-full h-full z-10"
              fill="none"
            >
              <defs>
                <linearGradient id="bagInnerLining" x1="120" y1="68" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#140203" />
                  <stop offset="100%" stopColor="#3B060A" />
                </linearGradient>
                <linearGradient id="backRopeGold" x1="82" y1="22" x2="158" y2="74" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#9C731A" />
                  <stop offset="50%" stopColor="#C89D32" />
                  <stop offset="100%" stopColor="#855E10" />
                </linearGradient>
              </defs>

              {/* Rear braided handle loop */}
              <path
                d="M84 74 C84 22, 156 22, 156 74"
                stroke="url(#backRopeGold)"
                strokeWidth="5.5"
                strokeLinecap="round"
              />

              {/* 3D Open Top Collar / Inner Mouth */}
              <path
                d="M44 74 L196 74 L212 92 L28 92 Z"
                fill="url(#bagInnerLining)"
                stroke="#D4AF37"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
              {/* Inner back fold shadow */}
              <path
                d="M44 74 L196 74 L196 86 L44 86 Z"
                fill="#0C0102"
                fillOpacity="0.65"
              />
            </svg>

            {/* LAYER 2 (Middle): Product Gliding Smoothly Inside the Open 3D Bag */}
            <motion.div
              initial={{ y: -155, scale: 0.92, rotate: -7, opacity: 0 }}
              animate={{
                y: [-155, -108, 22],
                scale: [0.92, 1.03, 0.7],
                rotate: [-7, 3, 0],
                opacity: [0, 1, 0.96],
              }}
              transition={{
                duration: 0.92,
                delay: 0.22,
                times: [0, 0.4, 1],
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ willChange: "transform, opacity" }}
              className="relative z-15 mb-[108px] md:mb-[156px] w-20 h-24 md:w-32 md:h-36 rounded-xl overflow-hidden border-2 border-amber-300/85 bg-[#1B0506] shadow-[0_10px_24px_rgba(0,0,0,0.55)]"
            >
              <div
                className="w-full h-full bg-center bg-no-repeat"
                style={{
                  backgroundImage: `url(${product.image ?? productImage})`,
                  backgroundSize: product.bgSize ?? (isCustomImage ? "cover" : "300% 200%"),
                  backgroundPosition: product.bgPos || "center",
                }}
              />
            </motion.div>

            {/* LAYER 3 (Front): Realistic 3D Maroon Boutique Bag Body, Gussets, Eyelets & Gold Rope Handle */}
            <svg
              viewBox="0 0 240 280"
              className="absolute inset-0 w-full h-full z-20 pointer-events-none"
              fill="none"
            >
              <defs>
                {/* Realistic matte-luxe diagonal lighting on front panel */}
                <linearGradient id="realBagFront" x1="28" y1="88" x2="188" y2="262" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#9E1A24" />
                  <stop offset="38%" stopColor="#7A1118" />
                  <stop offset="78%" stopColor="#56080D" />
                  <stop offset="100%" stopColor="#3B0307" />
                </linearGradient>
                {/* Darker angled right 3D side gusset */}
                <linearGradient id="realBagGusset" x1="186" y1="88" x2="218" y2="255" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#460509" />
                  <stop offset="55%" stopColor="#2F0306" />
                  <stop offset="100%" stopColor="#1D0103" />
                </linearGradient>
                {/* Brushed metallic gold foil */}
                <linearGradient id="realGoldFoil" x1="30" y1="70" x2="205" y2="250" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FCE79C" />
                  <stop offset="45%" stopColor="#D4AF37" />
                  <stop offset="100%" stopColor="#9E7419" />
                </linearGradient>
                {/* Specular highlight streak on bag front */}
                <linearGradient id="bagGlossSheen" x1="35" y1="90" x2="115" y2="245" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="white" stopOpacity="0.16" />
                  <stop offset="50%" stopColor="white" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="white" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Right 3D Depth Gusset Face + Gusset Crease */}
              <path
                d="M186 90 L212 76 L222 240 C222 248 216 254 209 257 L190 264 Z"
                fill="url(#realBagGusset)"
                stroke="#D4AF37"
                strokeOpacity="0.32"
                strokeWidth="1"
              />
              {/* Side gusset V-fold crease line */}
              <path
                d="M212 76 L203 160 L218 248"
                stroke="black"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <path
                d="M203 160 L190 264"
                stroke="white"
                strokeOpacity="0.07"
                strokeWidth="1"
              />

              {/* Front Bag Body */}
              <path
                d="M28 90 L186 90 L192 254 C192 260 187 265 181 265 L35 265 C29 265 24 260 24 254 Z"
                fill="url(#realBagFront)"
                stroke="url(#realGoldFoil)"
                strokeOpacity="0.65"
                strokeWidth="1.4"
              />

              {/* Left diagonal sheen for paper/satin volume */}
              <path
                d="M28 90 L126 90 L110 265 L35 265 C29 265 24 260 24 254 Z"
                fill="url(#bagGlossSheen)"
              />

              {/* Subtle bottom fold crease */}
              <path
                d="M26 246 L190 246"
                stroke="black"
                strokeOpacity="0.22"
                strokeWidth="1.2"
              />
              <path
                d="M26 247.5 L190 247.5"
                stroke="white"
                strokeOpacity="0.07"
                strokeWidth="0.9"
              />

              {/* Folded Top Collar Cuff */}
              <path
                d="M28 90 L186 90 L186 105 L28 105 Z"
                fill="#59080E"
                fillOpacity="0.7"
              />
              <path
                d="M28 90 L186 90"
                stroke="url(#realGoldFoil)"
                strokeWidth="1.8"
              />

              {/* Soft handle shadow cast onto collar */}
              <ellipse cx="72" cy="100" rx="5.5" ry="2.2" fill="black" fillOpacity="0.35" />
              <ellipse cx="142" cy="100" rx="5.5" ry="2.2" fill="black" fillOpacity="0.35" />

              {/* Metallic Gold Grommet Eyelets */}
              <circle cx="72" cy="98" r="4.5" fill="#1F0305" stroke="url(#realGoldFoil)" strokeWidth="1.8" />
              <circle cx="142" cy="98" r="4.5" fill="#1F0305" stroke="url(#realGoldFoil)" strokeWidth="1.8" />

              {/* Twisted / Braided Silk-Gold Front Cord Handle */}
              <path
                d="M72 98 C72 34, 142 34, 142 98"
                stroke="url(#realGoldFoil)"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              {/* Subtle highlight strand on rope handle */}
              <path
                d="M74 94 C76 42, 138 42, 140 94"
                stroke="#FFF7D6"
                strokeOpacity="0.45"
                strokeWidth="1.5"
                strokeDasharray="4 6"
                strokeLinecap="round"
              />

              {/* Embossed RIMAL Foil Crest on Bag Front */}
              <rect
                x="56"
                y="150"
                width="102"
                height="48"
                rx="8"
                fill="#200305"
                fillOpacity="0.45"
                stroke="url(#realGoldFoil)"
                strokeOpacity="0.72"
                strokeWidth="1.2"
              />
              <rect
                x="60"
                y="154"
                width="94"
                height="40"
                rx="5"
                stroke="url(#realGoldFoil)"
                strokeOpacity="0.28"
                strokeWidth="0.75"
              />
              <text
                x="107"
                y="175"
                textAnchor="middle"
                fill="url(#realGoldFoil)"
                fontSize="19"
                fontWeight="700"
                letterSpacing="4.5"
                fontFamily="Georgia, serif"
              >
                RIMAL
              </text>
              <text
                x="107"
                y="187"
                textAnchor="middle"
                fill="#F7E8C8"
                fillOpacity="0.88"
                fontSize="6.5"
                fontWeight="600"
                letterSpacing="2.6"
              >
                LIFESTYLE
              </text>
            </svg>

            {/* LAYER 4: Subtle "Added to Bag" badge right as product settles */}
            <motion.div
              initial={{ opacity: 0, scale: 0.7, y: 6 }}
              animate={{
                opacity: phase === "enter" ? 0 : phase === "settle" ? 1 : 0,
                scale: phase === "settle" ? 1 : 0.85,
                y: phase === "settle" ? 0 : 6,
              }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="absolute -bottom-3 z-30 inline-flex items-center gap-1.5 rounded-full bg-[#1C0406] border border-amber-300/75 px-3.5 py-1 text-[11px] md:text-xs font-semibold text-amber-100 shadow-lg whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400" strokeWidth={3} />
              <span>Added to Bag</span>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
