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
      className="fixed bottom-3 left-3 right-3 z-40 lg:hidden"
    >
      <div
        className={cn(
          "flex items-center justify-around h-16 px-1.5 rounded-2xl border backdrop-blur-xl transition-all",
          isLight
            ? "bg-white/95 border-slate-200 shadow-[0_10px_30px_rgba(15,23,42,0.12)]"
            : "bg-[#120404]/95 border-white/15 shadow-[0_12px_35px_rgba(0,0,0,0.7)]"
        )}
      >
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
                "relative flex flex-col items-center justify-center gap-1 flex-1 h-12 rounded-xl transition-all duration-200",
                active
                  ? "bg-gradient-to-b from-[#7A1111] to-[#550000] text-white shadow-[0_4px_15px_rgba(122,17,17,0.45)]"
                  : isLight
                  ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  : "text-white/60 hover:text-white hover:bg-white/5"
              )}
            >
              <div className="relative">
                <Icon className={cn("w-4 h-4", active && "text-amber-300")} />
                {item.badge && (
                  <span className="absolute -top-2 -right-2.5 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-[#C52A35] text-[9px] font-bold text-white shadow-[0_0_8px_rgba(197,42,53,0.7)] border border-[#120404]">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-semibold tracking-tight leading-none">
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
            "flex flex-col items-center justify-center gap-1 flex-1 h-12 rounded-xl transition-all duration-200 cursor-pointer",
            isLight
              ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              : "text-white/60 hover:text-white hover:bg-white/5"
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
