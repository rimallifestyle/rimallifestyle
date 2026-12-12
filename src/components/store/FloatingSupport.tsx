"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, PhoneCall, ExternalLink, Sparkles, ArrowUpRight, RotateCcw } from "lucide-react";
import { useUserSync } from "@/context/UserSync";

const BUTTON_SIZE = 56;
const VIEWPORT_MARGIN = 12;
const POS_STORAGE_KEY = "rimal_support_floating_pos";

const QUICK_TOPICS = [
  { label: "Track Order", text: "Hi, I would like to check my order status." },
  { label: "Size & Fit", text: "Can you help me choose the right size?" },
  { label: "Delivery Info", text: "What is the delivery charge and estimated time?" },
];

type ChatEntry = {
  id: string;
  sender: "agent" | "user";
  text: string;
  showCta?: boolean;
};

/**
 * Custom Support & Help SVG Icon (Headset + Help Speech Mark)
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
      <path
        d="M5.5 14.5V13C5.5 8.30558 9.30558 4.5 14 4.5C18.6944 4.5 22.5 8.30558 22.5 13V14.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <rect
        x="3.5"
        y="12.5"
        width="3.6"
        height="6.4"
        rx="1.8"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <rect
        x="20.9"
        y="12.5"
        width="3.6"
        height="6.4"
        rx="1.8"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M22.5 18.8C22.2 21.4 20.1 22.8 16.5 23.1"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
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
  const [hasCustomPos, setHasCustomPos] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const latestPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [message, setMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [whatsappUrl, setWhatsappUrl] = useState("https://wa.me/8801577229347");
  const [phoneDisplay, setPhoneDisplay] = useState("+880 1577-229347");

  const chatScrollRef = useRef<HTMLDivElement | null>(null);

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

    try {
      const saved = localStorage.getItem(POS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.x === "number" && typeof parsed?.y === "number") {
          const initialPos = clampPosition(parsed.x, parsed.y);
          latestPosRef.current = initialPos;
          setPos(initialPos);
          setHasCustomPos(true);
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

  // Choreographed typing -> welcome greeting animation each time chat opens fresh
  useEffect(() => {
    if (!isOpen) return;
    if (messages.length > 0) return;
    setIsTyping(true);
    const timer = setTimeout(() => {
      setIsTyping(false);
      setMessages([
        {
          id: "welcome",
          sender: "agent",
          text: "Assalamu Alaikum! Welcome to Rimal Concierge. How can we assist you with sizing, orders, or styling today?",
        },
      ]);
    }, 550);
    return () => clearTimeout(timer);
  }, [isOpen, messages.length]);

  // Keep chat scrolled to latest message
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, isTyping]);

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
      setHasCustomPos(true);
      try {
        localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(latestPosRef.current));
      } catch {}
    } else {
      setIsOpen((prev) => !prev);
    }
  };

  const handleResetPosition = () => {
    const def = getDefaultPosition();
    latestPosRef.current = def;
    setPos(def);
    setHasCustomPos(false);
    try {
      localStorage.removeItem(POS_STORAGE_KEY);
    } catch {}
  };

  const openWhatsAppWithText = (textToSend: string) => {
    const clean = textToSend.trim() || "Hello Rimal Support! I need assistance.";
    const base = whatsappUrl.split("?")[0];
    window.open(`${base}?text=${encodeURIComponent(clean)}`, "_blank", "noopener,noreferrer");
  };

  const handleSendInWidget = (customText?: string) => {
    const text = (customText ?? message).trim();
    if (!text) return;
    const userMsg: ChatEntry = { id: `u-${Date.now()}`, sender: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setMessage("");

    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: "agent",
          text: `Got it! Tap below to connect instantly with our live agent on WhatsApp with your message ready.`,
          showCta: true,
        },
      ]);
    }, 450);
  };

  const telHref = `tel:${phoneDisplay.replace(/[^0-9+]/g, "")}`;
  const lastUserText =
    [...messages].reverse().find((m) => m.sender === "user")?.text ||
    "Hello Rimal Support! I need assistance.";

  // Dynamic transform origin anchored toward button's corner for morph-out feel
  const isRightSide = typeof window !== "undefined" ? pos.x > window.innerWidth / 2 : true;
  const isBottomHalf = typeof window !== "undefined" ? pos.y > window.innerHeight / 2 : true;
  const morphOrigin = `${isRightSide ? "85%" : "15%"} ${isBottomHalf ? "100%" : "0%"}`;

  return (
    <>
      {/* Draggable Liquid Glass Floating Support Orb */}
      <motion.button
        type="button"
        aria-label={isOpen ? "Close Live Support" : "Open Live Support"}
        title="Live Support (Drag to move)"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        whileTap={{ scale: 0.92 }}
        style={{
          left: `${pos.x}px`,
          top: `${pos.y}px`,
          width: `${BUTTON_SIZE}px`,
          height: `${BUTTON_SIZE}px`,
          touchAction: "none",
        }}
        className={`fixed z-[67] flex items-center justify-center rounded-full select-none cursor-grab active:cursor-grabbing transition-shadow duration-300 bg-gradient-to-br from-[#B81D2B]/90 via-[#7A1111]/90 to-[#450205]/95 backdrop-blur-2xl backdrop-saturate-[180%] border border-amber-300/60 text-white shadow-[0_14px_34px_rgba(0,0,0,0.6),0_0_22px_rgba(184,29,43,0.5),inset_0_1.5px_2px_rgba(255,255,255,0.5),inset_0_-2px_6px_rgba(0,0,0,0.35)] ${
          isDragging ? "scale-110 ring-4 ring-amber-300/40" : "hover:scale-105"
        }`}
      >
        {/* Top curved glass reflection */}
        <span className="pointer-events-none absolute inset-x-2.5 top-1 h-3 rounded-full bg-gradient-to-b from-white/40 to-transparent blur-[1px]" />

        <motion.span
          animate={{ rotate: isOpen ? 90 : 0, scale: isOpen ? 0.92 : 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 26 }}
          className="relative z-10 flex items-center justify-center pointer-events-none"
        >
          {isOpen ? (
            <X className="w-6 h-6 text-amber-100" />
          ) : (
            <CustomSupportHelpIcon className="w-6 h-6 text-amber-100" />
          )}
        </motion.span>

        {/* Live online pulsing indicator */}
        {!isOpen && (
          <span className="pointer-events-none absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-[#1a0505]" />
          </span>
        )}
      </motion.button>

      {/* Modern Liquid Glass Live Chat Modal */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Frosted Ambient Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 z-[65] bg-black/45 backdrop-blur-sm"
              onClick={() => setIsOpen(false)}
            />

            {/* Morphing Liquid Glass Chat Card */}
            <motion.div
              initial={{
                opacity: 0,
                scale: 0.35,
                y: 36,
                filter: "blur(14px)",
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                filter: "blur(0px)",
              }}
              exit={{
                opacity: 0,
                scale: 0.4,
                y: 28,
                filter: "blur(10px)",
              }}
              transition={{
                type: "spring",
                stiffness: 360,
                damping: 25,
                mass: 0.85,
              }}
              style={{ transformOrigin: morphOrigin }}
              className="fixed z-[66] bottom-24 left-3.5 right-3.5 sm:left-auto sm:right-6 sm:bottom-24 sm:w-[375px] rounded-[28px] overflow-hidden bg-white/[0.08] backdrop-blur-3xl backdrop-saturate-[200%] border border-white/25 shadow-[0_28px_70px_rgba(0,0,0,0.75),inset_0_1.5px_1.5px_rgba(255,255,255,0.42),inset_0_-2px_10px_rgba(0,0,0,0.35)] text-white"
            >
              {/* Internal Liquid Glass Ambient Refraction Orbs & Specular Rim */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -top-20 -right-16 w-48 h-48 rounded-full bg-[#B81D2B]/35 blur-3xl" />
                <div className="absolute -bottom-20 -left-16 w-48 h-48 rounded-full bg-amber-400/15 blur-3xl" />
                <div className="absolute inset-0 bg-gradient-to-b from-[#1a0505]/70 via-[#120303]/75 to-[#0b0202]/85" />
                <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/65 to-transparent" />
              </div>

              {/* Liquid Glass Header */}
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06, duration: 0.25 }}
                className="relative z-10 flex items-center justify-between px-4 py-3.5 bg-gradient-to-r from-[#8E1520]/65 via-[#550000]/55 to-white/[0.06] border-b border-white/15 backdrop-blur-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-white/25 to-white/5 border border-amber-300/50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5)] flex items-center justify-center">
                    <CustomSupportHelpIcon className="w-5 h-5 text-amber-200" />
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#2a0709]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold tracking-wide text-white">Rimal Concierge</h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-400/35 text-[10px] font-semibold text-emerald-300">
                        Live
                      </span>
                    </div>
                    <p className="text-[11px] text-white/65 mt-0.5">
                      Replies in under 2 mins
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {hasCustomPos && (
                    <button
                      type="button"
                      onClick={handleResetPosition}
                      title="Reset button position"
                      aria-label="Reset button position"
                      className="p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/75 hover:text-white transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close support"
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/80 hover:text-white transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>

              {/* Liquid Glass Chat Thread */}
              <div
                ref={chatScrollRef}
                className="relative z-10 px-4 py-4 space-y-3 max-h-[260px] overflow-y-auto custom-scrollbar"
              >
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 26 }}
                    className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed backdrop-blur-xl ${
                        msg.sender === "user"
                          ? "rounded-br-md bg-gradient-to-b from-[#A61C28]/90 to-[#6B0F17]/90 border border-amber-300/35 text-white shadow-[0_6px_18px_rgba(166,28,40,0.35),inset_0_1px_1px_rgba(255,255,255,0.35)]"
                          : "rounded-bl-md bg-white/[0.11] border border-white/20 text-white/95 shadow-[0_6px_20px_rgba(0,0,0,0.25),inset_0_1px_1px_rgba(255,255,255,0.28)]"
                      }`}
                    >
                      {msg.text}
                    </div>
                    {msg.showCta && (
                      <button
                        type="button"
                        onClick={() => openWhatsAppWithText(lastUserText)}
                        className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-emerald-500/90 to-emerald-600/90 hover:brightness-110 border border-white/30 text-xs font-semibold text-white shadow-[0_6px_20px_rgba(16,185,129,0.35),inset_0_1px_1px_rgba(255,255,255,0.45)] transition-all cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Continue on Live WhatsApp</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </motion.div>
                ))}

                {/* Live Typing Indicator */}
                {isTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md px-3.5 py-2.5 bg-white/[0.10] border border-white/20 backdrop-blur-xl"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-bounce" />
                  </motion.div>
                )}

                {/* Quick Glass Topic Chips */}
                {messages.length <= 1 && !isTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="flex flex-wrap gap-1.5 pt-1"
                  >
                    {QUICK_TOPICS.map((topic) => (
                      <button
                        key={topic.label}
                        type="button"
                        onClick={() => handleSendInWidget(topic.text)}
                        className="px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.18] border border-white/20 hover:border-amber-300/50 text-[11px] font-medium text-amber-100 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition-all cursor-pointer active:scale-95"
                      >
                        {topic.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>

              {/* Liquid Glass Pill Composer & Quick Actions */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.25 }}
                className="relative z-10 px-4 pb-4 pt-2 border-t border-white/10 bg-white/[0.03] backdrop-blur-xl space-y-2.5"
              >
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendInWidget();
                  }}
                  className="flex items-center gap-2 p-1 rounded-full bg-white/[0.10] border border-white/20 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)] focus-within:border-amber-300/60 transition-colors"
                >
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask anything..."
                    className="flex-1 h-9 pl-3.5 pr-2 bg-transparent text-xs text-white placeholder:text-white/45 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="w-9 h-9 rounded-full bg-gradient-to-b from-[#B81D2B] to-[#6B0F17] hover:brightness-110 border border-amber-300/50 text-white flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(184,29,43,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)] cursor-pointer active:scale-95 transition-all"
                  >
                    <Send className="w-3.5 h-3.5 -translate-x-[0.5px]" />
                  </button>
                </form>

                <div className="flex items-center justify-between gap-2">
                  <a
                    href={telHref}
                    className="flex-1 flex items-center justify-center gap-1.5 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.15] border border-white/15 text-[11px] font-medium text-white/85 backdrop-blur-md transition-all"
                  >
                    <PhoneCall className="w-3 h-3 text-amber-300" />
                    <span>Call Us</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => openWhatsAppWithText(lastUserText)}
                    className="flex-1 flex items-center justify-center gap-1.5 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.15] border border-white/15 text-[11px] font-medium text-white/85 backdrop-blur-md transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    <span>WhatsApp</span>
                  </button>
                  <Link
                    href="/contact"
                    onClick={() => setIsOpen(false)}
                    className="flex-1 flex items-center justify-center gap-1.5 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.15] border border-white/15 text-[11px] font-medium text-white/85 backdrop-blur-md transition-all"
                  >
                    <ExternalLink className="w-3 h-3 text-amber-300" />
                    <span>Help</span>
                  </Link>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
