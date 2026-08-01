import Link from 'next/link'
import Image from 'next/image'
import { useTheme } from 'next-themes'
import { usePathname } from 'next/navigation'
import SidebarContent from './Sidebaritems'
import SimpleBar from 'simplebar-react'
import { Icon } from '@iconify/react'
import FullLogo from '../shared/logo/FullLogo'
import { useSidebarStore } from '@/store/useSidebarStore'
import {
  AMLogo,
  AMMenu,
  AMMenuItem,
  AMSidebar,
  AMSubmenu,
} from 'tailwind-sidebar'
import 'tailwind-sidebar/styles.css'

const renderSidebarItems = (
  items: any[],
  currentPath: string,
  isCollapsed: boolean,
  onClose?: () => void,
  isSubItem: boolean = false
) => {
  return items.map((item, index) => {
    const isSelected = currentPath === item?.url
    const IconComp = item.icon || null

    const iconElement = IconComp ? (
      <div className={isCollapsed ? "flex items-center justify-center w-full h-full" : ""}>
        <Icon icon={IconComp} height={22} width={22} className="mx-auto" />
      </div>
    ) : (
      <div className={isCollapsed ? "flex items-center justify-center w-full h-full" : ""}>
        <Icon icon={'ri:checkbox-blank-circle-line'} height={10} width={10} className="mx-auto" />
      </div>
    )

    // Heading
    if (item.heading) {
      if (isCollapsed) return null;
      return (
        <div className='mb-2 mt-4 px-2' key={item.heading}>
          <AMMenu
            subHeading={item.heading}
            ClassName='hide-menu leading-21 text-charcoal font-bold uppercase text-[11px] tracking-wider dark:text-darkcharcoal opacity-70'
          />
        </div>
      )
    }

    // Submenu
    if (item.children?.length) {
      return (
        <AMSubmenu
          key={item.id}
          icon={iconElement}
          title={isCollapsed ? '' : item.name}
          ClassName={`mt-1 text-link dark:text-darklink !rounded-2xl ${isCollapsed ? '!px-0 !justify-center' : ''}`}>
          {renderSidebarItems(item.children, currentPath, isCollapsed, onClose, true)}
        </AMSubmenu>
      )
    }

    // Regular menu item
    const linkTarget = item.url?.startsWith('https') ? '_blank' : '_self'

    const itemClassNames = isCollapsed
      ? `w-12 h-12 !min-w-[48px] !min-h-[48px] !max-w-[48px] !max-h-[48px] mx-auto my-1.5 flex items-center justify-center !p-0 rounded-2xl transition-all duration-200 ${
          isSelected
            ? '!bg-sky-500/15 !text-sky-600 border border-sky-400/30 shadow-xs font-semibold'
            : 'text-slate-600 dark:text-slate-300 hover:bg-sky-50 hover:text-sky-600'
        }`
      : isSubItem
      ? `mt-0.5 text-link dark:text-darklink !hover:bg-transparent ${
          isSelected ? '!bg-transparent !text-sky-600 font-semibold' : ''
        } !px-2`
      : `mt-1 px-3 py-2.5 text-slate-700 dark:text-slate-200 hover:bg-sky-50 hover:text-sky-600 !rounded-2xl transition-all duration-200 ${
          isSelected ? '!bg-sky-500/15 !text-sky-600 font-semibold border border-sky-300/40 shadow-xs' : ''
        }`

    return (
      <div onClick={onClose} key={index} title={isCollapsed ? (item.title || item.name) : undefined} className="group relative">
        <AMMenuItem
          key={item.id}
          icon={iconElement}
          isSelected={isSelected}
          link={item.url || undefined}
          target={linkTarget}
          badge={!!item.isPro && !isCollapsed}
          badgeColor='bg-lightsecondary'
          badgeTextColor='text-secondary'
          disabled={item.disabled}
          badgeContent={item.isPro ? 'Pro' : undefined}
          component={Link}
          className={itemClassNames}>
          {!isCollapsed && <span className='truncate flex-1 ml-1.5'>{item.title || item.name}</span>}
        </AMMenuItem>
      </div>
    )
  })
}

