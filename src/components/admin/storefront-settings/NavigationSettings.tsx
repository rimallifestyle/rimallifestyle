"use client"

import React, { useState, useEffect } from 'react'
import {
  Save, Loader2, Plus, Trash2, GripVertical, Link2,
  FileText, Tag, ArrowUp, ArrowDown, Eye, RefreshCw,
  Layout, ChevronRight, ChevronDown, X, CornerDownRight, CornerUpLeft, FolderTree
} from 'lucide-react'
import { toast } from 'sonner'

const API = '/api/storefront/settings?key=navigation_links'

export type LinkType = 'page' | 'category' | 'custom'

export interface NavLink {
  id: string
  label: string
  type: LinkType
  value: string
  badge?: string
  openNewTab?: boolean
  children?: NavLink[]
}

interface FlatCategoryOption {
  name: string
  slug: string
  isSub?: boolean
  parentName?: string
  fullValue?: string
}

const DEFAULT_LINKS: NavLink[] = [
  { id: '1', label: 'Shop All', type: 'page', value: '/shop' },
  { id: '2', label: 'New Arrivals', type: 'page', value: '/shop?category=new', badge: 'New' },
  { id: '3', label: 'Shirts', type: 'category', value: 'shirts' },
  { id: '4', label: 'T-Shirts', type: 'category', value: 't-shirts' },
  { id: '5', label: 'Polos', type: 'category', value: 'polos' },
  { id: '6', label: 'Hats', type: 'category', value: 'hats' },
  { id: '7', label: 'Jackets', type: 'category', value: 'jackets' },
  { id: '8', label: 'Trousers', type: 'category', value: 'trousers' },
  { id: '9', label: 'Panjabi', type: 'category', value: 'panjabi' },
  { id: '10', label: 'Sale & Offers', type: 'page', value: '/shop?sale=true', badge: 'Sale' },
]

const STORE_PAGES = [
  { label: 'Home Page', value: '/' },
  { label: 'Shop All Products', value: '/shop' },
  { label: 'New Arrivals', value: '/shop?category=new', badge: 'New' },
  { label: 'Offers / Sale', value: '/shop?sale=true', badge: 'Sale' },
  { label: 'Shopping Cart', value: '/cart' },
  { label: 'Checkout Page', value: '/checkout' },
  { label: 'Customer Account', value: '/account' },
  { label: 'Order History', value: '/account?tab=orders' },
  { label: 'Contact Us', value: '/#contact' },
  { label: 'Our Story (About)', value: '/#about' },
]

const FALLBACK_CATEGORIES: FlatCategoryOption[] = [
  { name: 'Shirts', slug: 'shirts' },
  { name: 'T-Shirts', slug: 't-shirts' },
  { name: 'Polos', slug: 'polos' },
  { name: 'Hats', slug: 'hats' },
  { name: 'Jackets', slug: 'jackets' },
  { name: 'Trousers', slug: 'trousers' },
  { name: 'Panjabi', slug: 'panjabi' },
]

const genId = () => Math.random().toString(36).substring(2, 11)

