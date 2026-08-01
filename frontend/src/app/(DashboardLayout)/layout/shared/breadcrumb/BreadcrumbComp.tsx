'use client'

import CardBox from '@/app/components/shared/CardBox'
import Image from 'next/image'
import { JSX } from 'react'

import { Icon } from '@iconify/react'

interface BreadCrumbItem {
  title: string
  to?: string
}

interface BreadCrumbType {
  subtitle?: string
  items?: BreadCrumbItem[]
  title: string
  icon?: string
  image?: string
  children?: JSX.Element
}

const BreadcrumbComp = ({ items = [], title, icon, image }: BreadCrumbType) => {
  // Filter out Home from items if already present to prevent duplicate "Home • Home"
  const filteredItems = items.filter(
    (item) => item.title.toLowerCase() !== 'home' && item.title.toLowerCase() !== 'index'
  )

  return (
    <CardBox
      className={`mb-6 py-6 px-6 sm:px-8 bg-gradient-to-r from-sky-500/10 via-blue-500/5 to-transparent dark:from-slate-800/90 dark:to-slate-800/60 overflow-hidden rounded-3xl border border-sky-200/50 dark:border-slate-700/60 !shadow-none relative min-h-[110px]`}>
      {/* Content Section (Left-aligned) */}
      <div className='relative z-10 text-left w-full max-w-[65%] sm:max-w-[70%] md:max-w-[75%] space-y-1.5'>
        <h4 className='font-bold text-xl sm:text-2xl text-slate-800 dark:text-white tracking-tight flex items-center justify-start gap-2.5 text-left w-full'>
          {icon && (
            <div className='w-8 h-8 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0'>
              <Icon icon={icon} width={20} />
            </div>
          )}
          <span className='text-left block'>{title}</span>
        </h4>
        <ol
          className='flex items-center justify-start whitespace-nowrap gap-2 text-xs sm:text-sm text-left w-full'
          aria-label='Breadcrumb'>
          <li className='flex items-center'>
            <a
              className='opacity-70 hover:opacity-100 text-slate-600 dark:text-slate-300 transition-opacity font-medium'
              href='/'>
              Home
            </a>
          </li>
          {filteredItems.map((item, idx) => (
            <li key={idx} className='flex items-center gap-2'>
              <span className='w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500'></span>
              {item.to ? (
                <a
                  href={item.to}
                  className='opacity-70 hover:opacity-100 text-slate-600 dark:text-slate-300 transition-opacity font-medium'>
                  {item.title}
                </a>
              ) : (
                <span className='text-sky-600 dark:text-sky-400 font-semibold' aria-current='page'>
                  {item.title}
                </span>
              )}
            </li>
          ))}
          {filteredItems.length === 0 && (
            <li className='flex items-center gap-2'>
              <span className='w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500'></span>
              <span className='text-sky-600 dark:text-sky-400 font-semibold' aria-current='page'>
                {title}
              </span>
            </li>
          )}
        </ol>
      </div>

      {/* Right 3D Icon Image Section (Far Right Edge) */}
      <div className='absolute right-2 sm:right-6 md:right-8 top-1/2 -translate-y-1/2 flex items-center justify-end pointer-events-none select-none z-0'>
        {image ? (
          <div className='relative w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 flex items-center justify-center'>
            <Image
              src={image}
              alt={title}
              className='object-contain drop-shadow-2xl transition-all duration-300 hover:scale-110 hover:-rotate-3 pointer-events-auto'
              fill
              sizes='180px'
              priority
            />
          </div>
        ) : icon ? (
          <div className='w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-gradient-to-tr from-sky-500/20 to-blue-600/30 text-sky-600 dark:text-sky-400 flex items-center justify-center drop-shadow-md border border-sky-400/20'>
            <Icon icon={icon} width={52} height={52} />
          </div>
        ) : (
          <Image
            src={'/images/breadcrumb/ChatBc.png'}
            alt='Banner'
            className='drop-shadow-xs object-contain'
            width={130}
            height={140}
            priority
          />
        )}
      </div>
    </CardBox>
  )
}

export default BreadcrumbComp
