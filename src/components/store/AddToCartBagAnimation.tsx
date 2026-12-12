"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check } from "lucide-react";
import { useUserSync } from "@/context/UserSync";
import { productImage } from "@/components/store/products";

type Phase = "enter" | "settle" | "fly";

/**
 * Photorealistic 3D Matte Maroon Rimal Boutique Bag Animation:
 * 1. Bag opens cleanly in center spotlight (3/4 perspective, draping ribbon handles, RL hang-tag).
 * 2. Product glides smoothly into the open bag top.
 * 3. Unhurried, silky 1.35s arc upward into the Header Cart icon.
 */
export function AddToCartBagAnimation() {
  const { bagAnimation, clearBagAnimation, triggerCartPulse, setIsCartOpen } = useUserSync();
  const [phase, setPhase] = useState<Phase>("enter");
  const [targetOffset, setTargetOffset] = useState<{ x: number; y: number }>({ x: 180, y: -280 });

  useEffect(() => {
    if (!bagAnimation) return;

    setPhase("enter");

    // Measure live Header Cart button once at start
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

    // Unhurried luxury timeline (~3.05s total with slow visible upward flight)
    const settleTimer = setTimeout(() => {
      setPhase("settle");
    }, 1050);

    const flyTimer = setTimeout(() => {
      setPhase("fly");
    }, 1550);

    const pulseTimer = setTimeout(() => {
      triggerCartPulse();
    }, 2880);

    const finishTimer = setTimeout(() => {
      const shouldOpen = bagAnimation.openCartAfter !== false;
      clearBagAnimation();
      if (shouldOpen) {
        setIsCartOpen(true);
      }
    }, 3060);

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
        {/* Lightweight dark vignette */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: phase === "fly" ? 0 : 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="absolute inset-0 bg-black/45"
        />

        {/* Soft floor shadow beneath bag */}
        <motion.div
          initial={{ opacity: 0, scale: 0.65 }}
          animate={{
            opacity: phase === "fly" ? 0 : 0.85,
            scale: phase === "settle" ? 1.06 : 1,
          }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="absolute w-56 h-14 md:w-80 md:h-16 translate-y-24 md:translate-y-36 rounded-full bg-black/75 blur-xl"
        />

        {/* 3D Rimal Shopping Bag Assembly (GPU transform + opacity only) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.6, y: 26 }}
          animate={
            phase === "fly"
              ? {
                  x: targetOffset.x,
                  y: targetOffset.y,
                  scale: 0.14,
                  rotate: -4,
                  opacity: 0,
                }
              : phase === "settle"
              ? {
                  opacity: 1,
                  x: 0,
                  y: -10,
                  scale: 1.02,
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
                  // Balanced easeInOut (~1.35s) so upward glide is smooth, visible, and never rockets away
                  x: { duration: 1.35, ease: [0.42, 0, 0.58, 1] },
                  y: { duration: 1.35, ease: [0.37, 0, 0.63, 1] },
                  scale: { duration: 1.35, ease: [0.42, 0, 0.58, 1] },
                  rotate: { duration: 1.35, ease: "easeInOut" },
                  opacity: { duration: 0.3, delay: 1.05, ease: "easeIn" },
                }
              : phase === "settle"
              ? { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
              : { type: "spring", stiffness: 240, damping: 24 }
          }
          style={{ willChange: "transform, opacity" }}
          className="relative flex flex-col items-center justify-center"
        >
          {/* Real Boutique Bag Container — Larger on Desktop (md:w-72 md:h-[290px]) */}
          <div className="relative w-48 h-48 md:w-72 md:h-[288px] flex items-end justify-center">
            {/* LAYER 1 (Back): Open Bag Interior Cavity & Rear Wall */}
            <svg
              viewBox="0 0 300 280"
              className="absolute inset-0 w-full h-full z-10"
              fill="none"
            >
              <defs>
                <linearGradient id="realInnerBg" x1="150" y1="32" x2="150" y2="85" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#140203" />
                  <stop offset="100%" stopColor="#2E0508" />
                </linearGradient>
              </defs>

              {/* Back lip and inner cavity in 3/4 left perspective */}
              <path
                d="M28 42 L68 34 L276 34 L274 68 L62 68 L28 42 Z"
                fill="url(#realInnerBg)"
              />
              {/* Back top folded edge highlight */}
              <path
                d="M68 34 L276 34"
                stroke="#8F3638"
                strokeOpacity="0.6"
                strokeWidth="1.2"
              />
              {/* Subtle inner ribbon hint on rear wall */}
              <path
                d="M126 35 C135 50, 200 50, 208 35"
                stroke="#3A080A"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>

            {/* LAYER 2 (Middle): Product Dropping Smoothly Inside the Open Bag */}
            <motion.div
              initial={{ y: -150, scale: 0.9, rotate: -6, opacity: 0 }}
              animate={{
                y: [-150, -104, 24],
                scale: [0.9, 1.02, 0.66],
                rotate: [-6, 2, 0],
                opacity: [0, 1, 0.96],
              }}
              transition={{
                duration: 0.92,
                delay: 0.2,
                times: [0, 0.4, 1],
                ease: [0.25, 1, 0.35, 1],
              }}
              style={{ willChange: "transform, opacity" }}
              className="relative z-15 mb-[116px] md:mb-[174px] ml-4 md:ml-6 w-20 h-24 md:w-32 md:h-36 rounded-xl overflow-hidden border border-amber-200/75 bg-[#1B0506] shadow-[0_10px_24px_rgba(0,0,0,0.55)]"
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

            {/* LAYER 3 (Front): Photorealistic Matte Maroon 3D Perspective Bag + Ribbon Handles + Hang Tag */}
            <svg
              viewBox="0 0 300 280"
              className="absolute inset-0 w-full h-full z-20 pointer-events-none"
              fill="none"
            >
              <defs>
                {/* Matte terracotta-maroon front face with natural directional light */}
                <linearGradient id="matteFrontFace" x1="60" y1="45" x2="270" y2="255" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#7C2629" />
                  <stop offset="48%" stopColor="#651B1E" />
                  <stop offset="100%" stopColor="#480F12" />
                </linearGradient>

                {/* Deeper angled left side gusset face */}
                <linearGradient id="matteLeftGusset" x1="24" y1="44" x2="66" y2="262" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#440E11" />
                  <stop offset="65%" stopColor="#31080A" />
                  <stop offset="100%" stopColor="#230406" />
                </linearGradient>

                {/* Bottom folded triangle inside gusset */}
                <linearGradient id="gussetFoldTri" x1="26" y1="220" x2="62" y2="264" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#5B191C" />
                  <stop offset="100%" stopColor="#2B0608" />
                </linearGradient>

                {/* Draping satin-grosgrain maroon ribbon handle */}
                <linearGradient id="ribbonStrapGrad" x1="115" y1="68" x2="215" y2="140" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#4D1013" />
                  <stop offset="35%" stopColor="#6E1E22" />
                  <stop offset="68%" stopColor="#38080A" />
                  <stop offset="100%" stopColor="#671A1E" />
                </linearGradient>

                {/* Silver metallic eyelet ring */}
                <linearGradient id="silverEyelet" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#F3F4F6" />
                  <stop offset="50%" stopColor="#9CA3AF" />
                  <stop offset="100%" stopColor="#4B5563" />
                </linearGradient>

                {/* Warm champagne-gold metallic foil lettering */}
                <linearGradient id="foilWordmark" x1="80" y1="165" x2="250" y2="195" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#F2DFBE" />
                  <stop offset="50%" stopColor="#DFC08B" />
                  <stop offset="100%" stopColor="#C49A5B" />
                </linearGradient>

                {/* Square embossed RL tag */}
                <linearGradient id="hangTagMatte" x1="205" y1="95" x2="246" y2="136" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#6F2023" />
                  <stop offset="100%" stopColor="#4D1114" />
                </linearGradient>
              </defs>

              {/* LEFT 3D SIDE GUSSET */}
              <path
                d="M24 44 L62 56 L62 264 L26 236 Z"
                fill="url(#matteLeftGusset)"
              />
              {/* Bottom gusset triangle fold (like real paper shopping bag) */}
              <path
                d="M26 236 L44 214 L62 264 Z"
                fill="url(#gussetFoldTri)"
                stroke="#1D0304"
                strokeOpacity="0.45"
                strokeWidth="0.8"
              />
              {/* Vertical gusset crease line */}
              <path
                d="M44 50 L44 214"
                stroke="#160203"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />

              {/* FRONT WIDE BAG FACE */}
              <path
                d="M62 56 L276 42 L276 238 L62 264 Z"
                fill="url(#matteFrontFace)"
              />
              {/* Crisp paper edge catchlight along left corner fold */}
              <path
                d="M62 56 L62 264"
                stroke="#9C4245"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
              {/* Top rim fold highlight */}
              <path
                d="M62 56 L276 42"
                stroke="#A84A4D"
                strokeOpacity="0.5"
                strokeWidth="1.1"
              />

              {/* Soft natural shadow cast by ribbon handle onto bag front */}
              <path
                d="M127 72 C133 142, 203 140, 214 66"
                stroke="#1B0203"
                strokeOpacity="0.38"
                strokeWidth="14"
                strokeLinecap="round"
              />

              {/* Silver Grommet Eyelets */}
              <circle cx="126" cy="69" r="5" fill="#180203" stroke="url(#silverEyelet)" strokeWidth="2" />
              <circle cx="212" cy="63" r="5" fill="#180203" stroke="url(#silverEyelet)" strokeWidth="2" />

              {/* Draping Maroon Grosgrain Ribbon Handle (looping smoothly downward) */}
              <path
                d="M126 69 C130 138, 198 136, 212 63"
                stroke="url(#ribbonStrapGrad)"
                strokeWidth="11"
                strokeLinecap="round"
              />
              {/* Subtle ribbon edge sheen */}
              <path
                d="M129 70 C134 132, 194 130, 209 64"
                stroke="#9E4246"
                strokeOpacity="0.32"
                strokeWidth="1.5"
                strokeLinecap="round"
              />

              {/* Hanging Cord + Embossed Square "RL" Brand Hang-Tag on Right Eyelet */}
              <path
                d="M214 48 L212 63 L222 96"
                stroke="#220405"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              {/* Tag cast shadow */}
              <rect
                x="202"
                y="96"
                width="36"
                height="36"
                rx="2"
                transform="rotate(-2 220 114)"
                fill="#1E0203"
                fillOpacity="0.45"
              />
              {/* Matte square hang tag */}
              <rect
                x="204"
                y="94"
                width="35"
                height="35"
                rx="2"
                transform="rotate(-2 221 111)"
                fill="url(#hangTagMatte)"
                stroke="#8E383B"
                strokeOpacity="0.6"
                strokeWidth="0.9"
              />
              <circle cx="221" cy="98.5" r="1.6" fill="#220405" />
              <text
                x="221"
                y="119"
                textAnchor="middle"
                fill="#8C3A3D"
                fontSize="13"
                fontWeight="500"
                letterSpacing="1"
                fontFamily="Georgia, serif"
                transform="rotate(-2 221 114)"
              >
                RL
              </text>

              {/* Clean Foil "RIMAL" Wordmark Directly on Matte Bag Front */}
              <text
                x="170"
                y="186"
                textAnchor="middle"
                fill="url(#foilWordmark)"
                fontSize="26"
                fontWeight="400"
                letterSpacing="6.5"
                fontFamily="Georgia, serif"
                transform="rotate(-3.6 170 186)"
              >
                RIMAL
              </text>
              <text
                x="170"
                y="201"
                textAnchor="middle"
                fill="#E8D3B0"
                fillOpacity="0.72"
                fontSize="6.8"
                fontWeight="500"
                letterSpacing="3.4"
                transform="rotate(-3.6 170 201)"
              >
                LIFESTYLE
              </text>
            </svg>

            {/* LAYER 4: Subtle "Added to Bag" badge right as product settles */}
            <motion.div
              initial={{ opacity: 0, scale: 0.75, y: 6 }}
              animate={{
                opacity: phase === "settle" ? 1 : 0,
                scale: phase === "settle" ? 1 : 0.85,
                y: phase === "settle" ? 0 : 6,
              }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="absolute -bottom-3 z-30 inline-flex items-center gap-1.5 rounded-full bg-[#1C0406] border border-amber-200/65 px-3.5 py-1 text-[11px] md:text-xs font-semibold text-amber-100 shadow-lg whitespace-nowrap"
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
