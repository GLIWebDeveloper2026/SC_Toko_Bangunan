'use client'

import { useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import { Icon } from '@iconify/react'
import Profile from './Profile'
import Link from 'next/link'
import Notifications from './Notifications'
import SidebarLayout from '../sidebar/Sidebar'
import FullLogo from '../shared/logo/FullLogo'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

import { useSidebarStore } from '@/store/useSidebarStore'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import SidebarContent from '../sidebar/Sidebaritems'

const Header = () => {
  const { theme, setTheme } = useTheme()
  const { isCollapsed, toggleSidebar } = useSidebarStore()
  const [isSticky, setIsSticky] = useState(false)
  const [mobileMenu, setMobileMenu] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Real-time Search State
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)

  // Query products for search
  const { data: produkList = [] } = useQuery({
    queryKey: ['produk'],
    queryFn: async () => {
      try {
        const res = await api.get('/products')
        return res.data?.data || res.data || []
      } catch (e) {
        return []
      }
    },
  })

  // Filter Search Results
  const searchResults = (() => {
    if (!searchQuery.trim()) return { pages: [], products: [] }
    const q = searchQuery.toLowerCase()

    // Flatten pages from SidebarContent
    const allPages: Array<{ name: string; url: string; icon?: any }> = []
    SidebarContent.forEach((group) => {
      group.children?.forEach((child) => {
        if (child.name && child.url) {
          allPages.push({ name: child.name, url: child.url, icon: child.icon })
        }
      })
    })

    const pages = allPages.filter((p) => p.name.toLowerCase().includes(q))
    const products = (produkList || []).filter((prod: any) => prod.nama && prod.nama.toLowerCase().includes(q)).slice(0, 5)

    return { pages, products }
  })()

  useEffect(() => {
    setMounted(true)
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setIsSticky(true)
      } else {
        setIsSticky(false)
      }
    }

    window.addEventListener('scroll', handleScroll)
    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  const toggleMode = () => {
    setTheme((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'))
  }

  return (
    <>
      <header
        className={`sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 transition-shadow ${
          isSticky ? 'shadow-md' : 'shadow-xs'
        }`}>
        <nav
          className={`rounded-none py-3.5 sm:ps-6 max-w-full sm:pe-10 flex justify-between items-center px-6`}>
          {/* Mobile navigation control */}
          <button
            type='button'
            onClick={() => setIsOpen(true)}
            aria-label='Buka menu navigasi'
            className='xl:hidden flex size-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:text-sky-500 hover:bg-sky-500/10 dark:hover:bg-sky-500/20 transition-all duration-200 active:scale-95'>
            <Icon icon='tabler:menu-2' height={22} width={22} />
          </button>

          {/* Desktop sidebar collapse control */}
          <button
            type='button'
            onClick={toggleSidebar}
            aria-label={isCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
            title={isCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
            className='hidden xl:flex size-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:text-sky-500 hover:bg-sky-500/10 dark:hover:bg-sky-500/20 transition-all duration-200 active:scale-95 mr-4'>
            <Icon
              icon={isCollapsed ? 'tabler:layout-sidebar-left-expand' : 'tabler:layout-sidebar-left-collapse'}
              height={22}
              width={22}
            />
          </button>

          <div className='block xl:hidden'>
            <FullLogo />
          </div>

          <div className='flex xl:hidden items-center gap-1'>
            <button
              type='button'
              onClick={toggleMode}
              aria-label='Toggle theme'
              className='size-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-sky-500 hover:bg-sky-500/10 dark:hover:bg-sky-500/20 transition-all duration-200 active:scale-95'>
              {mounted && theme === 'dark' ? (
                <Icon icon='solar:sun-bold-duotone' width='20' className='text-amber-400' />
              ) : (
                <Icon icon='tabler:moon' width='20' />
              )}
            </button>

            <Notifications />
            <Profile />
          </div>

          <div className='hidden xl:flex items-center justify-between w-full'>
            <div className='flex items-center gap-2'>
              {/* Active Search Bar with Realtime Dropdown */}
              <div className='relative group/search'>
                <Icon
                  icon='solar:magnifer-linear'
                  width={18}
                  height={18}
                  className='absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within/search:text-sky-500 transition-colors z-10'
                />
                <Input
                  type='text'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                  placeholder='Cari menu, produk, transaksi...'
                  className='rounded-2xl pl-10 pr-8 h-10 w-72 bg-slate-100/70 dark:bg-slate-800/60 border-slate-200/60 dark:border-slate-700/60 focus:bg-white dark:focus:bg-slate-900 focus:border-sky-400 focus:ring-4 focus:ring-sky-500/10 transition-all text-xs'
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 z-10"
                  >
                    <Icon icon="tabler:x" width={14} height={14} />
                  </button>
                )}

                {/* Real-time Search Results Popup */}
                {isSearchFocused && searchQuery.trim() !== '' && (
                  <div className="absolute top-12 left-0 w-80 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700/80 p-2 z-50 animate-in fade-in slide-in-from-top-2">
                    {/* Filtered Pages */}
                    {searchResults.pages.length > 0 && (
                      <div className="mb-2">
                        <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Menu & Halaman ({searchResults.pages.length})
                        </div>
                        {searchResults.pages.map((item, idx) => (
                          <Link
                            key={idx}
                            href={item.url}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:text-sky-600 transition"
                          >
                            <Icon icon={item.icon || 'solar:link-circle-linear'} width={16} height={16} className="text-sky-500 shrink-0" />
                            <span>{item.name}</span>
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Filtered Products */}
                    {searchResults.products.length > 0 && (
                      <div>
                        <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-t border-slate-100 dark:border-slate-700/60 pt-2 mt-1">
                          Produk ({searchResults.products.length})
                        </div>
                        {searchResults.products.map((prod: any, idx: number) => (
                          <Link
                            key={idx}
                            href="/produk"
                            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:text-sky-600 transition"
                          >
                            <div className="flex items-center gap-2">
                              <Icon icon="solar:box-minimalistic-linear" width={16} height={16} className="text-amber-500 shrink-0" />
                              <span className="truncate max-w-[140px] font-semibold">{prod.nama}</span>
                            </div>
                            <span className="text-[11px] font-bold text-sky-600">Rp {(prod.harga_eceran || 0).toLocaleString('id-ID')}</span>
                          </Link>
                        ))}
                      </div>
                    )}

                    {searchResults.pages.length === 0 && searchResults.products.length === 0 && (
                      <div className="p-4 text-center text-xs text-slate-400">
                        Tidak ada hasil untuk "{searchQuery}"
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className='flex items-center gap-1.5'>
              {/* Theme Toggle */}
              <button
                type='button'
                onClick={toggleMode}
                title={mounted ? (theme === 'light' ? 'Mode Gelap' : 'Mode Terang') : 'Mode Tema'}
                className='size-10 rounded-2xl flex items-center justify-center text-slate-500 hover:text-sky-500 hover:bg-sky-500/10 dark:hover:bg-sky-400/20 hover:scale-105 transition-all duration-200 active:scale-95'>
                {mounted && theme === 'dark' ? (
                  <Icon icon='solar:sun-bold-duotone' width='20' className='text-amber-400' />
                ) : (
                  <Icon icon='tabler:moon' width='20' />
                )}
              </button>

              {/* Notifications */}
              <Notifications />

              {/* Profile Dropdown */}
              <Profile />
            </div>
          </div>
        </nav>
      </header>

      {/* Mobile Sidebar */}
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent side='left' className='w-64 p-0'>
          <VisuallyHidden>
            <SheetTitle>sidebar</SheetTitle>
          </VisuallyHidden>
          <SidebarLayout onClose={() => setIsOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  )
}

export default Header