import Link from "next/link"
import { ArrowRight, Lock } from "lucide-react"

import { BrandMark } from "@/components/shared/brand-mark"
import { Container } from "@/components/home/container"
import { PaymentLogo } from "@/components/home/payment-mark"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { paymentBrands } from "@/data/home"
import { footerColumns } from "@/data/navigation"

export function SiteFooter() {
  return (
    <footer className="border-t border-ink-200 bg-white">
      <Container className="pt-14 lg:pt-20.25 lg:pb-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between lg:gap-12">
          <div className="lg:w-105">
            <Link
              aria-label="RailBondhu home"
              className="inline-flex items-center gap-2.5"
              href="/"
            >
              <BrandMark className="size-7" tone="light" />
              <span className="text-xl leading-7 font-medium tracking-tight text-ink-900">
                RailBondhu
              </span>
            </Link>
            <p className="mt-4 max-w-100 text-base leading-6 text-ink-600">
              Book intercity train seats across Bangladesh in a few taps.
              Real-time seat availability, secure payment and an instant PNR
              ticket.
            </p>
          </div>

          <div className="lg:w-115">
            <h2 className="text-lg leading-6 font-medium tracking-tight text-ink-900">
              Eid and holiday rush alerts
            </h2>
            <p className="mt-2 max-w-115 text-sm leading-5 text-ink-600 lg:min-h-10">
              One email when booking opens for the busiest travel days. Nothing
              else.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2 lg:mt-4">
              <label className="sr-only" htmlFor="newsletter-email">
                Email address
              </label>
              <Input
                className="h-12 w-full max-w-70 rounded-lg border-ink-300 bg-white px-4 text-base text-ink-900 placeholder:text-ink-500 focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-200 md:text-base"
                id="newsletter-email"
                placeholder="Email address"
                type="email"
              />
              <Button
                className="h-13 w-29.75 gap-2 rounded-lg px-3 text-base hover:bg-brand-800"
                type="button"
              >
                Subscribe
                <ArrowRight
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.8}
                />
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-8 border-t border-ink-200 pt-10 sm:grid-cols-2 xl:flex xl:gap-x-8 xl:border-t xl:pt-10.25 xl:pb-12">
          {footerColumns.map((column, index) => (
            <nav
              aria-label={column.title}
              className={
                index === 1 ? "xl:w-55 xl:shrink-0" : "xl:w-47.5 xl:shrink-0"
              }
              key={column.title}
            >
              <h3 className="text-xs leading-4 font-medium text-ink-600">
                {column.title}
              </h3>
              <ul className="mt-3 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      className="text-base leading-6 text-ink-900 transition-colors hover:text-brand-700"
                      href={link.href}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="border-t border-ink-200 pt-8 sm:col-span-2 xl:w-70 xl:shrink-0 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-10.25">
            <h3 className="text-xs leading-4 font-medium text-ink-600">
              Support
            </h3>
            <ul className="mt-3 space-y-3">
              <li>
                <Link
                  className="text-base leading-6 text-ink-900 transition-colors hover:text-brand-700"
                  href="/#faq"
                >
                  RailBondhu AI · 24/7
                </Link>
              </li>
              <li>
                <Link
                  className="text-base leading-6 text-ink-900 transition-colors hover:text-brand-700"
                  href="/#faq"
                >
                  Help centre
                </Link>
              </li>
              <li>
                <a
                  className="text-base leading-6 text-ink-900 transition-colors hover:text-brand-700"
                  href="mailto:support@railbondhu.com"
                >
                  support@railbondhu.com
                </a>
              </li>
              <li className="flex flex-wrap gap-x-4 gap-y-1 text-base leading-6 text-ink-600">
                <span className="transition-colors hover:text-brand-700">
                  Facebook
                </span>
                <span className="transition-colors hover:text-brand-700">
                  Instagram
                </span>
                <span className="transition-colors hover:text-brand-700">
                  YouTube
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-ink-200 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs leading-4 font-medium text-ink-600">
              Payments
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {paymentBrands.map((brand) => (
                <PaymentLogo key={brand} brand={brand} />
              ))}
            </div>
          </div>
          <p className="inline-flex items-center gap-2 text-sm leading-5 text-ink-600">
            <Lock aria-hidden="true" className="size-4" strokeWidth={1.8} />
            Processed by SSLCommerz · No overbooking, ever
          </p>
        </div>
      </Container>

      <div className="bg-ink-50">
        <Container className="flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-5 text-ink-600">
            © 2026 RailBondhu. Independent booking platform, not affiliated with
            Bangladesh Railway.
          </p>
          <p className="text-sm leading-5 text-ink-600">
            Photos: Wikimedia Commons contributors (CC BY-SA / CC BY / CC0)
          </p>
        </Container>
      </div>
    </footer>
  )
}
