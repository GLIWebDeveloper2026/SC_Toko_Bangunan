'use client'

import Image from "next/image";
import Link from 'next/link';

const Logo = () => {
  return (
    <Link href={'/'} className="flex items-center gap-2">
      <Image src={"/assets/logo/logo.png"} alt="logo" width={40} height={40} className="object-contain rounded-full" />
    </Link>
  )
}

export default Logo
