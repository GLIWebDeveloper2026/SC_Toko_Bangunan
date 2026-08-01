'use client'

import Header from './layout/header/Header'
import Topbar from './layout/header/Topbar'
import Sidebar from './layout/sidebar/Sidebar'
import { useSidebarStore } from '@/store/useSidebarStore'

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const { isCollapsed } = useSidebarStore()

  return (
    <div className='flex w-full min-h-screen bg-lightgray dark:bg-dark'>
      <div className='page-wrapper flex w-full'>
        {/* Header/sidebar */}
        <div className={`xl:block hidden transition-all duration-300 ${isCollapsed ? 'w-[80px]' : 'w-[270px]'}`}>
          <Sidebar />
        </div>

        <div className='body-wrapper w-full flex-1 transition-all duration-300 min-w-0'>
          {/* Top Header  */}
          <Header />
          {/* Body Content  */}
          <div className={`container mx-auto px-6 py-6`}>{children}</div>
        </div>
      </div>
    </div>
  )
}
