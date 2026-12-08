"use client"

import React, { useState, useEffect } from 'react'
import { Package, Plus, Search, Filter, MoreHorizontal, Edit, Trash2, Eye } from 'lucide-react'
import { KpiCard } from '@/components/admin/dashboard/KpiCard'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { ScrollReveal } from '@/components/ui/ScrollReveal'
import { KpiSkeleton, TableSkeleton } from '@/components/ui/Skeleton'
import { toast } from 'sonner'
import { StoreWideSaleCard } from '@/components/admin/products/StoreWideSaleCard'

import { fetchWithAuth } from '@/lib/api'

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [productToDelete, setProductToDelete] = useState<any>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all')
  const [stockFilter, setStockFilter] = useState<'all' | 'instock' | 'outofstock'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [showFilters, setShowFilters] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  useEffect(() => {
    async function loadData() {
      try {
        const [prodRes, catRes] = await Promise.all([
          fetch('/api/admin/products'),
          fetch('/api/admin/categories')
        ])
        
        if (prodRes.ok) {
          const data = await prodRes.json()
          setProducts(data)
        }
        
        if (catRes.ok) {
          const catData = await catRes.json()
          setCategories(catData)
        }
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [])

  const handleDeleteConfirm = async () => {
    if (!productToDelete) return;
    
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/admin/products/${productToDelete._id || productToDelete.id}`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        setProducts(products.filter(p => (p._id || p.id) !== (productToDelete._id || productToDelete.id)));
        setProductToDelete(null);
        toast.success("Product deleted successfully");
      } else {
        toast.error("Failed to delete product");
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      toast.error("Error deleting product");
    } finally {
      setIsDeleting(false);
    }
  }

  const handleCopyLink = (product: any) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${origin}/product/${product.slug || product._id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(product._id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const handleToggleStatus = async (product: any) => {
    const newStatus = product.status === 'draft' ? 'published' : 'draft';
    try {
      const res = await fetch(`/api/admin/products/${product._id || product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setProducts(prev => prev.map(p => 
          (p._id === product._id || p.id === product.id) ? { ...p, status: newStatus } : p
        ));
        toast.success(`Product ${newStatus === 'published' ? 'published' : 'moved to draft'}!`);
      } else {
        const err = await res.json();
        toast.error(err.message || 'Failed to update status');
      }
    } catch {
      toast.error('Network error updating product status');
    }
  };

  if (isLoading) {
    const resolveCategoryName = (catVal: any) => {
    if (!catVal) return 'Uncategorized'
    return categories.find(c => c._id === catVal || c.id === catVal)?.name || catVal
  }

  const getSafeThumb = (url?: string) => {
    if (!url || typeof url !== 'string') return ''
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(url.trim())) return ''
    return url
  }

  const filteredProducts = products.filter((p) => {
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      const catName = String(resolveCategoryName(p.category)).toLowerCase()
      const matchesQuery =
        (p.name || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p._id || '').toLowerCase().includes(q) ||
        catName.includes(q)
      if (!matchesQuery) return false
    }

    const effectiveStatus = p.status === 'draft' ? 'draft' : 'published'
    if (statusFilter !== 'all' && effectiveStatus !== statusFilter) return false

    const qty = Number(p.stockQuantity ?? 0)
    if (stockFilter === 'instock' && qty <= 0) return false
    if (stockFilter === 'outofstock' && qty > 0) return false

    if (categoryFilter !== 'all') {
      const pCat = p.category || ''
      const pParent = p.parentCategory || ''
      const pSub = p.subCategory || ''
      if (pCat !== categoryFilter && pParent !== categoryFilter && pSub !== categoryFilter) {
        return false
      }
    }

    return true
  })

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage))
  const safePage = Math.min(currentPage, totalPages)
  const startIndex = filteredProducts.length === 0 ? 0 : (safePage - 1) * itemsPerPage
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + itemsPerPage)
  const endIndex = Math.min(startIndex + itemsPerPage, filteredProducts.length)

  const getPageNumbers = (): Array<number | '...'> => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }
    const pages: Array<number | '...'> = [1]
    if (safePage > 3) pages.push('...')
    const start = Math.max(2, safePage - 1)
    const end = Math.min(totalPages - 1, safePage + 1)
    for (let i = start; i <= end; i++) pages.push(i)
    if (safePage < totalPages - 2) pages.push('...')
    pages.push(totalPages)
    return pages
  }

  return (
      <div className="flex flex-col gap-6 pt-4 pb-6">
        <div className="mb-2 space-y-2">
          <div className="h-8 w-48 rounded-md bg-white/10 animate-pulse" />
          <div className="h-4 w-96 rounded-md bg-white/10 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiSkeleton />
          <KpiSkeleton />
          <KpiSkeleton />
          <KpiSkeleton />
        </div>
        <TableSkeleton />
      </div>
    )
  }

  const resolveCategoryName = (catVal: any) => {
    if (!catVal) return 'Uncategorized'
    return categories.find(c => c._id === catVal || c.id === catVal)?.name || catVal
  }

  const getSafeThumb = (url?: string) => {
    if (!url || typeof url !== 'string') return ''
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(url.trim())) return ''
    return url
  }

  const filteredProducts = products.filter((p) => {
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      const catName = String(resolveCategoryName(p.category)).toLowerCase()
      const matchesQuery =
        (p.name || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p._id || '').toLowerCase().includes(q) ||
        catName.includes(q)
      if (!matchesQuery) return false
    }

    const effectiveStatus = p.status === 'draft' ? 'draft' : 'published'
    if (statusFilter !== 'all' && effectiveStatus !== statusFilter) return false

    const qty = Number(p.stockQuantity ?? 0)
    if (stockFilter === 'instock' && qty <= 0) return false
    if (stockFilter === 'outofstock' && qty > 0) return false

    if (categoryFilter !== 'all') {
      const pCat = p.category || ''
      const pParent = p.parentCategory || ''
      const pSub = p.subCategory || ''
      if (pCat !== categoryFilter && pParent !== categoryFilter && pSub !== categoryFilter) {
        return false
      }
    }

    return true
  })

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage))
  const safePage = Math.min(currentPage, totalPages)
  const startIndex = filteredProducts.length === 0 ? 0 : (safePage - 1) * itemsPerPage
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + itemsPerPage)
  const endIndex = Math.min(startIndex + itemsPerPage, filteredProducts.length)

  const getPageNumbers = (): Array<number | '...'> => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }
    const pages: Array<number | '...'> = [1]
    if (safePage > 3) pages.push('...')
    const start = Math.max(2, safePage - 1)
    const end = Math.min(totalPages - 1, safePage + 1)
    for (let i = start; i <= end; i++) pages.push(i)
    if (safePage < totalPages - 2) pages.push('...')
    pages.push(totalPages)
    return pages
  }

  return (
    <div className="flex flex-col gap-6 pt-4 pb-6">
      {/* Page Header */}
      <ScrollReveal delay={0.1}>
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">Products</h1>
            <p className="text-white/60 text-sm">Manage your store products, pricing, and inventory.</p>
          </div>
          
          <Link href="/admin/products/add">
            <button className="flex items-center gap-2 h-10 px-6 rounded-full bg-[#550000] text-sm font-medium text-white hover:bg-[#7A1111] transition-all shadow-[0_0_15px_rgba(85,0,0,0.5)]">
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </Link>
        </div>
      </ScrollReveal>

      {/* Store-Wide Sale Discount Control */}
      <ScrollReveal delay={0.12}>
        <StoreWideSaleCard onSuccess={async () => {
          try {
            const res = await fetch('/api/admin/products');
            if (res.ok) {
              const data = await res.json();
              setProducts(data);
            }
          } catch (e) {
            console.error(e);
          }
        }} />
      </ScrollReveal>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <ScrollReveal delay={0.15}>
          <KpiCard
            title="Total Products"
            value={products.length.toString()}
            change="Total catalog"
            isPositive={true}
            comparison=""
            icon={<Package className="w-5 h-5" />}
          />
        </ScrollReveal>
        <ScrollReveal delay={0.25}>
          <KpiCard
            title="Active Products"
            value={products.filter(p => p.status === 'publish' || p.status === 'published').length.toString()}
            change={products.length > 0 ? Math.round((products.filter(p => p.status === 'publish' || p.status === 'published').length / products.length) * 100) + '%' : '0%'}
            isPositive={true}
            comparison="of total catalog"
            icon={<Package className="w-5 h-5" />}
          />
        </ScrollReveal>
        <ScrollReveal delay={0.35}>
          <KpiCard
            title="Low Stock items"
            value={products.filter(p => {
              const qty = p.stockQuantity !== undefined ? Number(p.stockQuantity) : Number(p.meta?._rimal_stock ?? 0);
              return qty > 0 && qty < 15;
            }).length.toString()}
            change="Requires action"
            isPositive={false}
            comparison="< 15 units left"
            icon={<Package className="w-5 h-5" />}
          />
        </ScrollReveal>
        <ScrollReveal delay={0.45}>
          <KpiCard
            title="Out of Stock"
            value={products.filter(p => {
              const qty = p.stockQuantity !== undefined ? Number(p.stockQuantity) : Number(p.meta?._rimal_stock ?? 0);
              return p.meta?._rimal_stock_status === 'outofstock' || qty === 0;
            }).length.toString()}
            change="Lost revenue"
            isPositive={false}
            comparison="Restock needed"
            icon={<Package className="w-5 h-5" />}
          />
        </ScrollReveal>
      </div>

      {/* Products Table */}
      <ScrollReveal delay={0.2}>
        <div className="glass-card rounded-3xl p-6 mt-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <h2 className="text-lg font-medium text-white/90">All Products</h2>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative group">
              <Search className="w-4 h-4 text-white/50 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-white transition-colors" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder="Search products..." 
                className="w-full sm:w-64 h-10 pl-10 pr-4 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-white/20 focus:bg-white/10 transition-all"
              />
            </div>
            <button 
              type="button"
              onClick={() => setShowFilters(prev => !prev)}
              className={cn(
                "flex items-center justify-center gap-2 h-10 px-4 rounded-xl border text-sm transition-colors cursor-pointer",
                showFilters || statusFilter !== 'all' || stockFilter !== 'all' || categoryFilter !== 'all'
                  ? "bg-[#550000] border-[#7A1111] text-white"
                  : "bg-white/5 border-white/10 text-white hover:bg-white/10"
              )}
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-3 mb-6 p-4 rounded-2xl bg-white/5 border border-white/10">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as any); setCurrentPage(1); }}
              className="h-9 px-3 rounded-xl bg-[#1a0505] border border-white/10 text-xs text-white focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>

            <select
              value={stockFilter}
              onChange={(e) => { setStockFilter(e.target.value as any); setCurrentPage(1); }}
              className="h-9 px-3 rounded-xl bg-[#1a0505] border border-white/10 text-xs text-white focus:outline-none"
            >
              <option value="all">All Stock</option>
              <option value="instock">In Stock</option>
              <option value="outofstock">Out of Stock</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
              className="h-9 px-3 rounded-xl bg-[#1a0505] border border-white/10 text-xs text-white focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id || cat.id} value={cat._id || cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            {(statusFilter !== 'all' || stockFilter !== 'all' || categoryFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setStockFilter('all');
                  setCategoryFilter('all');
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white/80 transition-colors cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        )}

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full text-left min-w-[900px] border-separate" style={{ borderSpacing: '0 4px' }}>
            <thead>
              <tr>
                <th className="pb-3 text-sm font-medium text-white/50 pl-4 border-b border-white/10">Product</th>
                <th className="pb-3 text-sm font-medium text-white/50 border-b border-white/10">SKU</th>
                <th className="pb-3 text-sm font-medium text-white/50 border-b border-white/10">Category</th>
                <th className="pb-3 text-sm font-medium text-white/50 border-b border-white/10">Price</th>
                <th className="pb-3 text-sm font-medium text-white/50 border-b border-white/10">Stock</th>
                <th className="pb-3 text-sm font-medium text-white/50 border-b border-white/10">Status</th>
                <th className="pb-3 text-sm font-medium text-white/50 text-right pr-4 border-b border-white/10">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-white/50">
                    No products match your search or filters.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((product) => {
                  const thumbUrl = getSafeThumb(product.thumbnail || product.image);
                  return (
                <tr key={product._id} className="group cursor-pointer">
                  <td className="py-3 pl-4 rounded-l-2xl bg-transparent group-hover:bg-white/5 transition-colors border-b border-white/5 group-hover:border-transparent">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-white/10 flex-shrink-0">
                        {thumbUrl ? (
                          <img src={thumbUrl} alt={product.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="w-6 h-6 text-white/30" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white group-hover:text-[#C52A35] transition-colors">{product.name}</p>
                        <p className="text-xs text-white/50">ID: RL-{product._id?.substring(0, 5).toUpperCase()}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-sm text-white/70 bg-transparent group-hover:bg-white/5 transition-colors border-b border-white/5 group-hover:border-transparent">
                    {product.sku || 'N/A'}
                  </td>
                  <td className="py-3 text-sm text-white/70 bg-transparent group-hover:bg-white/5 transition-colors border-b border-white/5 group-hover:border-transparent">
                    {product.category 
                      ? (categories.find(c => c._id === product.category || c.id === product.category)?.name || product.category) 
                      : 'Uncategorized'}
                  </td>
                  <td className="py-3 font-medium text-white bg-transparent group-hover:bg-white/5 transition-colors border-b border-white/5 group-hover:border-transparent">
                    {product.salePrice && Number(product.salePrice) > 0 && Number(product.salePrice) < Number(product.regularPrice) ? (
                      <div className="flex flex-col">
                        <span className="text-gold font-bold">৳{Number(product.salePrice).toLocaleString()}</span>
                        <span className="text-[11px] text-white/40 line-through">৳{Number(product.regularPrice || 0).toLocaleString()}</span>
                      </div>
                    ) : (
                      <span>৳{Number(product.regularPrice || 0).toLocaleString()}</span>
                    )}
                  </td>
                  <td className="py-3 text-sm text-white/70 bg-transparent group-hover:bg-white/5 transition-colors border-b border-white/5 group-hover:border-transparent">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-white">{product.stockQuantity ?? 0}</span>
                      <span className={cn(
                        "text-[10px] px-1.5 py-0.5 rounded font-medium",
                        Number(product.stockQuantity) > 0 ? "text-emerald-400 bg-emerald-400/10" : "text-red-400 bg-red-400/10"
                      )}>
                        {Number(product.stockQuantity) > 0 ? 'In Stock' : 'Out'}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 bg-transparent group-hover:bg-white/5 transition-colors border-b border-white/5 group-hover:border-transparent">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleStatus(product);
                      }}
                      title="Click to toggle status (Published / Draft)"
                      className={cn(
                        "px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 w-fit border cursor-pointer transition-all hover:scale-105 active:scale-95",
                        product.status === 'draft' 
                          ? "text-amber-400 bg-amber-400/10 border-amber-400/20 hover:bg-amber-400/20" 
                          : "text-emerald-400 bg-emerald-400/10 border-emerald-400/20 hover:bg-emerald-400/20"
                      )}
                    >
                      <span className={cn("w-1.5 h-1.5 rounded-full", 
                        product.status === 'draft' ? "bg-amber-400" : "bg-emerald-400"
                      )} />
                      {product.status === 'draft' ? 'Draft' : 'Published'}
                    </button>
                  </td>
                  <td className="py-3 pr-4 rounded-r-2xl bg-transparent group-hover:bg-white/5 transition-colors border-b border-white/5 group-hover:border-transparent">
                    <div className="flex items-center justify-end gap-2 relative">
                      <a 
                        href={`/product/${product.slug || product._id}`}
                        target="_blank" 
                        rel="noreferrer"
                        className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors" 
                        title="View Live Product"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Eye className="w-4 h-4" />
                      </a>
                      <Link href={`/admin/products/add?id=${product._id}`} onClick={(e) => e.stopPropagation()}>
                        <button className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-blue-400 transition-colors" title="Edit Product">
                          <Edit className="w-4 h-4" />
                        </button>
                      </Link>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setProductToDelete(product); }}
                        className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-red-400 transition-colors" 
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="relative group/more">
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleCopyLink(product); }}
                          className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                          title="Copy Link"
                        >
                          {copiedId === product._id ? <span className="text-[10px] absolute -top-4 right-0 text-emerald-400 font-bold bg-emerald-400/10 px-2 rounded">Copied!</span> : null}
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 pt-4 border-t border-white/10">
          <p className="text-xs text-white/50">
            Showing {filteredProducts.length === 0 ? 0 : startIndex + 1} to {endIndex} of {filteredProducts.length} products
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="px-3 py-1 rounded-md bg-white/5 text-white/70 hover:bg-white/10 text-sm disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              Prev
            </button>
            {getPageNumbers().map((pg, idx) =>
              pg === '...' ? (
                <span key={`dots-${idx}`} className="px-2 text-white/50">...</span>
              ) : (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setCurrentPage(pg)}
                  className={cn(
                    "px-3 py-1 rounded-md text-sm cursor-pointer transition-colors",
                    safePage === pg
                      ? "bg-[#550000] text-white font-medium"
                      : "bg-white/5 text-white/70 hover:bg-white/10"
                  )}
                >
                  {pg}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="px-3 py-1 rounded-md bg-white/5 text-white/70 hover:bg-white/10 text-sm disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              Next
            </button>
          </div>
        </div>
        </div>
      </ScrollReveal>

      {/* Delete Confirmation Modal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl shadow-black/50 animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-white mb-2">Delete Product</h3>
            <p className="text-white/70 mb-6">
              Are you sure you want to delete <span className="text-white font-semibold">{productToDelete.name || productToDelete.title?.rendered || 'this product'}</span>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-medium transition-colors disabled:opacity-50"
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-red-500/20 text-red-500 hover:bg-red-500/30 text-sm font-medium transition-colors border border-red-500/30 flex items-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                    Deleting...
                  </>
                ) : (
                  'Yes, Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
