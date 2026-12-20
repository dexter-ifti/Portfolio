"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import { profileHandle } from "@/constants/profile";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/project", label: "Projects" },
  { href: "/blog", label: "Blog" },
  { href: "/resume", label: "Resume" },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="z-50 w-full border-b border-neutral-200 dark:border-white/10 bg-[#fafafa]/90 dark:bg-[#111010]/95 backdrop-blur transition-colors sm:sticky sm:top-0">
      <nav
        aria-label="Primary"
        className="mx-auto flex w-full max-w-[640px] flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 py-2 max-[360px]:gap-x-1 max-[360px]:px-2"
      >
        <Link
          href="/"
          className="control-target flex shrink-0 items-center justify-center rounded-md outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-neutral-400 dark:focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#fafafa] dark:focus-visible:ring-offset-[#111010]"
        >
          <Image
            src="/profile-96.webp"
            alt=""
            width={36}
            height={36}
            className="rounded-full"
            unoptimized
            loading="eager"
          />
          <span className="sr-only flex-col leading-tight min-[420px]:not-sr-only min-[420px]:ml-2.5 min-[420px]:flex">
            <span className="text-sm font-bold text-neutral-900 dark:text-white">Taha</span>
            <span className="text-xs text-neutral-500 dark:text-gray-400">@{profileHandle}</span>
            <span className="sr-only">home</span>
          </span>
        </Link>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5 max-[360px]:gap-1 sm:gap-2">
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-0.5 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/[0.03] p-1">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`control-target inline-flex items-center justify-center rounded-md px-2 py-1 text-center max-[360px]:px-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-neutral-400 dark:focus-visible:ring-white/60 sm:px-2.5 sm:text-sm ${
                    isActive
                      ? "bg-white text-neutral-950 shadow-sm dark:bg-white dark:text-neutral-950"
                      : "text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
