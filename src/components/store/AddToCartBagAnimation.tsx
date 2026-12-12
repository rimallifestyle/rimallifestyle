"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check } from "lucide-react";
import { useUserSync } from "@/context/UserSync";
import { productImage } from "@/components/store/products";

type Phase = "drop" | "fly";

/**
 * Animated Custom Rimal Shopping Bag Overlay:
 * 1. Pops up a luxury maroon & gold Rimal shopping bag.
 * 2. Drops the selected product down inside the open bag.
 * 3. Squashes/settles the bag, then flies it cleanly into the header Cart icon.
 */
export function AddToCartBagAnimation() {
  const { bagAnimation, clearBagAnimation, triggerCartPulse, setIsCartOpen } = useUserSync();
  const [phase, setPhase] = useState<Phase>("drop");
  const [targetOffset, setTargetOffset] = useState<{ x: number; y: number }>({ x: 140, y: -260 });

  useEffect(() => {
    if (!bagAnimation) return;

    setPhase("drop");

    // Measure live position of the Header Cart button for pixel-accurate flight
    const targetEl = document.querySelector('[data-cart-target="true"]') as HTMLElement | null;
    if (targetEl && typeof window !== "undefined") {
      const rect = targetEl.getBoundingClientRect();
      setTargetOffset({
        x: rect.left + rect.width / 2 - window.innerWidth / 2,
        y: rect.top + rect.height / 2 - window.innerHeight / 2,
      });
    } else if (typeof window !== "undefined") {
      setTargetOffset({
        x: window.innerWidth / 2 - 40,
        y: -window.innerHeight / 2 + 36,
      });
    }

    const flyTimer = setTimeout(() => {
      setPhase("fly");
    }, 840);

    const pulseTimer = setTimeout(() => {
      triggerCartPulse();
    }, 1340);

    const finishTimer = setTimeout(() => {
      const shouldOpen = bagAnimation.openCartAfter !== false;
      clearBagAnimation();
      if (shouldOpen) {
        setIsCartOpen(true);
      }
    }, 1450);

    return () => {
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
        {/* Subtle spotlight backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: phase === "fly" ? 0 : 1 }}
          transition={{ duration: 0.25 }}
          className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
        />

        {/* Entire Bag Assembly that stays centered during drop, then flies to Cart icon */}
        <motion.div
          initial={{ opacity: 0, scale: 0.45, y: 34 }}
          animate={
            phase === "fly"
              ? {
                  opacity: [1, 1, 0.15],
                  x: [0, targetOffset.x * 0.42, targetOffset.x],
                  y: [0, targetOffset.y * 0.28 - 44, targetOffset.y],
                  scale: [1, 0.72, 0.16],
                  rotate: [0, -8, 12],
                }
              : {
                  opacity: 1,
                  x: 0,
                  y: 0,
                  scale: [0.45, 1.06, 1, 1, 1.04, 1],
                  scaleY: [0.6, 1.04, 1, 1, 0.9, 1],
                  scaleX: [0.8, 0.98, 1, 1, 1.07, 1],
                  rotate: 0,
                }
          }
          transition={
            phase === "fly"
              ? { duration: 0.52, ease: [0.22, 1, 0.36, 1] }
              : {
                  duration: 0.82,
                  times: [0, 0.26, 0.38, 0.66, 0.78, 1],
                  ease: "easeOut",
                }
          }
          className="relative flex flex-col items-center justify-center"
        >
          {/* Floating Glow Halo behind Bag */}
          <div className="absolute w-44 h-44 rounded-full bg-gradient-to-tr from-[#7A1111]/45 via-amber-400/20 to-transparent blur-2xl" />

          {/* Custom Rimal Luxury Bag + Layered Product Drop */}
          <div className="relative w-40 h-48 flex items-end justify-center">
            {/* Layer 1 (Back): Bag Interior & Rear Handle */}
            <svg
              viewBox="0 0 160 185"
              className="absolute inset-0 w-full h-full z-10 drop-shadow-[0_18px_35px_rgba(0,0,0,0.6)]"
              fill="none"
            >
              {/* Rear golden cord handle */}
              <path
                d="M56 52 C56 20, 104 20, 104 52"
                stroke="#B4831D"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Dark inner mouth of bag */}
              <path
                d="M26 52 L134 52 L128 72 L32 72 Z"
                fill="#220406"
                stroke="#D4AF37"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
            </svg>

            {/* Layer 2 (Middle): Product Thumbnail Dropping Inside the Open Bag */}
            <motion.div
              initial={{ y: -135, scale: 0.85, rotate: -10, opacity: 0 }}
              animate={{
                y: [-135, -86, 16],
                scale: [0.85, 1.06, 0.62],
                rotate: [-10, 5, 0],
                opacity: [0, 1, 0.95],
              }}
              transition={{
                duration: 0.64,
                delay: 0.14,
                times: [0, 0.42, 1],
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative z-15 mb-[72px] w-20 h-24 rounded-xl overflow-hidden border-2 border-amber-300/80 bg-card shadow-[0_12px_28px_rgba(0,0,0,0.65)]"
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

            {/* Layer 3 (Front): Custom Rimal Maroon & Gold Bag Body (masks bottom of dropped product) */}
            <svg
              viewBox="0 0 160 185"
              className="absolute inset-0 w-full h-full z-20 pointer-events-none"
              fill="none"
            >
              <defs>
                <linearGradient id="rimalBagFront" x1="20" y1="52" x2="140" y2="176" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#9E1B24" />
                  <stop offset="50%" stopColor="#720D14" />
                  <stop offset="100%" stopColor="#430408" />
                </linearGradient>
                <linearGradient id="rimalBagGold" x1="0" y1="0" x2="160" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#F5D77F" />
                  <stop offset="50%" stopColor="#D4AF37" />
                  <stop offset="100%" stopColor="#AA8220" />
                </linearGradient>
              </defs>

              {/* Bag body trapezoid with rounded bottom */}
              <path
                d="M26 54 L134 54 L144 162 C145 170 139 176 131 176 L29 176 C21 176 15 170 16 162 Z"
                fill="url(#rimalBagFront)"
                stroke="url(#rimalBagGold)"
                strokeWidth="1.6"
              />

              {/* Subtle side fold highlights */}
              <path d="M35 55 L29 174" stroke="white" strokeOpacity="0.14" strokeWidth="1.2" />
              <path d="M125 55 L131 174" stroke="black" strokeOpacity="0.3" strokeWidth="1.4" />

              {/* Top gold foil lip */}
              <path
                d="M26 54 L134 54 L135 63 L25 63 Z"
                fill="#550000"
                stroke="url(#rimalBagGold)"
                strokeWidth="1.2"
              />

              {/* Front cord eyelets */}
              <circle cx="56" cy="60" r="2.6" fill="#F5D77F" />
              <circle cx="104" cy="60" r="2.6" fill="#F5D77F" />

              {/* Front golden cord handle */}
              <path
                d="M56 60 C56 26, 104 26, 104 60"
                stroke="url(#rimalBagGold)"
                strokeWidth="4.8"
                strokeLinecap="round"
              />

              {/* Custom RIMAL Crest / Wordmark on Bag */}
              <rect
                x="44"
                y="95"
                width="72"
                height="34"
                rx="6"
                fill="#1D0305"
                fillOpacity="0.45"
                stroke="url(#rimalBagGold)"
                strokeOpacity="0.6"
                strokeWidth="1"
              />
              <text
                x="80"
                y="113"
                textAnchor="middle"
                fill="url(#rimalBagGold)"
                fontSize="14"
                fontWeight="700"
                letterSpacing="3.5"
                fontFamily="Georgia, serif"
              >
                RIMAL
              </text>
              <text
                x="80"
                y="123"
                textAnchor="middle"
                fill="#F5E6C4"
                fillOpacity="0.85"
                fontSize="5.2"
                fontWeight="600"
                letterSpacing="2"
              >
                LIFESTYLE
              </text>
            </svg>

            {/* Layer 4 (Badge): Crisp check pop when product settles inside */}
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: [0, 1, 1], scale: [0.4, 1.15, 1] }}
              transition={{ delay: 0.62, duration: 0.22 }}
              className="absolute -bottom-2 z-30 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#550000] to-[#7A1111] border border-amber-300/70 px-3 py-1 text-[11px] font-semibold text-amber-100 shadow-lg"
            >
              <Check className="w-3 h-3 text-emerald-400" strokeWidth={3} />
              <span>Added to Bag</span>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
