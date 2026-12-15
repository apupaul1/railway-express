"use client"

import { useState } from "react"
import { LogOut } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { BrandMark } from "@/components/shared/brand-mark"
import { MobileNav } from "@/components/shared/mobile-nav"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { navigationLinks } from "@/data/navigation"
import { getInitials, signOut } from "@/lib/auth-actions"
import { useSession } from "@/lib/auth-client"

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
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    if (signingOut) {
      return
    }
    setSigningOut(true)
    await signOut(router)
    setSigningOut(false)
  }

  return (
    <div className="hidden items-center gap-5 lg:flex">
      {isPending ? null : session?.user ? (
        <>
          <div className="flex items-center gap-2.5">
            <Avatar className="size-9 shrink-0">
              <AvatarFallback>
                {getInitials(session.user.name, session.user.email)}
              </AvatarFallback>
              <AvatarImage alt="" src={session.user.image ?? "https://github.com/shadcn.png"} />
            </Avatar>
          </div>
          <Button
            disabled={signingOut}
            onClick={handleSignOut}
            variant="outline"
            size="lg"
            className="border-ink-300"
          >
            <LogOut aria-hidden="true" className="size-4" />
            {signingOut ? "Logging out…" : "Logout"}
          </Button>
        </>
      ) : (
        <>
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
        </>
      )}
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
