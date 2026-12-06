import Link from "next/link"

import { BrandMark } from "@/components/shared/brand-mark"
import { MobileNav } from "@/components/shared/mobile-nav"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const navigationLinks = [
  { href: "/#search", label: "Search trains" },
  { href: "/#popular-routes", label: "Popular routes" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "Help" },
]

function NavigationLinks() {
  return (
    <nav
      aria-label="Main navigation"
      className="hidden items-center gap-8 lg:flex"
    >
      {navigationLinks.map(({ href, label }) => (
        <Link
          key={label}
          className="py-2 text-[15px] font-medium whitespace-nowrap text-ink-600 transition-colors hover:text-ink-900 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-300"
          href={href}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}

function AccountLinks() {
  return (
    <div className="hidden items-center gap-5 lg:flex">
      <Link
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "h-9 px-0 text-[15px] font-medium text-ink-900 hover:bg-transparent hover:text-brand-700"
        )}
        href="/sign-in"
      >
        Log in
      </Link>
      <Link
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-[42px] min-w-[87px] border-ink-300 bg-white px-4 text-[15px] font-medium text-ink-900 hover:bg-ink-50"
        )}
        href="/sign-up"
      >
        Sign up
      </Link>
    </div>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-ink-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[69px] w-full max-w-[1200px] items-center justify-between px-4 lg:h-[79px] xl:px-0">
        <Link
          aria-label="RailBondhu home"
          className="inline-flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-300"
          href="/"
        >
          <BrandMark className="size-7 shrink-0 lg:size-8" />
          <span className="font-sans text-[17px] font-medium tracking-normal whitespace-nowrap text-ink-900">
            RailBondhu
          </span>
        </Link>

        <NavigationLinks />
        <AccountLinks />

        <MobileNav links={navigationLinks} />
      </div>
    </header>
  )
}