export default function NavigationSettings() {
  const [data, setData] = useState<{ links: NavLink[] } | null>(null)
  const [categories, setCategories] = useState<FlatCategoryOption[]>(FALLBACK_CATEGORIES)
  const [categoryTree, setCategoryTree] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [draggedItem, setDraggedItem] = useState<number | null>(null)

  // Quick Add Modals / Parent Targeting
  const [activeModal, setActiveModal] = useState<'category' | 'page' | 'custom' | null>(null)
  const [targetParentIdx, setTargetParentIdx] = useState<number | null>(null) // null = Main Menu (Top Level)
  const [includeSubcategoriesOnAdd, setIncludeSubcategoriesOnAdd] = useState(true)
  const [customForm, setCustomForm] = useState({ label: '', url: '', badge: '' })

  useEffect(() => {
    fetch(API)
      .then(res => res.json())
      .then(json => {
        if (json && Array.isArray(json.links) && json.links.length > 0) {
          setData(json)
        } else {
          setData({ links: DEFAULT_LINKS })
        }
      })
      .catch(() => setData({ links: DEFAULT_LINKS }))
      .finally(() => setLoading(false))

    fetch('/api/storefront/categories')
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (Array.isArray(json) && json.length > 0) {
          setCategoryTree(json)
          const flatList: FlatCategoryOption[] = []

          json.forEach((cat: any) => {
            const catSlug = cat.slug || cat.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')
            flatList.push({
              name: cat.name,
              slug: catSlug,
              fullValue: catSlug,
            })
            if (Array.isArray(cat.subcategories)) {
              cat.subcategories.forEach((sub: any) => {
                const subSlug = sub.slug || sub.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')
                flatList.push({
                  name: sub.name,
                  slug: subSlug,
                  isSub: true,
                  parentName: cat.name,
                  fullValue: subSlug,
                })
              })
            }
          })

          FALLBACK_CATEGORIES.forEach(fc => {
            if (!flatList.find(m => m.slug.toLowerCase() === fc.slug.toLowerCase())) {
              flatList.push(fc)
            }
          })
          setCategories(flatList)
        }
      })
      .catch(() => {})
  }, [])

  const openModalFor = (modal: 'category' | 'page' | 'custom', parentIdx: number | null = null) => {
    setTargetParentIdx(parentIdx)
    setActiveModal(modal)
  }

  const save = async () => {
    if (!data) return
    setSaving(true)
    try {
      const res = await fetch(API, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error()

      if (typeof window !== 'undefined') {
        localStorage.setItem('rimal_navigation_links', JSON.stringify(data))
        window.postMessage({ type: 'STOREFRONT_NAV_UPDATE', data }, '*')
      }

      toast.success('Sidebar navigation menu saved successfully!')
    } catch {
      toast.error('Failed to save navigation')
    } finally {
      setSaving(false)
    }
  }

  // Update top-level item
  const update = (i: number, field: keyof NavLink, val: any) => {
    if (!data) return
    const links = [...data.links]
    links[i] = { ...links[i], [field]: val }

    if (field === 'type') {
      if (val === 'page') links[i].value = STORE_PAGES[0].value
      if (val === 'category') links[i].value = categories[0]?.slug || 'shirts'
      if (val === 'custom') links[i].value = 'https://'
    }

    setData({ ...data, links })
  }

  // Update sub-item under parent `pIdx`
  const updateSub = (pIdx: number, sIdx: number, field: keyof NavLink, val: any) => {
    if (!data) return
    const links = [...data.links]
    const children = [...(links[pIdx].children || [])]
    children[sIdx] = { ...children[sIdx], [field]: val }

    if (field === 'type') {
      if (val === 'page') children[sIdx].value = STORE_PAGES[0].value
      if (val === 'category') children[sIdx].value = categories[0]?.slug || 'shirts'
      if (val === 'custom') children[sIdx].value = 'https://'
    }

    links[pIdx] = { ...links[pIdx], children }
    setData({ ...data, links })
  }

  const remove = (i: number) => {
    if (!data) return
    const links = [...data.links]
    links.splice(i, 1)
    setData({ ...data, links })
    toast.info('Item removed from menu')
  }

  const removeSub = (pIdx: number, sIdx: number) => {
    if (!data) return
    const links = [...data.links]
    const children = [...(links[pIdx].children || [])]
    children.splice(sIdx, 1)
    links[pIdx] = { ...links[pIdx], children }
    setData({ ...data, links })
    toast.info('Sub-item removed')
  }

  const move = (i: number, direction: 'up' | 'down') => {
    if (!data) return
    const newIndex = direction === 'up' ? i - 1 : i + 1
    if (newIndex < 0 || newIndex >= data.links.length) return
    const links = [...data.links]
    const item = links[i]
    links.splice(i, 1)
    links.splice(newIndex, 0, item)
    setData({ ...data, links })
  }

  const moveSub = (pIdx: number, sIdx: number, direction: 'up' | 'down') => {
    if (!data) return
    const links = [...data.links]
    const children = [...(links[pIdx].children || [])]
    const newIdx = direction === 'up' ? sIdx - 1 : sIdx + 1
    if (newIdx < 0 || newIdx >= children.length) return
    const item = children[sIdx]
    children.splice(sIdx, 1)
    children.splice(newIdx, 0, item)
    links[pIdx] = { ...links[pIdx], children }
    setData({ ...data, links })
  }

  // Nest top-level item under previous parent item
  const nestUnderAbove = (i: number) => {
    if (!data || i <= 0) return
    const links = [...data.links]
    const targetItem = links[i]
    if (targetItem.children && targetItem.children.length > 0) {
      toast.info('Remove or move sub-items first before nesting this item.')
      return
    }
    const parentItem = links[i - 1]
    const updatedParent: NavLink = {
      ...parentItem,
      children: [...(parentItem.children || []), targetItem],
    }
    links[i - 1] = updatedParent
    links.splice(i, 1)
    setData({ ...data, links })
    toast.success(`Moved "${targetItem.label}" under "${parentItem.label}"`)
  }

  // Promote sub-item back to top-level menu right after its parent
  const promoteSubToTop = (pIdx: number, sIdx: number) => {
    if (!data) return
    const links = [...data.links]
    const children = [...(links[pIdx].children || [])]
    const [subItem] = children.splice(sIdx, 1)
    links[pIdx] = { ...links[pIdx], children }
    links.splice(pIdx + 1, 0, subItem)
    setData({ ...data, links })
    toast.success(`Moved "${subItem.label}" to Main Menu`)
  }

  // Append a NavLink either at top-level or inside targetParentIdx
  const appendNavItem = (newItem: NavLink) => {
    if (!data) return
    if (targetParentIdx !== null && data.links[targetParentIdx]) {
      const links = [...data.links]
      const parent = links[targetParentIdx]
      links[targetParentIdx] = {
        ...parent,
        children: [...(parent.children || []), newItem],
      }
      setData({ ...data, links })
      toast.success(`Added "${newItem.label}" under "${parent.label}"`)
    } else {
      setData({ ...data, links: [...data.links, newItem] })
      toast.success(`Added "${newItem.label}" to Main Menu`)
    }
  }

  const addCategoryItem = (
    cat: { name: string; slug: string; fullValue?: string; subcategories?: any[] },
    withSubs = false
  ) => {
    if (!data) return
    const targetVal = cat.fullValue || cat.slug

    const newItem: NavLink = {
      id: genId(),
      label: cat.name,
      type: 'category',
      value: targetVal,
      ...(withSubs && Array.isArray(cat.subcategories) && cat.subcategories.length > 0 && targetParentIdx === null
        ? {
            children: cat.subcategories.map((sub: any) => ({
              id: genId(),
              label: sub.name,
              type: 'category' as LinkType,
              value: sub.slug || sub.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-'),
            })),
          }
        : {}),
    }

    appendNavItem(newItem)
    setActiveModal(null)
  }

  const addPageItem = (page: { label: string; value: string; badge?: string }) => {
    const newItem: NavLink = {
      id: genId(),
      label: page.label,
      type: 'page',
      value: page.value,
      badge: page.badge,
    }
    appendNavItem(newItem)
    setActiveModal(null)
  }

  const addCustomItem = (e: React.FormEvent) => {
    e.preventDefault()
    if (!data || !customForm.label || !customForm.url) {
      toast.error('Please enter both Title and URL')
      return
    }

    const newItem: NavLink = {
      id: genId(),
      label: customForm.label,
      type: 'custom',
      value: customForm.url,
      badge: customForm.badge || undefined,
    }
    appendNavItem(newItem)
    setCustomForm({ label: '', url: '', badge: '' })
    setActiveModal(null)
  }

  const resetToDefault = () => {
    if (confirm('Reset navigation menu to default store links?')) {
      setData({ links: DEFAULT_LINKS })
      toast.success('Reset to default menu items')
    }
  }

  // Drag and drop handlers for top-level reordering
  const onDragStart = (e: React.DragEvent, index: number) => {
    setDraggedItem(index)
    e.dataTransfer.effectAllowed = 'move'
    const el = e.target as HTMLElement
    el.style.opacity = '0.5'
  }

  const onDragEnd = (e: React.DragEvent) => {
    setDraggedItem(null)
    const el = e.target as HTMLElement
    el.style.opacity = '1'
  }

  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedItem === null || !data || draggedItem === index) return

    const newLinks = [...data.links]
    const item = newLinks[draggedItem]
    newLinks.splice(draggedItem, 1)
    newLinks.splice(index, 0, item)

    setData({ ...data, links: newLinks })
    setDraggedItem(index)
  }

  // Ensure a select option always exists for legacy saved values (e.g. "/shop?category=Men&subCategory=SHIRT")
  const getSelectCategories = (currentVal: string) => {
    if (!currentVal) return categories
    const exists = categories.some(c => (c.fullValue || c.slug) === currentVal)
    if (exists) return categories
    return [
      { name: `Current (${currentVal})`, slug: currentVal, fullValue: currentVal },
      ...categories,
    ]
  }

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-[#C52A35] animate-spin" />
        <p className="text-white/50 text-sm">Loading navigation settings...</p>
      </div>
    )
  }

  return (
    <div className="w-full h-full space-y-6 flex flex-col">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shrink-0">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white tracking-tight">Sidebar Menu Builder</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-gold/10 text-gold border border-gold/30">
              Live Drawer Menu
            </span>
          </div>
          <p className="text-white/50 text-sm mt-1">
            Add any parent category or subcategory to the main menu, or nest sub-items cleanly underneath any parent menu item.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={resetToDefault}
            title="Reset to default items"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium border border-white/10 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset
          </button>

          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#7A1111] to-[#550000] text-white font-semibold text-sm hover:shadow-[0_0_20px_rgba(197,42,53,0.4)] transition-all disabled:opacity-50 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Main Container: Editor + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-[550px]">

        {/* Left Side: Builder & Actions (8 cols on lg) */}
        <div className="lg:col-span-8 flex flex-col bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-6 overflow-hidden">

          {/* Quick Add Toolbar */}
          <div className="mb-6 pb-5 border-b border-white/10 shrink-0">
            <p className="text-white/60 text-xs uppercase tracking-wider font-semibold mb-3">
              Add Items to Menu
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => openModalFor('category', null)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 font-medium text-xs transition-all shadow-sm cursor-pointer"
              >
                <Tag className="w-4 h-4" />
                + Add Category / Subcategory
              </button>

              <button
                onClick={() => openModalFor('page', null)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 font-medium text-xs transition-all shadow-sm cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                + Add Website Page
              </button>

              <button
                onClick={() => openModalFor('custom', null)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/20 font-medium text-xs transition-all shadow-sm cursor-pointer"
              >
                <Link2 className="w-4 h-4" />
                + Custom URL Link
              </button>
            </div>
          </div>

          {/* Target Parent Selector Banner (shared by modals when open) */}
          {activeModal && (
            <div className="mb-4 p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-white/70">
                <FolderTree className="w-4 h-4 text-gold shrink-0" />
                <span className="font-semibold text-white">Add destination:</span>
                <select
                  value={targetParentIdx === null ? 'top' : String(targetParentIdx)}
                  onChange={e => setTargetParentIdx(e.target.value === 'top' ? null : Number(e.target.value))}
                  className="bg-[#140202] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-gold font-medium focus:outline-none focus:border-gold cursor-pointer"
                >
                  <option value="top">Main Menu (Top Level)</option>
                  {data.links.map((parentLink, idx) => (
                    <option key={parentLink.id} value={String(idx)}>
                      ↳ Under &ldquo;{parentLink.label || 'Untitled'}&rdquo; (Sub-item)
                    </option>
                  ))}
                </select>
              </div>

              {activeModal === 'category' && targetParentIdx === null && (
                <label className="flex items-center gap-2 text-xs text-white/70 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeSubcategoriesOnAdd}
                    onChange={e => setIncludeSubcategoriesOnAdd(e.target.checked)}
                    className="rounded accent-emerald-500 w-3.5 h-3.5 cursor-pointer"
                  />
                  <span>Auto-nest subcategories when adding a parent category</span>
                </label>
              )}
            </div>
          )}

          {/* Category Picker Modal */}
          {activeModal === 'category' && (
            <div className="mb-6 p-4 rounded-xl bg-[#0a0000] border border-emerald-500/30 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                  <Tag className="w-4 h-4" /> Select Any Category or Subcategory to Add
                </div>
                <button onClick={() => setActiveModal(null)} className="text-white/50 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-white/50 text-xs mb-3">
                Click any parent category or subcategory below. You can add it directly to the Main Menu or nest it under any parent item above.
              </p>

              <div className="flex flex-col gap-2.5 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                {categoryTree.length > 0 ? (
                  categoryTree.map((parentCat) => {
                    const hasSubs = parentCat.subcategories && parentCat.subcategories.length > 0

                    return (
                      <div key={parentCat.id} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
                        {/* Parent Category Button */}
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => addCategoryItem(
                              {
                                name: parentCat.name,
                                slug: parentCat.slug,
                                fullValue: parentCat.slug,
                                subcategories: parentCat.subcategories,
                              },
                              includeSubcategoriesOnAdd
                            )}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all bg-emerald-500/20 hover:bg-emerald-500 text-white border border-emerald-500/40 hover:scale-[1.02] cursor-pointer"
                          >
                            <span>📁 {parentCat.name}</span>
                            {hasSubs && includeSubcategoriesOnAdd && targetParentIdx === null && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/30 text-emerald-200">
                                +{parentCat.subcategories.length} subs
                              </span>
                            )}
                            <Plus className="w-3.5 h-3.5 opacity-80" />
                          </button>
                          <span className="text-[10px] text-white/40 uppercase tracking-wider font-semibold">
                            Parent Category
                          </span>
                        </div>

                        {/* Subcategories (Indented) */}
                        {hasSubs && (
                          <div className="pl-4 border-l-2 border-emerald-500/30 flex flex-wrap gap-2 pt-1">
                            {parentCat.subcategories.map((sub: any) => {
                              const subSlug = sub.slug || sub.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')

                              return (
                                <button
                                  key={sub.id}
                                  type="button"
                                  onClick={() => addCategoryItem({
                                    name: sub.name,
                                    slug: subSlug,
                                    fullValue: subSlug,
                                  })}
                                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all bg-gold/15 hover:bg-gold text-cream hover:text-black border border-gold/30 hover:scale-105 cursor-pointer"
                                >
                                  <span className="text-gold/70 text-[10px]">↳</span>
                                  <span>{sub.name}</span>
                                  <Plus className="w-3 h-3 opacity-70" />
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => addCategoryItem(cat)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all bg-emerald-500/20 hover:bg-emerald-500 text-white border border-emerald-500/40 hover:scale-105 cursor-pointer"
                      >
                        {cat.name}
                        <Plus className="w-3 h-3 opacity-70" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Page Picker Modal */}
          {activeModal === 'page' && (
            <div className="mb-6 p-4 rounded-xl bg-[#0a0000] border border-blue-500/30 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm">
                  <FileText className="w-4 h-4" /> Select Website Page to Add
                </div>
                <button onClick={() => setActiveModal(null)} className="text-white/50 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {STORE_PAGES.map((page) => (
                  <button
                    key={page.value}
                    type="button"
                    onClick={() => addPageItem(page)}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 hover:bg-blue-500/20 border border-white/5 hover:border-blue-500/40 text-left transition-all group cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white group-hover:text-blue-300">
                        {page.label}
                      </div>
                      <div className="text-[10px] text-white/40 font-mono">
                        {page.value}
                      </div>
                    </div>
                    {page.badge ? (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-gold/20 text-gold border border-gold/30">
                        {page.badge}
                      </span>
                    ) : (
                      <Plus className="w-4 h-4 text-white/30 group-hover:text-blue-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Custom URL Form Modal */}
          {activeModal === 'custom' && (
            <form onSubmit={addCustomItem} className="mb-6 p-4 rounded-xl bg-[#0a0000] border border-purple-500/30 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-purple-400 font-semibold text-sm">
                  <Link2 className="w-4 h-4" /> Add Custom Link
                </div>
                <button type="button" onClick={() => setActiveModal(null)} className="text-white/50 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-white/50 mb-1">Menu Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VIP Club or Instagram"
                    value={customForm.label}
                    onChange={e => setCustomForm({ ...customForm, label: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-white/50 mb-1">Target URL</label>
                  <input
                    type="text"
                    required
                    placeholder="https://... or /custom-url"
                    value={customForm.url}
                    onChange={e => setCustomForm({ ...customForm, url: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-white/50 mb-1">Badge (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. HOT, NEW"
                    value={customForm.badge}
                    onChange={e => setCustomForm({ ...customForm, badge: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-3 py-1.5 rounded-lg text-xs text-white/60 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs shadow-md transition-colors cursor-pointer"
                >
                  Add Custom Link
                </button>
              </div>
            </form>
          )}

          {/* Links List Header */}
          <div className="flex items-center justify-between mb-3 text-xs text-white/50 px-2 shrink-0">
            <span>Menu Items ({data.links.length}) - Drag to reorder, or nest sub-items under any parent</span>
            <span>Actions</span>
          </div>

          {/* Scrollable Links List */}
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-3 pb-10">
            {data.links.length === 0 ? (
              <div className="text-center py-16 text-white/30 border border-dashed border-white/10 rounded-2xl">
                <Layout className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">No menu items configured</p>
                <p className="text-xs text-white/40 mt-1">Use the buttons above to add categories or pages.</p>
              </div>
            ) : (
              data.links.map((link, i) => {
                const subItems = link.children || []

                return (
                  <div
                    key={link.id}
                    draggable
                    onDragStart={(e) => onDragStart(e, i)}
                    onDragEnd={onDragEnd}
                    onDragOver={(e) => onDragOver(e, i)}
                    className="rounded-xl bg-black/40 border border-white/10 hover:border-white/25 transition-all p-3.5"
                  >
                    {/* Top-Level Parent Row */}
                    <div className="group flex flex-wrap md:flex-nowrap items-center justify-between gap-3">
                      {/* Left: Drag Handle & Reorder arrows */}
                      <div className="flex items-center gap-1 shrink-0">
                        <GripVertical className="w-5 h-5 text-white/20 group-hover:text-white/50 cursor-grab active:cursor-grabbing shrink-0" />
                        <div className="flex flex-col">
                          <button
                            type="button"
                            onClick={() => move(i, 'up')}
                            disabled={i === 0}
                            title="Move Up"
                            className="p-0.5 text-white/30 hover:text-white disabled:opacity-10 transition-colors cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => move(i, 'down')}
                            disabled={i === data.links.length - 1}
                            title="Move Down"
                            className="p-0.5 text-white/30 hover:text-white disabled:opacity-10 transition-colors cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Type Icon Badge */}
                      <div
                        className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center shrink-0"
                        title={link.type === 'page' ? 'Standard Page' : link.type === 'category' ? 'Product Category' : 'Custom Link'}
                      >
                        {link.type === 'page' && <FileText className="w-4 h-4 text-blue-400" />}
                        {link.type === 'category' && <Tag className="w-4 h-4 text-emerald-400" />}
                        {link.type === 'custom' && <Link2 className="w-4 h-4 text-purple-400" />}
                      </div>

                      {/* Middle: Title Input & Target Configuration */}
                      <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                        <div className="md:col-span-5">
                          <input
                            type="text"
                            value={link.label}
                            onChange={e => update(i, 'label', e.target.value)}
                            placeholder="Menu Title"
                            className="w-full bg-white/5 hover:bg-white/10 focus:bg-white/10 border border-white/10 focus:border-gold rounded-lg px-3 py-1.5 text-white font-medium text-sm transition-all focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-4">
                          {link.type === 'category' ? (
                            <select
                              value={link.value}
                              onChange={e => update(i, 'value', e.target.value)}
                              className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-emerald-300 text-xs focus:outline-none focus:border-emerald-500 cursor-pointer"
                            >
                              {getSelectCategories(link.value).map(c => (
                                <option key={c.fullValue || c.slug} value={c.fullValue || c.slug} className="bg-[#110000] text-white">
                                  {c.isSub ? `  ↳ ${c.name} (${c.parentName})` : `📁 ${c.name}`}
                                </option>
                              ))}
                            </select>
                          ) : link.type === 'page' ? (
                            <select
                              value={link.value}
                              onChange={e => update(i, 'value', e.target.value)}
                              className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-blue-300 text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
                            >
                              {STORE_PAGES.map(p => (
                                <option key={p.value} value={p.value} className="bg-[#110000] text-white">
                                  📄 {p.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={link.value}
                              onChange={e => update(i, 'value', e.target.value)}
                              placeholder="https://..."
                              className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-purple-300 text-xs focus:outline-none focus:border-purple-500 font-mono"
                            />
                          )}
                        </div>

                        <div className="md:col-span-3">
                          <input
                            type="text"
                            value={link.badge || ''}
                            onChange={e => update(i, 'badge', e.target.value)}
                            placeholder="Badge (NEW)"
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-gold text-xs placeholder:text-white/20 focus:outline-none focus:border-gold"
                          />
                        </div>
                      </div>

                      {/* Right Actions: + Sub, Nest under above, Delete */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openModalFor('category', i)}
                          title={`Add sub-item under "${link.label}"`}
                          className="px-2.5 py-1.5 rounded-lg bg-gold/10 hover:bg-gold/20 text-gold border border-gold/25 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Sub</span>
                        </button>

                        {i > 0 && subItems.length === 0 && (
                          <button
                            type="button"
                            onClick={() => nestUnderAbove(i)}
                            title={`Nest under "${data.links[i - 1]?.label}"`}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
                          >
                            <CornerDownRight className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => remove(i)}
                          title="Delete item"
                          className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Nested Sub-Items under this Parent */}
                    {subItems.length > 0 && (
                      <div className="mt-3 pl-4 md:pl-6 ml-4 md:ml-8 border-l-2 border-gold/40 space-y-2">
                        <div className="text-[10px] uppercase tracking-wider text-gold/70 font-semibold flex items-center justify-between">
                          <span>Sub-Items under &ldquo;{link.label}&rdquo; ({subItems.length})</span>
                        </div>
                        {subItems.map((sub, sIdx) => (
                          <div
                            key={sub.id}
                            className="flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/10"
                          >
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-gold/60 text-xs font-mono px-1">↳</span>
                              <div className="flex flex-col">
                                <button
                                  type="button"
                                  onClick={() => moveSub(i, sIdx, 'up')}
                                  disabled={sIdx === 0}
                                  title="Move Sub Up"
                                  className="p-0.5 text-white/30 hover:text-white disabled:opacity-10 cursor-pointer"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveSub(i, sIdx, 'down')}
                                  disabled={sIdx === subItems.length - 1}
                                  title="Move Sub Down"
                                  className="p-0.5 text-white/30 hover:text-white disabled:opacity-10 cursor-pointer"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                              <div className="md:col-span-5">
                                <input
                                  type="text"
                                  value={sub.label}
                                  onChange={e => updateSub(i, sIdx, 'label', e.target.value)}
                                  placeholder="Sub-item Title"
                                  className="w-full bg-white/5 border border-white/10 focus:border-gold rounded-lg px-2.5 py-1 text-white text-xs font-medium focus:outline-none"
                                />
                              </div>

                              <div className="md:col-span-4">
                                {sub.type === 'category' ? (
                                  <select
                                    value={sub.value}
                                    onChange={e => updateSub(i, sIdx, 'value', e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-emerald-300 text-[11px] focus:outline-none focus:border-emerald-500 cursor-pointer"
                                  >
                                    {getSelectCategories(sub.value).map(c => (
                                      <option key={c.fullValue || c.slug} value={c.fullValue || c.slug} className="bg-[#110000] text-white">
                                        {c.isSub ? `  ↳ ${c.name} (${c.parentName})` : `📁 ${c.name}`}
                                      </option>
                                    ))}
                                  </select>
                                ) : sub.type === 'page' ? (
                                  <select
                                    value={sub.value}
                                    onChange={e => updateSub(i, sIdx, 'value', e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-blue-300 text-[11px] focus:outline-none focus:border-blue-500 cursor-pointer"
                                  >
                                    {STORE_PAGES.map(p => (
                                      <option key={p.value} value={p.value} className="bg-[#110000] text-white">
                                        📄 {p.label}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type="text"
                                    value={sub.value}
                                    onChange={e => updateSub(i, sIdx, 'value', e.target.value)}
                                    placeholder="https://..."
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-purple-300 text-[11px] focus:outline-none focus:border-purple-500 font-mono"
                                  />
                                )}
                              </div>

                              <div className="md:col-span-3">
                                <input
                                  type="text"
                                  value={sub.badge || ''}
                                  onChange={e => updateSub(i, sIdx, 'badge', e.target.value)}
                                  placeholder="Badge"
                                  className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-gold text-[11px] placeholder:text-white/20 focus:outline-none focus:border-gold"
                                />
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => promoteSubToTop(i, sIdx)}
                                title="Move back to Main Menu"
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
                              >
                                <CornerUpLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeSub(i, sIdx)}
                                title="Remove sub-item"
                                className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Right Side: Live Frontend Drawer Preview (4 cols on lg) */}
        <div className="lg:col-span-4 flex flex-col bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-5">
          <div className="flex items-center justify-between mb-3 shrink-0 pb-3 border-b border-white/10">
            <div className="flex items-center gap-2 text-white font-semibold text-sm">
              <Eye className="w-4 h-4 text-gold" />
              Storefront Sidebar Preview
            </div>
            <span className="text-[10px] text-white/40 uppercase tracking-widest font-mono">
              Live Mockup
            </span>
          </div>

          <p className="text-[11px] text-white/50 mb-3 shrink-0">
            Preview of how the drawer menu &amp; nested sub-items look when visitors open &ldquo;Menu&rdquo;:
          </p>

          {/* Drawer Mockup */}
          <div className="flex-1 rounded-xl bg-gradient-to-b from-[#400000] to-[#250000] border border-gold/30 p-5 shadow-2xl flex flex-col overflow-hidden relative">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
              <span className="font-display text-xl text-gold font-bold">Rimal</span>
              <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-white/60 text-xs">✕</div>
            </div>

            <div className="my-3 text-[10px] uppercase tracking-[0.25em] text-gold/70 font-semibold shrink-0">
              Explore ({data.links.length})
            </div>

            {/* Menu Items Preview */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-1">
              {data.links.map((link, idx) => {
                const subItems = link.children || []
                return (
                  <div key={idx} className="border-b border-white/5 pb-1">
                    <div className="flex items-center justify-between py-2 text-cream/90 hover:text-gold transition-colors text-sm font-display tracking-wide">
                      <div className="flex items-center gap-2">
                        <span>{link.label || 'Untitled Link'}</span>
                        {link.badge && (
                          <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-full bg-gold/20 text-gold border border-gold/40">
                            {link.badge}
                          </span>
                        )}
                      </div>
                      {subItems.length > 0 ? (
                        <ChevronDown className="w-3.5 h-3.5 text-gold/80" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </div>

                    {subItems.length > 0 && (
                      <div className="pl-3 ml-1.5 border-l border-gold/40 space-y-1 pb-1.5">
                        {subItems.map((sub, sIdx) => (
                          <div
                            key={sIdx}
                            className="flex items-center justify-between text-xs text-white/75 py-0.5"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="text-gold/60 text-[10px]">↳</span>
                              <span>{sub.label}</span>
                              {sub.badge && (
                                <span className="px-1.5 py-0.2 text-[8px] font-bold uppercase rounded-full bg-gold/20 text-gold">
                                  {sub.badge}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="pt-4 mt-2 border-t border-white/10 text-[10px] uppercase tracking-wider text-white/40 shrink-0">
              <p>Free shipping over $150</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
