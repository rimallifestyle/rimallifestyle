"use client"

import React, { useState, useEffect } from "react";
import { Save, Loader2, Image as ImageIcon, RotateCcw, Eye, Type } from "lucide-react";
import { toast } from "sonner";
import banner3 from "@/assets/banner-3.jpg";

const API = "/api/storefront/settings?key=shop_banner_settings";
const CACHE_KEY = "rimal_shop_banner_cache";
const DEFAULT_BANNER_SRC = (banner3 as any).src || (banner3 as unknown as string);

const DEFAULT_SETTINGS = {
  bannerUrl: "",
  title: "Shop Collection",
  subtitle:
    "Explore our complete collection of premium clothing, meticulously crafted for modern comfort and timeless style.",
  overlayOpacity: 60,
  showText: true,
};

export default function ShopBannerSettings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetch(API)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data === "object") {
          setSettings({
            bannerUrl: data.bannerUrl || "",
            title: data.title !== undefined ? data.title : DEFAULT_SETTINGS.title,
            subtitle: data.subtitle !== undefined ? data.subtitle : DEFAULT_SETTINGS.subtitle,
            overlayOpacity:
              typeof data.overlayOpacity === "number"
                ? data.overlayOpacity
                : DEFAULT_SETTINGS.overlayOpacity,
            showText: data.showText !== false,
          });
        }
      })
      .catch(() => toast.error("Failed to load shop banner settings"))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(API, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error();
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(settings));
      } catch {}
      toast.success("Shop page banner saved!");
    } catch {
      toast.error("Failed to save shop banner");
    } finally {
      setSaving(false);
    }
  };

  const uploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append("image", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (res.ok && data.url) {
        setSettings((prev) => ({ ...prev, bannerUrl: data.url }));
        toast.success("Banner image uploaded!");
      } else {
        throw new Error(data.error || "Upload failed");
      }
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-[#C52A35] animate-spin" />
      </div>
    );
  }

  const previewBg = settings.bannerUrl?.trim() ? settings.bannerUrl.trim() : DEFAULT_BANNER_SRC;
  const overlayAlpha = Math.max(0, Math.min(90, settings.overlayOpacity)) / 100;

  return (
    <div className="w-full h-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Shop Page Banner</h1>
          <p className="text-white/50 text-sm mt-1">
            Customize the background banner image, heading, and description shown on the /shop page.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSettings(DEFAULT_SETTINGS)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium border border-white/10 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#7A1111] to-[#550000] text-white font-semibold text-sm hover:shadow-[0_0_20px_rgba(197,42,53,0.4)] transition-all disabled:opacity-50 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-white/60 flex items-center gap-2">
            <Eye className="w-4 h-4 text-gold" /> Live /shop Banner Preview
          </span>
          <span className="text-[11px] text-white/40">Recommended size: 1600×500px</span>
        </div>

        <div className="relative w-full h-[220px] md:h-[280px] rounded-2xl overflow-hidden flex items-center justify-center border border-white/10 shadow-xl">
          <img
            src={previewBg}
            alt="Shop Banner Preview"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 transition-opacity"
            style={{ backgroundColor: `rgba(0, 0, 0, ${overlayAlpha})` }}
          />
          {settings.showText && (
            <div className="relative z-10 text-center px-6 max-w-2xl mx-auto">
              <h2 className="font-display text-3xl md:text-5xl text-gold mb-3 tracking-tight drop-shadow-lg">
                {settings.title || "Shop Collection"}
              </h2>
              {settings.subtitle && (
                <p className="text-cream/90 text-xs md:text-base leading-relaxed drop-shadow-md font-medium">
                  {settings.subtitle}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="glass-card rounded-2xl p-6 space-y-5">
        <div className="space-y-3">
          <label className="text-white/70 text-xs uppercase tracking-widest font-semibold block">
            Background Banner Image
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <label className="flex items-center justify-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer shrink-0">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4 text-gold" />}
              {uploading ? "Uploading..." : "Upload Banner Image"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={uploadBanner}
                disabled={uploading}
              />
            </label>
            <input
              type="url"
              value={settings.bannerUrl}
              onChange={(e) => setSettings((prev) => ({ ...prev, bannerUrl: e.target.value }))}
              placeholder="Or paste custom banner image URL (https://...)"
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs font-mono focus:outline-none focus:border-gold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-white/10">
          <div>
            <label className="text-white/70 text-xs uppercase tracking-widest font-semibold block mb-1.5 flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-gold" /> Banner Heading
            </label>
            <input
              type="text"
              value={settings.title}
              onChange={(e) => setSettings((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g. Shop Collection"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
            />
          </div>

          <div>
            <label className="text-white/70 text-xs uppercase tracking-widest font-semibold block mb-1.5">
              Dark Overlay Darkness ({settings.overlayOpacity}%)
            </label>
            <input
              type="range"
              min={0}
              max={90}
              step={5}
              value={settings.overlayOpacity}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, overlayOpacity: Number(e.target.value) }))
              }
              className="w-full accent-[#C52A35] cursor-pointer mt-2"
            />
          </div>
        </div>

        <div>
          <label className="text-white/70 text-xs uppercase tracking-widest font-semibold block mb-1.5">
            Banner Subtitle / Description
          </label>
          <textarea
            rows={2}
            value={settings.subtitle}
            onChange={(e) => setSettings((prev) => ({ ...prev, subtitle: e.target.value }))}
            placeholder="Describe your collection..."
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-gold resize-none"
          />
        </div>

        <label className="flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/10 cursor-pointer w-fit">
          <input
            type="checkbox"
            checked={settings.showText}
            onChange={(e) => setSettings((prev) => ({ ...prev, showText: e.target.checked }))}
            className="w-4 h-4 rounded accent-emerald-500 cursor-pointer"
          />
          <div>
            <span className="text-xs font-semibold text-white block">Show Heading &amp; Subtitle on Banner</span>
            <span className="text-[11px] text-white/40 block">
              Turn off if your uploaded banner image already contains custom text/graphics.
            </span>
          </div>
        </label>
      </div>
    </div>
  );
}
