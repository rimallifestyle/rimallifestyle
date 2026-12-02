import type { Metadata } from "next";
import { AdminClientShell } from "@/components/admin/layout/AdminClientShell";

export const metadata: Metadata = {
  title: "Rimal Admin — Store Dashboard",
  description: "Rimal Lifestyle Admin Dashboard — Manage orders, products, categories, and store settings.",
  manifest: "/admin/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Rimal Admin",
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminClientShell>{children}</AdminClientShell>;
}
