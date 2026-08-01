"use client";

import Image from "next/image";
import Link from "next/link";

const FullLogo = () => {
  return (
    <Link href="/" className="flex items-center gap-3 py-1 overflow-hidden whitespace-nowrap">
      <Image
        src="/assets/logo/logo.png"
        alt="Logo Sumber Rejeki"
        width={36}
        height={36}
        className="object-contain rounded-full shrink-0"
      />
      <div className="flex flex-col">
        <span className="text-lg font-extrabold text-sky-600 dark:text-sky-400 tracking-tight leading-tight">Sumber Rejeki</span>
        <span className="text-[11px] text-slate-400 font-medium leading-tight">Toko Bangunan</span>
      </div>
    </Link>
  );
};

export default FullLogo;
