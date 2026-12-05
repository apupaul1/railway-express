import Image from "next/image"
import { ArrowLeftRight, ArrowRight, Check } from "lucide-react"

import { Container } from "@/components/home/container"
import { PaymentLogo } from "@/components/home/payment-mark"

const bookingFields = [
  {
    label: "Journey date",
    value: "Wed, 18 Nov",
    hint: "Wednesday",
  },
  {
    label: "Passengers",
    value: "1 passenger",
    hint: "Up to 4",
  },
  {
    label: "Class",
    value: "Any class",
    hint: "Shovan Chair to AC Berth",
  },
]

export function HomeHero() {
  return (
    <section className="relative isolate">
      <div className="absolute inset-0 overflow-hidden bg-ink-900">
        <Image
          alt="View from a train window toward green hills and a waterfall"
          className="object-cover"
          fill
          priority
          sizes="100vw"
          src="/images/hero-train-window.jpg"
        />
        <div className="absolute inset-0 bg-black/30" />
      </div>

      <Container className="relative pb-10 pt-20 sm:pt-24 lg:pb-16 lg:pt-[136px]">
        <div className="mx-auto max-w-[680px] text-center text-white">
          <h1 className="text-balance text-[38px] font-medium leading-[1.08] tracking-[-0.03em] sm:text-[48px] lg:text-[60px] lg:leading-[64px]">
            Book your Bangladesh train seat in minutes.
          </h1>
          <p className="mx-auto mt-4 max-w-[460px] text-pretty text-base leading-7 tracking-[-0.01em] text-white sm:text-lg">
            Compare intercity trains, see live seats in every class and pay
            securely. No queues at the counter.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-4 gap-y-3 sm:mt-10">
            <span className="text-[13px] font-medium leading-4">Pay with</span>
            <span className="flex items-center gap-1">
              {(
                ["bkash", "nagad", "rocket", "visa", "mastercard"] as const
              ).map((brand) => (
                <PaymentLogo key={brand} brand={brand} />
              ))}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-7 gap-y-2">
            <span className="inline-flex items-center gap-2 text-[13px] font-medium leading-4">
              <Check aria-hidden="true" className="size-4" strokeWidth={2.2} />
              No overbooking, ever
            </span>
            <span className="inline-flex items-center gap-2 text-[13px] font-medium leading-4">
              <Check aria-hidden="true" className="size-4" strokeWidth={2.2} />
              Instant PNR on payment
            </span>
          </div>
        </div>

        <div
          className="mt-10 overflow-hidden rounded-[14px] border border-ink-200 bg-white text-ink-900 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] lg:mt-20"
          id="search"
        >
          <div className="flex h-[47px] items-center justify-between gap-4 border-b border-ink-200 px-5 sm:px-6">
            <div className="flex h-full items-stretch gap-7">
              <span className="flex items-center border-b-2 border-brand-700 text-sm font-medium leading-[18px]">
                Book a seat
              </span>
              <span className="flex items-center text-sm font-medium leading-[18px] text-ink-600">
                Find my booking
              </span>
            </div>
            <span className="hidden text-[13px] leading-[17px] text-ink-600 sm:block">
              One-way · up to 4 passengers per booking
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-5 px-5 py-5 sm:px-6 xl:h-[112px] xl:grid-cols-[180px_242px_190px_172px_190px_auto] xl:items-center xl:gap-0 xl:py-0 xl:pl-[25px] xl:pr-[9px]">
            <div className="flex min-w-0 flex-col">
              <span className="text-xs font-medium leading-4 text-ink-500">
                From
              </span>
              <span className="mt-0.5 truncate text-xl font-medium leading-[26px]">
                Dhaka
              </span>
              <span className="text-[13px] leading-[17px] text-ink-600">
                Kamalapur
              </span>
            </div>

            <div className="relative flex min-w-0 flex-col xl:pl-[62px]">
              <button
                aria-label="Swap origin and destination"
                className="absolute -left-[21px] top-1/2 hidden size-[42px] -translate-y-1/2 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-900 xl:flex"
                type="button"
              >
                <ArrowLeftRight className="size-[18px]" strokeWidth={1.8} />
              </button>
              <span className="text-xs font-medium leading-4 text-ink-500">
                To
              </span>
              <span className="mt-0.5 truncate text-xl font-medium leading-[26px]">
                Sylhet
              </span>
              <span className="font-bengali text-[13px] leading-[17px] text-ink-600">
                সিলেট
              </span>
            </div>

            {bookingFields.map((field) => (
              <div
                key={field.label}
                className="flex min-w-0 flex-col xl:border-l xl:border-ink-200 xl:pl-5"
              >
                <span className="text-xs font-medium leading-4 text-ink-500">
                  {field.label}
                </span>
                <span className="mt-0.5 truncate text-xl font-medium leading-[26px]">
                  {field.value}
                </span>
                <span className="truncate text-[13px] leading-[17px] text-ink-600">
                  {field.hint}
                </span>
              </div>
            ))}

            <button
              className="col-span-2 mt-1 inline-flex h-12 items-center justify-between gap-3 rounded-[10px] bg-brand-700 px-5 text-base font-medium text-white transition-colors hover:bg-brand-800 xl:col-span-1 xl:ml-auto xl:mt-0 xl:h-[72px] xl:w-[171px] xl:gap-0"
              type="button"
            >
              <span className="whitespace-nowrap">Search trains</span>
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </Container>
    </section>
  )
}
