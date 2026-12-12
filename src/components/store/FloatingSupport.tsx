"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, PhoneCall, ExternalLink, GripHorizontal } from "lucide-react";
import { useUserSync } from "@/context/UserSync";

const BUTTON_SIZE = 54;
const VIEWPORT_MARGIN = 12;
const POS_STORAGE_KEY = "rimal_support_floating_pos";

const QUICK_TOPICS = [
  "Hi, I need help with my order.",
  "Can you help me choose the right size?",
  "What is the delivery time & charge?",
];

/**
 * Custom Support & Help SVG Icon (Headset + Help Speech Bubble)
 */
function CustomSupportHelpIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Headset band */}
      <path
        d="M5.5 14.5V13C5.5 8.30558 9.30558 4.5 14 4.5C18.6944 4.5 22.5 8.30558 22.5 13V14.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Left ear cup */}
      <rect
        x="3.5"
        y="12.5"
        width="3.6"
        height="6.4"
        rx="1.8"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      {/* Right ear cup */}
      <rect
        x="20.9"
        y="12.5"
        width="3.6"
        height="6.4"
        rx="1.8"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      {/* Microphone boom to help badge */}
      <path
        d="M22.5 18.8C22.2 21.4 20.1 22.8 16.5 23.1"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Center Help '?' */}
      <path
        d="M11.9 11.4C11.9 10.25 12.82 9.4 14 9.4C15.18 9.4 16.1 10.2 16.1 11.25C16.1 12.1 15.55 12.55 14.78 12.95C14.15 13.28 13.95 13.62 13.95 14.3"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
      <circle cx="14" cy="17.1" r="1.15" fill="currentColor" />
    </svg>
  );
}

function clampPosition(x: number, y: number) {
  if (typeof window === "undefined") return { x, y };
  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - BUTTON_SIZE - VIEWPORT_MARGIN);
  const maxY = Math.max(VIEWPORT_MARGIN, window.innerHeight - BUTTON_SIZE - VIEWPORT_MARGIN);
  return {
    x: Math.min(Math.max(VIEWPORT_MARGIN, x), maxX),
    y: Math.min(Math.max(VIEWPORT_MARGIN, y), maxY),
  };
}

function getDefaultPosition() {
  if (typeof window === "undefined") return { x: 20, y: 500 };
  const isMobile = window.innerWidth < 768;
  return clampPosition(
    window.innerWidth - BUTTON_SIZE - (isMobile ? 14 : 24),
    window.innerHeight - BUTTON_SIZE - (isMobile ? 96 : 24)
  );
}

