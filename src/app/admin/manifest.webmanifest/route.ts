import { NextResponse } from "next/server";

export async function GET() {
  const adminManifest = {
    name: "Rimal Admin",
    short_name: "Rimal Admin",
    description:
      "Rimal Lifestyle Admin Dashboard — Manage orders, products, inventory, and store analytics.",
    start_url: "/admin",
    id: "/admin",
    scope: "/admin",
    display: "standalone",
    orientation: "portrait",
    background_color: "#550000",
    theme_color: "#550000",
    icons: [
      {
        src: "/icon-48x48.png",
        sizes: "48x48",
        type: "image/png",
      },
      {
        src: "/icon-96x96.png",
        sizes: "96x96",
        type: "image/png",
      },
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/maskable-icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };

  return NextResponse.json(adminManifest, {
    headers: {
      "Content-Type": "application/manifest+json",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