const SidebarLayout = ({ onClose }: { onClose?: () => void }) => {
  const pathname = usePathname()
  const { theme } = useTheme()
  const { isCollapsed, toggleSidebar } = useSidebarStore()

  // Only allow "light" or "dark" for AMSidebar
  const sidebarMode = theme === 'light' || theme === 'dark' ? theme : undefined

  return (
    <AMSidebar
      collapsible='none'
      animation={true}
      showProfile={false}
      width={isCollapsed ? '80px' : '270px'}
      showTrigger={false}
      mode={sidebarMode}
      className={`fixed left-0 top-0 border-r border-slate-100 dark:border-slate-800/80 shadow-xs bg-background z-10 h-screen transition-all duration-300 ${
        isCollapsed ? 'w-[80px]' : 'w-[270px]'
      }`}>
      {/* Header Logo & Collapse Toggle */}
      <div className={`px-0 flex flex-col justify-center brand-logo border-b border-slate-100 dark:border-slate-800/50 ${isCollapsed ? 'items-center py-3 w-full' : 'items-start px-4 py-4 h-[70px]'}`}>
        <AMLogo component={Link} href='/' img=''>
          {isCollapsed ? (
            <div className="flex flex-col items-center justify-center text-center w-full">
              <span className="text-xl font-black text-sky-500 tracking-tight leading-none">SR</span>
              <span className="text-[10px] text-slate-400 font-medium leading-tight mt-0.5">Toko</span>
            </div>
          ) : (
            <FullLogo />
          )}
        </AMLogo>
      </div>

      {/* Expand Button khusus mode minimized */}
      {isCollapsed && (
        <div className="pt-3 pb-1 flex justify-center items-center w-full">
          <button
            onClick={toggleSidebar}
            title="Expand Sidebar"
            className="w-10 h-10 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-500 flex items-center justify-center transition shadow-xs mx-auto shrink-0"
          >
            <Icon icon="solar:play-bold" width={14} className="ml-0.5" />
          </button>
        </div>
      )}

      {/* Sidebar items */}
      <SimpleBar className={isCollapsed ? 'h-[calc(100vh-140px)] py-1' : 'h-[calc(100vh-70px)] py-3'}>
        <div className={isCollapsed ? 'px-0 flex flex-col items-center w-full' : 'px-5'}>
          {SidebarContent.map((section, index) => (
            <div key={index} className={isCollapsed ? 'w-full flex flex-col items-center' : ''}>
              {renderSidebarItems(
                [
                  ...(section.heading ? [{ heading: section.heading }] : []),
                  ...(section.children || []),
                ],
                pathname,
                isCollapsed,
                onClose
              )}
            </div>
          ))}

          {/* Tombol Keluar / Logout */}
          <div className="mt-6 mb-4 w-full flex justify-center">
            {isCollapsed ? (
              <button
                title="Keluar"
                className="w-10 h-10 mx-auto flex items-center justify-center bg-sky-500 hover:bg-sky-600 text-white rounded-full transition shadow-md shadow-sky-500/25 shrink-0"
              >
                <Icon icon="solar:logout-3-linear" height={20} width={20} />
              </button>
            ) : (
              <button
                className="w-full flex items-center gap-3 px-4 py-3 bg-sky-500 hover:bg-sky-600 text-white font-semibold text-sm rounded-2xl transition shadow-md shadow-sky-500/20"
              >
                <Icon icon="solar:logout-3-linear" height={20} width={20} />
                <span>Keluar</span>
              </button>
            )}
          </div>
        </div>
      </SimpleBar>
    </AMSidebar>
  )
}

export default SidebarLayout
