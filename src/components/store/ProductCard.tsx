import { useState } from "react";
import { Heart, Plus, ShoppingCart, Eye, Star, Loader2, ShoppingBag, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { productImage, type Product } from "./products";
import { useUserSync } from "@/context/UserSync";

const formatCategoryBadge = (product: Product) => {
  const parent = product.parentCategory && product.parentCategory.length !== 24 ? product.parentCategory : null;
  const sub = product.subCategory && product.subCategory.length !== 24 ? product.subCategory : (
    product.category && product.category.length !== 24 && product.category !== parent ? product.category : null
  );

  if (parent && sub && parent.toLowerCase() !== sub.toLowerCase()) {
    return (
      <span className="inline-flex items-center gap-1">
        <span>{parent}</span>
        <span className="opacity-40 text-[9px]">›</span>
        <span className="text-gold font-medium">{sub}</span>
      </span>
    );
  }
  return <span>{sub || parent || (product.category && product.category.length !== 24 ? product.category : "Category")}</span>;
};

function ProductImage({ product, className = "" }: { product: Product; className?: string }) {
  const isCustomImage = Boolean(product.image && product.image !== productImage);
  return (
    <div
      className={`transition-transform duration-[700ms] ease-out bg-center transform-gpu will-change-transform ${className}`}
      style={{
        backgroundImage: `url(${product.image ?? productImage})`,
        backgroundSize: product.bgSize ?? (isCustomImage ? "cover" : "300% 200%"),
        backgroundPosition: product.bgPos || "center",
        backgroundRepeat: "no-repeat",
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
      }}
      aria-label={product.name}
    />
  );
}

function getColorHex(name: string): string {
  const n = name.toLowerCase().trim();
  if (n.includes('black')) return '#111111';
  if (n.includes('white')) return '#f8f8f8';
  if (n.includes('red') || n.includes('maroon') || n.includes('burgundy')) return '#7A1111';
  if (n.includes('blue') || n.includes('navy')) return '#1B2A4A';
  if (n.includes('green') || n.includes('olive')) return '#2D4A3E';
  if (n.includes('gold') || n.includes('yellow')) return '#D4AF37';
  if (n.includes('grey') || n.includes('gray')) return '#777777';
  if (n.includes('brown') || n.includes('tan') || n.includes('beige')) return '#A08060';
  if (n.includes('cream') || n.includes('off white')) return '#FFFDD0';
  return '#444444';
}

/* ─────────────────────────────────────────────────────────────
   Variant 1 — Bordered card (default)
   Framed, structured, e-commerce classic with a modern edge.
   ───────────────────────────────────────────────────────────── */
export function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const { addToCart, setIsCartOpen, wishlist, toggleWishlist } = useUserSync();
  const [isAdding, setIsAdding] = useState(false);
  const isWished = wishlist.includes(Number(product.id));

  const stockQty = typeof product.stockQuantity === 'number'
    ? product.stockQuantity
    : (product.stockStatus === 'outofstock' ? 0 : 20);
  const isOutOfStock = product.stockStatus === 'outofstock' || stockQty <= 0;
  const isLowStock = !isOutOfStock && stockQty <= 5;

  // Check if product actually has colors
  const colorAttr = product.attributes?.find(
    (a) =>
      a.name.toLowerCase() === 'color' ||
      a.name.toLowerCase() === 'colour' ||
      a.slug?.toLowerCase().includes('color')
  );
  const colorOptions = colorAttr?.options || [];
  const hasColor = colorOptions.length > 0 || (typeof product.colors === 'number' && product.colors > 0);
  const colorCount = colorOptions.length > 0 ? colorOptions.length : product.colors;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    setIsAdding(true);
    addToCart(product, "M", 1, { animateBag: true, openCartAfter: true });
    setTimeout(() => {
      setIsAdding(false);
    }, 350);
  };

  const navigateToProduct = () => {
    router.push(`/product/${product.slug || product.id}`);
  };

  return (
    <article
      onClick={navigateToProduct}
      data-product-card="true"
      className="product-card transform-gpu group relative flex h-full flex-col rounded-xl border border-border/60 bg-card/40 p-3 transition-all duration-300 hover:border-gold/60 hover:bg-card/70 hover:shadow-luxe cursor-pointer"
    >
      <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-secondary to-maroon-deep/60">
        <Link href={`/product/${product.slug || product.id}`} className="block">
          <ProductImage
            product={product}
            className="aspect-[4/5] w-full group-hover:scale-[1.06]"
          />
        </Link>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-maroon-deep/40 via-transparent to-transparent" />

        {product.tag ? (
          <span className="absolute left-3 top-3 rounded-full bg-cream/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-maroon-deep shadow-sm z-10">
            {product.tag}
          </span>
        ) : (product.compareAt && product.compareAt > product.price) ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#C52A35] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm z-10">
            -{Math.round(((product.compareAt - product.price) / product.compareAt) * 100)}%
          </span>
        ) : null}
        <button
          onClick={(e) => { e.preventDefault(); toggleWishlist(Number(product.id)); }}
          aria-label="Add to wishlist"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-cream/90 shadow-sm transition hover:scale-110"
        >
          <Heart className={`h-4 w-4 transition-colors ${isWished ? 'fill-maroon-deep text-maroon-deep' : 'text-maroon-deep hover:fill-maroon-deep/30'}`} />
        </button>
        <button
          onClick={handleAddToCart}
          disabled={isAdding || isOutOfStock}
          aria-label="Quick add"
          className="absolute bottom-3 right-3 flex h-11 w-11 translate-y-2 items-center justify-center rounded-full bg-gold text-accent-foreground opacity-0 shadow-luxe transition-all duration-300 hover:bg-cream group-hover:translate-y-0 group-hover:opacity-100 disabled:opacity-50"
        >
          {isAdding ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
        </button>
      </div>

      <div className="flex flex-1 items-start justify-between gap-3 pt-4">
        <div className="min-w-0">
          <Link href={`/product/${product.slug || product.id}`}>
            <h3 className="font-display text-base sm:text-lg leading-snug line-clamp-2 transition group-hover:text-gold">
              {product.name}
            </h3>
          </Link>
          <p className="mt-1 text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-muted-foreground truncate">
            {formatCategoryBadge(product)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="font-sans font-semibold text-base sm:text-lg text-gold">৳{product.price.toLocaleString()}</div>
          {product.compareAt && product.compareAt > product.price && (
            <div className="font-sans text-[11px] text-muted-foreground line-through">
              ৳{product.compareAt.toLocaleString()}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-1.5 pt-2.5 border-t border-border/40">
        {hasColor ? (
          <div className="flex items-center gap-1.5">
            {colorOptions.length > 0 ? (
              colorOptions.slice(0, 4).map((c, i) => (
                <span
                  key={i}
                  title={c}
                  style={{ backgroundColor: getColorHex(c) }}
                  className="h-3 w-3 rounded-full border border-border/60 shadow-xs"
                />
              ))
            ) : (
              <>
                <span className="h-3 w-3 rounded-full border border-border/60 bg-[oklch(0.32_0.11_18)]" />
                <span className="h-3 w-3 rounded-full border border-border/60 bg-[oklch(0.96_0.02_80)]" />
                <span className="h-3 w-3 rounded-full border border-border/60 bg-[oklch(0.18_0.02_240)]" />
              </>
            )}
            <span className="ml-1 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
              {colorCount} {colorCount === 1 ? 'color' : 'colors'}
            </span>
          </div>
        ) : (
          <span className={`text-[10px] uppercase tracking-[0.15em] ${isOutOfStock ? "text-red-400/80" : "text-muted-foreground/60"}`}>
            {isOutOfStock ? "Out of Stock" : "View Details →"}
          </span>
        )}
      </div>
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────
   Variant 2 — Overlay card
   Editorial, image-first. Info sits on the image with gradient.
   ───────────────────────────────────────────────────────────── */
export function ProductCardOverlay({ product }: { product: Product }) {
  const router = useRouter();
  const { addToCart, setIsCartOpen, wishlist, toggleWishlist } = useUserSync();
  const [isAdding, setIsAdding] = useState(false);
  const isWished = wishlist.includes(Number(product.id));

  const stockQty = typeof product.stockQuantity === 'number'
    ? product.stockQuantity
    : (product.stockStatus === 'outofstock' ? 0 : 20);
  const isOutOfStock = product.stockStatus === 'outofstock' || stockQty <= 0;
  const isLowStock = !isOutOfStock && stockQty <= 5;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    setIsAdding(true);
    addToCart(product, "M", 1, { animateBag: true, openCartAfter: true });
    setTimeout(() => {
      setIsAdding(false);
    }, 350);
  };

  const navigateToProduct = () => {
    router.push(`/product/${product.slug || product.id}`);
  };

  return (
    <article
      onClick={navigateToProduct}
      data-product-card="true"
      className="product-card transform-gpu group relative overflow-hidden rounded-xl border border-border/60 shadow-luxe cursor-pointer"
    >
      <div className="relative">
        <Link href={`/product/${product.slug || product.id}`} className="block">
          <ProductImage
            product={product}
            className="aspect-[3/4] w-full group-hover:scale-[1.08]"
          />
        </Link>
        <div className="absolute inset-0 bg-gradient-to-t from-maroon-deep via-maroon-deep/40 to-transparent opacity-95" />
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-maroon-deep/40" />

        {product.tag && (
          <span className="absolute left-4 top-4 rounded-full bg-gold px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-accent-foreground shadow-sm z-10">
            {product.tag}
          </span>
        )}

        <div className="absolute right-4 top-4 flex flex-col gap-2 opacity-0 transition group-hover:opacity-100">
          <button
            onClick={(e) => { e.preventDefault(); toggleWishlist(Number(product.id)); }}
            aria-label="Wishlist"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-cream/95 shadow-sm hover:scale-110 transition-transform"
          >
            <Heart className={`h-4 w-4 transition-colors ${isWished ? 'fill-maroon-deep text-maroon-deep' : 'text-maroon-deep hover:fill-maroon-deep/30'}`} />
          </button>
          <button
            aria-label="Quick view"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-cream/95 text-maroon-deep shadow-sm hover:bg-gold hover:text-accent-foreground"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
          <div className="flex items-center justify-between gap-2 mb-1">
            <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-gold">
              {formatCategoryBadge(product)}
            </p>
            {isOutOfStock && (
              <span className="text-[10px] uppercase tracking-wider font-semibold text-red-400 bg-black/40 px-2.5 py-0.5 rounded-full border border-red-400/20 backdrop-blur-sm">
                Out of Stock
              </span>
            )}
          </div>
          <Link href={`/product/${product.slug || product.id}`}>
            <h3 className="mt-1 font-display text-xl leading-tight text-cream md:text-2xl hover:text-gold transition">
              {product.name}
            </h3>
          </Link>
          <div className="mt-3 flex items-end justify-between gap-3">
            <div className="flex items-end gap-2">
              <span className="font-sans font-bold text-xl sm:text-2xl text-gold">
                ৳{product.price.toLocaleString()}
              </span>
              {product.compareAt && product.compareAt > product.price && (
                <span className="font-sans text-xs text-cream/60 line-through">
                  ৳{product.compareAt.toLocaleString()}
                </span>
              )}
            </div>
            <button
              onClick={handleAddToCart}
              disabled={isAdding || isOutOfStock}
              className="inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-maroon-deep transition hover:bg-gold disabled:opacity-50"
            >
              {isAdding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShoppingCart className="h-3.5 w-3.5" />
              )}{" "}
              {isOutOfStock ? 'Out of Stock' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────
   Variant 3 — Minimal card
   Boutique, quiet, image + tiny caption. No hover overlays.
   ───────────────────────────────────────────────────────────── */
export function ProductCardMinimal({ product }: { product: Product }) {
  const router = useRouter();
  const { wishlist, toggleWishlist } = useUserSync();
  const isWished = wishlist.includes(Number(product.id));

  const stockQty = typeof product.stockQuantity === 'number'
    ? product.stockQuantity
    : (product.stockStatus === 'outofstock' ? 0 : 20);
  const isOutOfStock = product.stockStatus === 'outofstock' || stockQty <= 0;
  const isLowStock = !isOutOfStock && stockQty <= 5;

  const navigateToProduct = () => {
    router.push(`/product/${product.slug || product.id}`);
  };

  return (
    <article onClick={navigateToProduct} data-product-card="true" className="product-card transform-gpu group cursor-pointer">
      <div className="relative overflow-hidden bg-secondary">
        <Link href={`/product/${product.slug || product.id}`} className="block">
          <ProductImage
            product={product}
            className="aspect-[3/4] w-full group-hover:scale-[1.04]"
          />
        </Link>
        {isOutOfStock && (
          <span className="absolute left-0 top-4 bg-red-500/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-white">
            Out of Stock
          </span>
        )}

        {product.tag && !isOutOfStock && (
          <span className="absolute left-0 top-4 bg-maroon-deep px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
            {product.tag}
          </span>
        )}
        <button
          onClick={(e) => { e.preventDefault(); toggleWishlist(Number(product.id)); }}
          aria-label="Wishlist"
          className="absolute right-3 top-3 opacity-0 transition group-hover:opacity-100 hover:scale-110"
        >
          <Heart className={`h-5 w-5 drop-shadow-lg transition-colors ${isWished ? 'fill-gold text-gold' : 'text-cream hover:fill-cream/30'}`} />
        </button>
      </div>
      <div className="pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-gold">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-3 w-3 fill-current" />
            ))}
            <span className="ml-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              (48)
            </span>
          </div>
        </div>
        <Link href={`/product/${product.slug || product.id}`}>
          <h3 className="mt-2 font-display text-base leading-snug transition group-hover:text-gold">
            {product.name}
          </h3>
        </Link>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="font-sans font-semibold text-sm sm:text-base text-gold">৳{product.price.toLocaleString()}</span>
          {product.compareAt && product.compareAt > product.price && (
            <span className="font-sans text-xs text-muted-foreground line-through">
              ৳{product.compareAt.toLocaleString()}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────
   Variant 4 — Detailed card
   Rich e-comm card with visible Buy Now + Add to Cart CTAs.
   ───────────────────────────────────────────────────────────── */
export function ProductCardDetailed({ product }: { product: Product }) {
  const router = useRouter();
  const { addToCart, setIsCartOpen, wishlist, toggleWishlist } = useUserSync();
  const [isAdding, setIsAdding] = useState(false);
  const isWished = wishlist.includes(Number(product.id));

  const stockQty = typeof product.stockQuantity === 'number'
    ? product.stockQuantity
    : (product.stockStatus === 'outofstock' ? 0 : 20);
  const isOutOfStock = product.stockStatus === 'outofstock' || stockQty <= 0;
  const isLowStock = !isOutOfStock && stockQty <= 5;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    setIsAdding(true);
    addToCart(product, "M", 1, { animateBag: true, openCartAfter: true });
    setTimeout(() => {
      setIsAdding(false);
    }, 350);
  };

  const navigateToProduct = () => {
    router.push(`/product/${product.slug || product.id}`);
  };

  return (
    <article
      onClick={navigateToProduct}
      data-product-card="true"
      className="product-card transform-gpu group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/50 transition-all duration-300 hover:border-gold/60 hover:shadow-luxe cursor-pointer"
    >
      <div className="relative overflow-hidden bg-gradient-to-br from-secondary to-maroon-deep/60">
        <Link href={`/product/${product.slug || product.id}`} className="block">
          <ProductImage
            product={product}
            className="aspect-[4/5] w-full group-hover:scale-[1.05]"
          />
        </Link>

        {product.tag ? (
          <span className="absolute left-3 top-3 rounded-full bg-cream/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-maroon-deep shadow-sm z-10">
            {product.tag}
          </span>
        ) : (product.compareAt && product.compareAt > product.price) ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#C52A35] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm z-10">
            -{Math.round(((product.compareAt - product.price) / product.compareAt) * 100)}%
          </span>
        ) : null}
        <button
          onClick={(e) => { e.preventDefault(); toggleWishlist(Number(product.id)); }}
          aria-label="Add to wishlist"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-cream/90 shadow-sm transition hover:scale-110"
        >
          <Heart className={`h-4 w-4 transition-colors ${isWished ? 'fill-maroon-deep text-maroon-deep' : 'text-maroon-deep hover:fill-maroon-deep/30'}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="mb-1 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              {formatCategoryBadge(product)}
            </p>
            <Link href={`/product/${product.slug || product.id}`}>
              <h3 className="font-display text-lg leading-snug transition group-hover:text-gold">
                {product.name}
              </h3>
            </Link>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <div className="font-sans font-semibold text-base sm:text-lg text-gold">৳{product.price.toLocaleString()}</div>
            {product.compareAt && product.compareAt > product.price && (
              <div className="font-sans text-xs text-cream/60 line-through">
                ৳{product.compareAt.toLocaleString()}
              </div>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-1 text-gold">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="h-3 w-3 fill-current" />
          ))}
          <span className="ml-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            ({product.reviews ?? 48})
          </span>
        </div>

        <div className="mt-auto flex flex-col lg:flex-row gap-2 pt-4">
          <button
            onClick={navigateToProduct}
            disabled={isOutOfStock}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gold px-4 lg:px-2.5 py-2.5 text-[11px] lg:text-[10px] font-semibold uppercase tracking-[0.2em] lg:tracking-[0.08em] whitespace-nowrap text-accent-foreground shadow-sm transition hover:bg-cream disabled:opacity-50 cursor-pointer"
          >
            Buy Now
          </button>
          <button
            onClick={handleAddToCart}
            disabled={isAdding || isOutOfStock}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-border/70 bg-transparent px-4 lg:px-2.5 py-2.5 text-[11px] lg:text-[10px] font-semibold uppercase tracking-[0.2em] lg:tracking-[0.08em] whitespace-nowrap text-foreground transition hover:border-gold hover:bg-card hover:text-gold disabled:opacity-50 cursor-pointer"
          >
            {isAdding ? (
              <Loader2 className="h-3.5 w-3.5 lg:h-3 lg:w-3 animate-spin shrink-0" />
            ) : (
              <ShoppingBag className="h-3.5 w-3.5 lg:h-3 lg:w-3 shrink-0" />
            )}
            <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────
   Variant 5 — Panjabi Featured Card (Notched price + curved strip + chips)
   ───────────────────────────────────────────────────────────── */
export function ProductCardPanjabi({ product }: { product: Product }) {
  const router = useRouter();
  const { wishlist, toggleWishlist } = useUserSync();
  const isWished = wishlist.includes(Number(product.id));

  const stockQty = typeof product.stockQuantity === 'number'
    ? product.stockQuantity
    : (product.stockStatus === 'outofstock' ? 0 : 20);
  const isOutOfStock = product.stockStatus === 'outofstock' || stockQty <= 0;

  const hasDiscount = Boolean(product.compareAt && product.compareAt > product.price);
  const discountPct = hasDiscount && product.compareAt
    ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
    : 0;

  const bannerText = isOutOfStock
    ? "Currently Out of Stock"
    : hasDiscount
    ? `Save ${discountPct}% • Festive Panjabi Offer`
    : product.tag
    ? `${product.tag} • Signature Panjabi`
    : "Handcrafted Panjabi • Rimal Atelier";

  // Build up to 4 attribute / feature chips from real product attributes or clean defaults
  const featureChips: string[] = (() => {
    const chips: string[] = [];
    if (Array.isArray(product.attributes)) {
      for (const attr of product.attributes) {
        if (Array.isArray(attr.options)) {
          for (const opt of attr.options) {
            const clean = String(opt || '').trim();
            if (clean && !chips.includes(clean)) {
              chips.push(clean);
            }
            if (chips.length >= 4) break;
          }
        }
        if (chips.length >= 4) break;
      }
    }
    const fallbacks = ["Panjabi", "Tailored", "Festive", "Rimal"];
    for (const fb of fallbacks) {
      if (chips.length >= 4) break;
      if (!chips.some((c) => c.toLowerCase() === fb.toLowerCase())) {
        chips.push(fb);
      }
    }
    return chips.slice(0, 4);
  })();

  const navigateToProduct = () => {
    router.push(`/product/${product.slug || product.id}`);
  };

  return (
    <article
      onClick={navigateToProduct}
      data-product-card="true"
      className="product-card transform-gpu group relative flex h-full flex-col rounded-[28px] border border-gold/25 bg-[#1D0607] p-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all duration-300 hover:border-gold/60 hover:shadow-luxe cursor-pointer"
    >
      {/* Image Container + Curved Bottom Strip + Carved Top-Right Price Notch */}
      <div className="relative rounded-[22px] overflow-hidden bg-gradient-to-r from-[#550000] via-[#7A1111] to-[#550000]">
        {/* Top-Right Price Notch (matches outer card #1D0607 with smooth concave corners) */}
        <div className="absolute top-0 right-0 z-20 rounded-bl-[20px] bg-[#1D0607] pl-3.5 pr-1.5 pt-0.5 pb-1.5 flex items-baseline gap-1.5">
          {/* Left concave curve */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 -left-3.5 w-3.5 h-3.5"
            style={{ background: "radial-gradient(circle at 0 100%, transparent 14px, #1D0607 14.5px)" }}
          />
          {/* Bottom concave curve */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-3.5 right-0 w-3.5 h-3.5"
            style={{ background: "radial-gradient(circle at 0 100%, transparent 14px, #1D0607 14.5px)" }}
          />
          <span className="font-sans text-base sm:text-lg font-bold tracking-tight text-gold">
            ৳{product.price.toLocaleString()}
          </span>
          {hasDiscount && (
            <span className="font-sans text-[10px] text-cream/55 line-through">
              ৳{product.compareAt?.toLocaleString()}
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(Number(product.id));
          }}
          aria-label="Add to wishlist"
          className="absolute left-2.5 top-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-cream/90 shadow-sm transition-transform hover:scale-110"
        >
          <Heart className={`h-3.5 w-3.5 transition-colors ${isWished ? 'fill-maroon-deep text-maroon-deep' : 'text-maroon-deep hover:fill-maroon-deep/30'}`} />
        </button>

        {/* Main Rounded Photo */}
        <div className="relative overflow-hidden rounded-b-[20px] bg-gradient-to-br from-secondary to-maroon-deep/60">
          <Link href={`/product/${product.slug || product.id}`} className="block">
            <ProductImage
              product={product}
              className="aspect-[4/4.3] w-full group-hover:scale-[1.06]"
            />
          </Link>
        </div>

        {/* Curved Bottom Banner Strip */}
        <div className="px-3 py-1.5 text-center">
          <p className="text-[10px] sm:text-[11px] font-medium tracking-wide text-amber-100/95 truncate">
            {bannerText}
          </p>
        </div>
      </div>

      {/* Title + Underlined Order Now Link */}
      <div className="flex items-center justify-between gap-2 px-1.5 pt-3.5 pb-2.5">
        <Link href={`/product/${product.slug || product.id}`} className="min-w-0 flex-1">
          <h3 className="font-display text-base sm:text-lg font-semibold leading-tight text-cream truncate transition-colors group-hover:text-gold">
            {product.name}
          </h3>
        </Link>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigateToProduct();
          }}
          className="shrink-0 inline-flex items-center gap-0.5 border-b border-gold/75 pb-0.5 text-[11px] sm:text-xs font-medium text-gold transition-colors hover:border-cream hover:text-cream whitespace-nowrap cursor-pointer"
        >
          <span>{isOutOfStock ? "View Item" : "Order Now"}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Attribute / Feature Pills Row */}
      <div className="mt-auto flex flex-wrap items-center gap-1.5 px-1.5 pb-1">
        {featureChips.map((chip) => (
          <span
            key={chip}
            className="rounded-lg border border-gold/20 bg-[#2D0A0C] px-2.5 py-1 text-[10px] font-medium tracking-wide text-cream/85 whitespace-nowrap"
          >
            {chip}
          </span>
        ))}
      </div>
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────
   Skeleton Loaders
   ───────────────────────────────────────────────────────────── */

export function ProductCardSkeleton({ variant = "default" }: { variant?: "default" | "overlay" | "minimal" | "detailed" | "panjabi" }) {
  if (variant === "panjabi") {
    return (
      <article className="flex h-full flex-col rounded-[28px] border border-white/10 bg-[#1D0607] p-2.5 animate-pulse">
        <div className="aspect-[4/4.3] w-full rounded-[22px] bg-white/10" />
        <div className="flex items-center justify-between gap-2 px-1.5 pt-3.5 pb-2.5">
          <div className="h-5 w-1/2 rounded bg-white/15" />
          <div className="h-4 w-1/4 rounded bg-white/10" />
        </div>
        <div className="flex gap-1.5 px-1.5 pb-1">
          <div className="h-6 w-14 rounded-lg bg-white/10" />
          <div className="h-6 w-14 rounded-lg bg-white/10" />
          <div className="h-6 w-14 rounded-lg bg-white/10" />
        </div>
      </article>
    );
  }
  if (variant === "overlay") {
    return (
      <article className="group relative overflow-hidden rounded-xl border border-white/10 shadow-luxe bg-card/60 animate-pulse">
        <div className="aspect-[3/4] w-full bg-white/10 rounded-lg" />
      </article>
    );
  }

  if (variant === "minimal") {
    return (
      <article className="group cursor-pointer animate-pulse">
        <div className="aspect-[3/4] w-full bg-white/10 rounded-lg mb-4" />
        <div className="h-3.5 w-1/3 bg-white/10 rounded mb-2" />
        <div className="h-5 w-3/4 bg-white/15 rounded mb-2" />
        <div className="h-4 w-1/3 bg-white/10 rounded" />
      </article>
    );
  }

  if (variant === "detailed") {
    return (
      <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-card/50 animate-pulse">
        <div className="aspect-[4/5] w-full bg-white/10" />
        <div className="p-4 flex flex-col flex-1">
          <div className="h-3 w-1/3 bg-white/10 rounded mb-2" />
          <div className="h-5 w-4/5 bg-white/15 rounded mb-3" />
          <div className="h-6 w-1/3 bg-white/10 rounded mb-4" />
          <div className="mt-auto flex flex-col lg:flex-row gap-2 pt-3">
            <div className="h-9 w-full bg-white/10 rounded-full" />
            <div className="h-9 w-full bg-white/10 rounded-full" />
          </div>
        </div>
      </article>
    );
  }

  // Default variant
  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-white/10 bg-card/50 p-3 animate-pulse">
      <div className="aspect-[4/5] w-full rounded-lg bg-white/10" />
      <div className="flex flex-1 items-start justify-between gap-3 pt-4">
        <div className="w-2/3">
          <div className="h-4 w-full bg-white/15 rounded mb-2" />
          <div className="h-3 w-1/2 bg-white/10 rounded" />
        </div>
        <div className="w-1/3 flex justify-end">
          <div className="h-4 w-3/4 bg-white/15 rounded" />
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <div className="h-3 w-16 bg-white/10 rounded" />
      </div>
    </article>
  );
}


