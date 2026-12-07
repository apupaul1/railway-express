import Image from "next/image"
import { ArrowLeftRight, ArrowRight, Check } from "lucide-react"

import { Container } from "@/components/home/container"
import { PaymentLogo } from "@/components/home/payment-mark"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { bookingFields } from "@/data/home"

const tabsTriggerClassName =
  "h-full flex-none rounded-none border-b-2 border-transparent px-0 text-sm font-medium leading-4.5 text-ink-600 after:hidden hover:text-ink-900 data-active:border-b-brand-700 data-active:bg-transparent data-active:text-ink-900"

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

      <Container className="relative pt-20 pb-10 sm:pt-24 lg:pt-34 lg:pb-16">
        <div className="mx-auto max-w-170 text-center text-white">
          <h1 className="text-4xl leading-none font-medium tracking-tight text-balance sm:text-5xl lg:text-6xl lg:leading-16">
            Book your Bangladesh train seat in minutes.
          </h1>
          <p className="mx-auto mt-4 max-w-115 text-base leading-7 text-pretty text-white sm:text-lg">
            Compare intercity trains, see live seats in every class and pay
            securely. No queues at the counter.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-4 gap-y-3 sm:mt-10">
            <span className="text-xs leading-4 font-medium">Pay with</span>
            <span className="flex items-center gap-1">
              {(
                ["bkash", "nagad", "rocket", "visa", "mastercard"] as const
              ).map((brand) => (
                <PaymentLogo key={brand} brand={brand} />
              ))}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-7 gap-y-2">
            <span className="inline-flex items-center gap-2 text-xs leading-4 font-medium">
              <Check aria-hidden="true" className="size-4" strokeWidth={2.2} />
              No overbooking, ever
            </span>
            <span className="inline-flex items-center gap-2 text-xs leading-4 font-medium">
              <Check aria-hidden="true" className="size-4" strokeWidth={2.2} />
              Instant PNR on payment
            </span>
          </div>
        </div>

        <Tabs
          className="mt-10 gap-0 overflow-hidden rounded-2xl border border-ink-200 bg-white text-ink-900 shadow-2xl lg:mt-20"
          defaultValue="book"
          id="search"
        >
          <div className="flex h-11.75 items-center justify-between gap-4 border-b border-ink-200 px-5 sm:px-6">
            <TabsList
              className="h-full gap-7 rounded-none bg-transparent p-0 group-data-horizontal/tabs:h-full"
              variant="line"
            >
              <TabsTrigger className={tabsTriggerClassName} value="book">
                Book a seat
              </TabsTrigger>
              <TabsTrigger className={tabsTriggerClassName} value="find">
                Find my booking
              </TabsTrigger>
            </TabsList>
            <span className="hidden text-xs leading-4.25 text-ink-600 sm:block">
              One-way · up to 4 passengers per booking
            </span>
          </div>

          <TabsContent
            className="grid flex-none grid-cols-2 gap-x-6 gap-y-5 px-5 py-5 sm:px-6 xl:flex xl:h-28 xl:items-center xl:gap-0 xl:py-0 xl:pr-2.25 xl:pl-6.25"
            value="book"
          >
            <div className="flex min-w-0 flex-col xl:w-45">
              <span className="text-xs leading-4 font-medium text-ink-500">
                From
              </span>
              <span className="mt-0.5 truncate text-xl leading-6.5 font-medium">
                Dhaka
              </span>
              <span className="text-xs leading-4.25 text-ink-600">
                Kamalapur
              </span>
            </div>

            <div className="relative flex min-w-0 flex-col xl:w-60.5 xl:pl-15.5">
              <Button
                aria-label="Swap origin and destination"
                className="absolute top-1/2 -left-5.25 hidden size-10.5 -translate-y-1/2 rounded-full border-ink-300 bg-white text-ink-900 hover:bg-ink-50 xl:inline-flex"
                size="icon-lg"
                type="button"
                variant="outline"
              >
                <ArrowLeftRight className="size-4.5" strokeWidth={1.8} />
              </Button>
              <span className="text-xs leading-4 font-medium text-ink-500">
                To
              </span>
              <span className="mt-0.5 truncate text-xl leading-6.5 font-medium">
                Sylhet
              </span>
              <span className="font-bengali text-xs leading-4.25 text-ink-600">
                সিলেট
              </span>
            </div>

            {bookingFields.map((field) => (
              <div
                key={field.label}
                className="flex min-w-0 flex-col xl:w-47.5 xl:border-l xl:border-ink-200 xl:pl-5"
              >
                <span className="text-xs leading-4 font-medium text-ink-500">
                  {field.label}
                </span>
                <span className="mt-0.5 truncate text-xl leading-6.5 font-medium">
                  {field.value}
                </span>
                <span className="truncate text-xs leading-4.25 text-ink-600">
                  {field.hint}
                </span>
              </div>
            ))}

            <Button
              className="col-span-2 mt-1 h-12 justify-between gap-3 rounded-xl px-5 text-base hover:bg-brand-800 xl:mt-0 xl:ml-auto xl:h-18 xl:w-42.75 xl:gap-0"
              type="button"
            >
              <span className="whitespace-nowrap">Search trains</span>
              <ArrowRight
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.8}
              />
            </Button>
          </TabsContent>

          <TabsContent
            className="flex-none px-5 py-5 sm:px-6 xl:flex xl:h-28 xl:items-center xl:py-0 xl:pr-2.25 xl:pl-6.25"
            value="find"
          >
            <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-center">
              <Input
                aria-label="PNR or booking reference"
                className="h-12 rounded-xl border-ink-300 px-4 text-base placeholder:text-ink-500 focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-200 sm:flex-1 md:text-base"
                placeholder="PNR or booking reference"
              />
              <Input
                aria-label="Mobile number used for the booking"
                className="h-12 rounded-xl border-ink-300 px-4 text-base placeholder:text-ink-500 focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-200 sm:flex-1 md:text-base"
                inputMode="tel"
                placeholder="Mobile number"
              />
              <Button
                className="h-12 justify-between gap-3 rounded-xl px-5 text-base hover:bg-brand-800 xl:w-42.75"
                type="button"
              >
                Find booking
                <ArrowRight
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={1.8}
                />
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </Container>
    </section>
  )
}
