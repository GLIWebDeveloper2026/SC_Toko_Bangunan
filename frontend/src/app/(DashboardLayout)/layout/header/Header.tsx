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

const Header = () => {
  const { theme, setTheme } = useTheme()
  const { isCollapsed, toggleSidebar } = useSidebarStore()
  const [isSticky, setIsSticky] = useState(false)
  const [mobileMenu, setMobileMenu] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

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
        className={`sticky top-0 z-2 ${isSticky ? 'bg-background shadow-md fixed w-full' : 'bg-transparent'
          }`}>
        <nav
          className={`rounded-none  py-4 sm:ps-6 max-w-full! sm:pe-10 dark:bg-dark flex justify-between items-center px-6`}>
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
              {/* Search Bar with modern hover border */}
              <div className='relative group/search'>
                <Icon
                  icon='solar:magnifer-linear'
                  width={18}
                  height={18}
                  className='absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within/search:text-sky-500 transition-colors'
                />
                <Input
                  type='text'
                  placeholder='Search...'
                  className='rounded-2xl pl-10 h-10 w-64 bg-slate-100/70 dark:bg-slate-800/60 border-slate-200/60 dark:border-slate-700/60 focus:bg-white dark:focus:bg-slate-900 focus:border-sky-400 focus:ring-4 focus:ring-sky-500/10 transition-all text-xs'
                />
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