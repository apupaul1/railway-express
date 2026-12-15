import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft, Check } from "lucide-react"

import { JourneyScene } from "@/components/auth/journey-scene"
import { BrandMark } from "@/components/shared/brand-mark"
import { authAssurances } from "@/data/auth"

export default function AuthLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <div className="grid min-h-svh bg-white lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-brand-900 lg:sticky lg:top-0 lg:flex lg:h-svh lg:self-start">
        <JourneyScene />
        <div className="absolute inset-0 bg-linear-to-b from-brand-900/55 via-brand-900/12 via-30% to-brand-900/97" />

        <div className="relative flex flex-1 flex-col px-10 pt-8 pb-10 xl:px-14 xl:pb-14">
          <Link
            className="inline-flex w-fit items-center gap-2.5 rounded-md text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70"
            href="/"
          >
            <BrandMark className="size-8" tone="light" />
            <span className="font-sans text-lg font-medium">RailBondhu</span>
          </Link>

          <div className="mt-auto max-w-97.5 pb-12">
            <h2 className="text-4xl leading-none font-medium tracking-tight text-white">
              The seat you pay for is the seat you get.
            </h2>
            <ul className="mt-8 grid gap-4">
              {authAssurances.map((item) => (
                <li
                  className="flex items-start gap-3 text-sm leading-6 text-white/85"
                  key={item}
                >
                  <Check
                    aria-hidden="true"
                    className="mt-1 size-4 shrink-0 text-brand-200"
                    strokeWidth={2.2}
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-white/20 pt-6">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-white">Dhaka</span>
              <span className="relative h-px flex-1 bg-white/30">
                <span className="absolute top-1/2 left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-200" />
              </span>
              <span className="text-sm font-medium text-white">Sylhet</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-white/70">
              Every seat is assigned once. It is never sold twice.
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-h-svh flex-col">
        <header className="flex items-center px-6 py-6 lg:px-10 lg:py-8">
          <Link
            aria-label="RailBondhu home"
            className="inline-flex items-center gap-2 rounded-md text-ink-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-300 lg:hidden"
            href="/"
          >
            <BrandMark className="size-7" />
            <span className="text-lg font-medium">RailBondhu</span>
          </Link>
          <Link
            className="ml-auto inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-ink-600 transition-colors hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-300"
            href="/"
          >
            <ArrowLeft
              aria-hidden="true"
              className="size-4"
              strokeWidth={1.8}
            />
            Back to home
          </Link>
        </header>

        <main className="flex flex-1 flex-col justify-center px-6 pt-2 pb-8 sm:px-10 lg:px-16">
          <div className="mx-auto w-full max-w-130">{children}</div>
        </main>
      </div>
    </div>
  )
}
