"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { LogOut, Menu } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { getInitials, signOut } from "@/lib/auth-actions"
import { useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { NavigationLink } from "@/types/navigation"

export function MobileNav({ links }: { links: NavigationLink[] }) {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    if (signingOut) {
      return
    }
    setSigningOut(true)
    const signedOut = await signOut(router)
    setSigningOut(false)
    if (signedOut) {
      setOpen(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            aria-label="Toggle navigation menu"
            className="size-11 rounded-lg border-ink-200 text-ink-900 lg:hidden"
            size="icon-lg"
            variant="outline"
          />
        }
      >
        <Menu aria-hidden="true" className="size-5.5" strokeWidth={2} />
      </SheetTrigger>
      <SheetContent className="w-4/5 max-w-80 gap-0 bg-white p-0" side="right">
        <SheetHeader className="sr-only">
          <SheetTitle>Navigation</SheetTitle>
        </SheetHeader>
        <div className="p-4">
          <nav aria-label="Mobile navigation" className="grid gap-1">
            {links.map(({ href, label }) => (
              <Link
                key={label}
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "h-auto justify-start rounded-lg px-3 py-3 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                )}
                href={href}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            ))}
          </nav>

          {isPending ? null : session?.user ? (
            <div className="mt-2 grid gap-3 border-t border-ink-200 pt-4">
              <div className="flex items-center gap-3 px-1">
                <Avatar className="size-10 shrink-0">
                  <AvatarFallback>
                    {getInitials(session.user.name, session.user.email)}
                  </AvatarFallback>
                  <AvatarImage alt="" src={session.user.image ?? undefined} />
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-900">
                    {session.user.name?.trim() || session.user.email}
                  </p>
                  {session.user.name?.trim() ? (
                    <p className="truncate text-xs text-ink-500">
                      {session.user.email}
                    </p>
                  ) : null}
                </div>
              </div>
              <Button
                className="h-11 rounded-lg border-ink-300 bg-white text-sm font-medium text-ink-900 hover:bg-ink-50"
                disabled={signingOut}
                onClick={handleSignOut}
                variant="outline"
              >
                <LogOut aria-hidden="true" className="size-4" />
                {signingOut ? "Logging out…" : "Log out"}
              </Button>
            </div>
          ) : (
            <div className="mt-2 grid grid-cols-2 gap-3 border-t border-ink-200 pt-4">
              <Link
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "h-11 rounded-lg text-sm font-medium text-ink-900 hover:bg-ink-50"
                )}
                href="/sign-in"
                onClick={() => setOpen(false)}
              >
                Log in
              </Link>
              <Link
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-11 min-w-21.75 border-ink-300 bg-white text-sm font-medium text-ink-900 hover:bg-ink-50"
                )}
                href="/sign-up"
                onClick={() => setOpen(false)}
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
