"use client"

import * as React from "react"
import Link from "next/link"
import { Menu } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

type NavigationLink = {
  href: string
  label: string
}

export function MobileNav({ links }: { links: NavigationLink[] }) {
  const [open, setOpen] = React.useState(false)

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
        <Menu aria-hidden="true" className="size-[22px]" strokeWidth={2} />
      </SheetTrigger>
      <SheetContent
        className="w-[min(20rem,calc(100vw-2rem))] gap-0 bg-white p-0"
        side="right"
      >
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
                  "h-auto justify-start rounded-lg px-3 py-3 text-[15px] font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                )}
                href={href}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="mt-2 grid grid-cols-2 gap-3 border-t border-ink-200 pt-4">
            <Link
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "h-11 rounded-lg text-[15px] font-medium text-ink-900 hover:bg-ink-50"
              )}
              href="/sign-in"
              onClick={() => setOpen(false)}
            >
              Log in
            </Link>
            <Link
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-11 min-w-[87px] border-ink-300 bg-white text-[15px] font-medium text-ink-900 hover:bg-ink-50"
              )}
              href="/sign-up"
              onClick={() => setOpen(false)}
            >
              Sign up
            </Link>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
