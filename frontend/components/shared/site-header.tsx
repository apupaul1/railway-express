import Link from "next/link"

import { BrandMark } from "@/components/shared/brand-mark"
import { MobileNav } from "@/components/shared/mobile-nav"
import { Button } from "@/components/ui/button"
import { navigationLinks } from "@/data/navigation"

function NavigationLinks() {
  return (
    <nav
      aria-label="Main navigation"
      className="hidden items-center gap-8 lg:flex"
    >
      {navigationLinks.map(({ href, label }) => (
        <Link
          key={label}
          className="py-2 text-sm font-medium whitespace-nowrap text-ink-600 transition-colors hover:text-ink-900 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-300"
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
      <Link href="/sign-in">
        <Button variant="ghost" size="lg">
          Log in
        </Button>
      </Link>
      <Link href="/sign-up">
        <Button variant="outline" size="lg" className="border-ink-300">
          Sign up
        </Button>
      </Link>
    </div>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-ink-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-17.25 w-full max-w-300 items-center justify-between px-4 xl:px-0">
        <Link
          aria-label="RailBondhu home"
          className="inline-flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-300"
          href="/"
        >
          <BrandMark className="size-7 shrink-0 lg:size-8" tone="light" />
          <span className="font-sans text-lg font-medium tracking-normal whitespace-nowrap text-ink-900">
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