export function FloatingSupport() {
  const pathname = usePathname();
  const { isCartOpen, isSearchOpen, showAuthModal } = useUserSync();

  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const latestPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [message, setMessage] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("https://wa.me/8801577229347");
  const [phoneDisplay, setPhoneDisplay] = useState("+880 1577-229347");

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  useEffect(() => {
    setMounted(true);

    // Load saved position or default cleanly above mobile navbar
    try {
      const saved = localStorage.getItem(POS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.x === "number" && typeof parsed?.y === "number") {
          const initialPos = clampPosition(parsed.x, parsed.y);
          latestPosRef.current = initialPos;
          setPos(initialPos);
        } else {
          const def = getDefaultPosition();
          latestPosRef.current = def;
          setPos(def);
        }
      } else {
        const def = getDefaultPosition();
        latestPosRef.current = def;
        setPos(def);
      }
    } catch {
      const def = getDefaultPosition();
      latestPosRef.current = def;
      setPos(def);
    }

    const handleResize = () => {
      setPos((prev) => {
        const clamped = clampPosition(prev.x, prev.y);
        latestPosRef.current = clamped;
        return clamped;
      });
    };
    window.addEventListener("resize", handleResize);

    // Fetch live support contact info from Storefront Settings
    Promise.all([
      fetch("/api/storefront/settings?key=footer_settings").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/storefront/settings?key=contact_settings").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([footerJson, contactJson]) => {
      const wa = footerJson?.socialLinks?.whatsapp;
      if (typeof wa === "string" && wa.trim().startsWith("https://")) {
        setWhatsappUrl(wa.trim());
      } else if (contactJson?.phone) {
        const digits = String(contactJson.phone).replace(/[^0-9]/g, "");
        if (digits.length >= 8) {
          setWhatsappUrl(`https://wa.me/${digits}`);
        }
      }
      if (contactJson?.phone && typeof contactJson.phone === "string") {
        setPhoneDisplay(contactJson.phone.trim());
      }
    });

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!mounted) return null;
  if (pathname?.startsWith("/admin")) return null;
  if (isCartOpen || isSearchOpen || showAuthModal) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      moved: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved && Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true;
      setIsDragging(true);
    }
    if (dragRef.current.moved) {
      const next = clampPosition(dragRef.current.originX + dx, dragRef.current.originY + dy);
      latestPosRef.current = next;
      setPos(next);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    setIsDragging(false);
    try {
      if (dragRef.current.pointerId !== null) {
        e.currentTarget.releasePointerCapture(dragRef.current.pointerId);
      }
    } catch {}

    if (wasMoved) {
      try {
        localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(latestPosRef.current));
      } catch {}
    } else {
      setIsOpen((prev) => !prev);
    }
  };

  const handleStartLiveChat = (customText?: string) => {
    const text = (customText ?? message).trim() || "Hello Rimal Support! I need assistance.";
    const base = whatsappUrl.split("?")[0];
    const targetUrl = `${base}?text=${encodeURIComponent(text)}`;
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  const telHref = `tel:${phoneDisplay.replace(/[^0-9+]/g, "")}`;

  return (
    <>
      {/* Draggable Floating Support Button */}
      <button
        type="button"
        aria-label="Live Support"
        title="Live Support (Drag to move)"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          left: `${pos.x}px`,
          top: `${pos.y}px`,
          width: `${BUTTON_SIZE}px`,
          height: `${BUTTON_SIZE}px`,
          touchAction: "none",
        }}
        className={`fixed z-[65] flex items-center justify-center rounded-full select-none cursor-grab active:cursor-grabbing transition-shadow duration-200 bg-gradient-to-b from-[#A61C28]/95 via-[#7A1111]/95 to-[#550000]/95 backdrop-blur-xl border border-amber-300/55 text-white shadow-[0_12px_30px_rgba(0,0,0,0.55),0_0_16px_rgba(166,28,40,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)] ${
          isDragging ? "scale-110 ring-2 ring-amber-300/70" : "hover:scale-105 active:scale-95"
        }`}
      >
        <CustomSupportHelpIcon className="w-6 h-6 text-amber-100 pointer-events-none" />
        {/* Live online pulsing indicator */}
        <span className="pointer-events-none absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-[#1a0505]" />
        </span>
      </button>

      {/* Live Support Popover Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-[64] bg-black/35 backdrop-blur-[2px]"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="fixed z-[66] bottom-24 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-24 sm:w-[340px] rounded-3xl overflow-hidden bg-[#160404]/95 backdrop-blur-2xl border border-amber-300/30 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(255,255,255,0.2)] text-white"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-[#7A1111]/85 via-[#550000]/85 to-[#2b0606]/90 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white/10 border border-amber-300/40 flex items-center justify-center">
                    <CustomSupportHelpIcon className="w-5 h-5 text-amber-200" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold tracking-wide text-white">Live Support</h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[10px] font-semibold text-emerald-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Online
                      </span>
                    </div>
                    <p className="text-[11px] text-white/65 flex items-center gap-1 mt-0.5">
                      <GripHorizontal className="w-3 h-3" />
                      Drag icon anytime to move
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close support"
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-4 space-y-3.5">
                <p className="text-xs text-white/75 leading-relaxed">
                  Need help with sizing, an order, or delivery? Pick a quick topic or message our live team directly.
                </p>

                {/* Quick preset topics */}
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setMessage(topic)}
                      className="text-left text-[11px] px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 hover:border-amber-300/40 text-white/85 transition-colors cursor-pointer"
                    >
                      {topic}
                    </button>
                  ))}
                </div>

                {/* Live chat input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleStartLiveChat();
                  }}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your question..."
                    className="flex-1 h-10 px-3.5 rounded-xl bg-white/8 border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-amber-300/60"
                  />
                  <button
                    type="submit"
                    aria-label="Start live chat"
                    className="h-10 px-3.5 rounded-xl bg-gradient-to-b from-[#A61C28] to-[#6B0F17] hover:brightness-110 border border-amber-300/40 text-xs font-semibold text-white flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Chat</span>
                  </button>
                </form>

                {/* Direct call & contact shortcuts */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/10">
                  <a
                    href={telHref}
                    className="flex items-center justify-center gap-1.5 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-medium text-white/85 transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-amber-300" />
                    <span>Call Support</span>
                  </a>
                  <Link
                    href="/contact"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-center gap-1.5 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-medium text-white/85 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-amber-300" />
                    <span>Help Center</span>
                  </Link>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
