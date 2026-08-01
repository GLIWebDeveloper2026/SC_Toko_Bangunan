'use client'

import { Icon } from '@iconify/react'
import Link from 'next/link'
import * as MessagesData from './Data'
import SimpleBar from 'simplebar-react'
import 'simplebar-react/dist/simplebar.min.css'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'

const Notifications = () => {
  return (
    <div className='relative shrink-0'>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type='button'
            className='relative size-10 rounded-2xl flex items-center justify-center text-slate-500 hover:text-sky-500 hover:bg-sky-500/10 dark:hover:bg-sky-400/20 hover:scale-105 transition-all duration-200 active:scale-95 outline-none'>
            <Icon icon='tabler:bell-ringing' height={20} />
            <span className='rounded-full absolute top-2 right-2 text-[10px] h-2 w-2 bg-sky-500 ring-2 ring-white dark:ring-slate-900'></span>
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align='end'
          className='w-screen sm:w-[300px] py-4 rounded-sm'>
          {/* Header */}
          <div className='flex items-center px-6 justify-between'>
            <h3 className='mb-0 text-lg font-semibold text-ld'>Notification</h3>
          </div>

          {/* Scrollable content */}
          <SimpleBar className='max-h-80 mt-3'>
            {MessagesData.Notifications.map((item, index) => (
              <DropdownMenuItem key={index} asChild>
                <Link
                  href='#'
                  className='px-6 py-2 flex justify-between items-center group/link w-full hover:bg-lightprimary hover:text-primary'>
                  <div className='flex items-center'>
                    <div className='ps-0'>
                      <h5 className='mb-1 text-sm group-hover/link:text-primary'>
                        {item.title}
                      </h5>
                      <span className='text-xs block truncate text-darklink'>
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                </Link>
              </DropdownMenuItem>
            ))}
          </SimpleBar>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

export default Notifications
