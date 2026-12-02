"use client"

import { DashboardLayout } from "@/components/admin/layout/DashboardLayout"
import { AdminThemeProvider } from "@/context/AdminThemeContext"

export function AdminClientShell({ children }: { children: React.ReactNode }) {
  return (
    <AdminThemeProvider>
      <DashboardLayout>
        {children}
      </DashboardLayout>
    </AdminThemeProvider>
  )
}
