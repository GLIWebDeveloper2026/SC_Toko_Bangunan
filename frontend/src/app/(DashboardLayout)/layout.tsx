'use client'

import Header from './layout/header/Header'
import Sidebar from './layout/sidebar/Sidebar'
import { useSidebarStore } from '@/store/useSidebarStore'

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const { isCollapsed } = useSidebarStore()

  return (
    <div className='flex w-full min-h-screen bg-slate-50 dark:bg-slate-950'>
      {/* Sidebar Desktop */}
      <div className={`xl:block hidden shrink-0 sticky top-0 h-screen ${isCollapsed ? 'w-[80px]' : 'w-[270px]'}`}>
        <Sidebar />
      </div>

      {/* Main Body Wrapper */}
      <div className='flex-1 flex flex-col min-w-0 min-h-screen'>
        {/* Top Header */}
        <Header />
        {/* Body Content */}
        <main className='flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto'>{children}</main>
      </div>
    </div>
  )
}
