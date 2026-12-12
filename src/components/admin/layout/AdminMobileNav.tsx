"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  Store,
  Menu,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAdminTheme } from "@/context/AdminThemeContext"
import { motion } from "framer-motion"

interface AdminMobileNavProps {
  onMenuClick: () => void
  onSwitchStorefront?: () => void
}

export function AdminMobileNav({
  onMenuClick,
  onSwitchStorefront,
}: AdminMobileNavProps) {
  const pathname = usePathname()
  const { isLight } = useAdminTheme()
  const [unseenCount, setUnseenCount] = useState<number>(0)

  useEffect(() => {
    const fetchUnseenCount = async () => {
      try {
        const res = await fetch("/api/admin/orders/unseen-count", {
          cache: "no-store",
        })
        if (res.ok) {
          const data = await res.json()
          setUnseenCount(data.count || 0)
        }
      } catch {}
    }

    fetchUnseenCount()
    const interval = setInterval(fetchUnseenCount, 15000)
    return () => clearInterval(interval)
  }, [])

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin"
    return pathname === href || pathname?.startsWith(href + "/")
  }

  const navItems = [
    {
      label: "Home",
      href: "/admin",
      icon: LayoutDashboard,
    },
    {
      label: "Orders",
      href: "/admin/orders",
      icon: ShoppingCart,
      badge: unseenCount > 0 ? (unseenCount > 99 ? "99+" : unseenCount.toString()) : undefined,
    },
    {
      label: "Products",
      href: "/admin/products",
      icon: Package,
    },
    {
      label: "Users",
      href: "/admin/users",
      icon: Users,
    },
    {
      label: "Store",
      href: "/admin/storefront",
      icon: Store,
      onClick: onSwitchStorefront,
    },
  ]

  return (
    <nav
      aria-label="Admin Mobile Navigation"
      className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-40 lg:hidden transform-gpu"
    >
      <div
        className={cn(
          "relative overflow-hidden flex items-center justify-around h-16 px-1.5 rounded-full backdrop-blur-2xl backdrop-saturate-[180%] border transition-all",
          isLight
            ? "bg-white/65 border-white/80 shadow-[0_14px_36px_rgba(15,23,42,0.16),inset_0_1px_1px_rgba(255,255,255,0.9),inset_0_-1px_4px_rgba(15,23,42,0.06)]"
            : "bg-[#160404]/50 border-white/20 shadow-[0_16px_40px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.32),inset_0_-2px_6px_rgba(0,0,0,0.35)]"
        )}
      >
        <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent" />
        <div
          className={cn(
            "pointer-events-none absolute inset-0 rounded-full",
            isLight
              ? "bg-gradient-to-b from-white/50 via-white/10 to-slate-200/20"
              : "bg-gradient-to-b from-white/[0.15] via-white/[0.03] to-black/25"
          )}
        />

        {navItems.map((item) => {
          const active = isActive(item.href)
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => {
                if (item.onClick && !pathname?.startsWith("/admin/storefront")) {
                  e.preventDefault()
                  item.onClick()
                }
              }}
              className={cn(
                "relative z-10 flex flex-col items-center justify-center gap-1 flex-1 h-12 rounded-full transition-all duration-200 active:scale-95",
                active
                  ? "text-white"
                  : isLight
                  ? "text-slate-600 hover:text-slate-900"
                  : "text-white/70 hover:text-white"
              )}
            >
              {active && (
                <motion.span
                  layoutId="adminMobileNavLiquidPill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-gradient-to-b from-[#991b1b]/95 via-[#7A1111]/90 to-[#550000]/95 backdrop-blur-md border border-white/25 shadow-[0_6px_18px_rgba(122,17,17,0.5),inset_0_1px_1px_rgba(255,255,255,0.45)]"
                />
              )}
              <div className="relative z-10">
                <Icon className={cn("w-4 h-4", active && "text-amber-300")} />
                {item.badge && (
                  <span className="absolute -top-2 -right-2.5 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-[#C52A35] text-[9px] font-bold text-white shadow-[0_0_8px_rgba(197,42,53,0.7)] border border-[#120404]">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="relative z-10 text-[10px] font-semibold tracking-tight leading-none">
                {item.label}
              </span>
            </Link>
          )
        })}

        {/* Open Full Sidebar Menu Button */}
        <button
          type="button"
          onClick={onMenuClick}
          className={cn(
            "relative z-10 flex flex-col items-center justify-center gap-1 flex-1 h-12 rounded-full transition-all duration-200 cursor-pointer active:scale-95",
            isLight
              ? "text-slate-600 hover:text-slate-900"
              : "text-white/70 hover:text-white"
          )}
        >
          <Menu className="w-4 h-4" />
          <span className="text-[10px] font-semibold tracking-tight leading-none">
            Menu
          </span>
        </button>
      </div>
    </nav>
  )
}
