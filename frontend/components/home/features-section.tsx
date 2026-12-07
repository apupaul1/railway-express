import { Check } from "lucide-react"

import { Container } from "@/components/home/container"
import { PaymentLogo } from "@/components/home/payment-mark"

function SeatLockPreview() {
  return (
    <div className="flex h-16 w-66 items-center gap-2 rounded-xl border border-brand-100 bg-white p-4">
      <span className="grid size-7.5 place-items-center rounded-md bg-ink-100">
        <span className="size-1.5 rounded-full bg-ink-300" />
      </span>
      <span className="grid size-7.5 place-items-center rounded-md bg-ink-100">
        <span className="size-1.5 rounded-full bg-ink-300" />
      </span>
      <span className="grid size-7.5 place-items-center rounded-md bg-brand-700 text-xs leading-none font-semibold text-white">
        23
      </span>
      <span className="ml-1.5 min-w-0">
        <span className="block text-xs leading-4.25 font-semibold text-ink-900">
          CHA-23
        </span>
        <span className="block text-xs leading-3.5 whitespace-nowrap text-ink-600">
          Held for you · 09:42
        </span>
      </span>
    </div>
  )
}

function PaymentPreview() {
  return (
    <div className="flex h-16 w-56.5 items-center gap-2 rounded-xl border border-brand-100 bg-white p-4">
      <PaymentLogo brand="bkash" />
      <PaymentLogo brand="nagad" />
      <PaymentLogo brand="visa" />
      <span className="ml-1 inline-flex items-center gap-1 text-xs leading-4 font-medium whitespace-nowrap text-success-600">
        <Check aria-hidden="true" className="size-3.5" strokeWidth={2.4} />
        Verified
      </span>
    </div>
  )
}

function TicketPreview() {
  return (
    <div className="flex h-16 w-54.5 items-center justify-between gap-4 rounded-xl border border-brand-100 bg-white p-4">
      <span className="min-w-0">
        <span className="block text-xs leading-3.25 font-medium text-brand-700">
          PNR
        </span>
        <span className="block text-xl leading-6.5 font-semibold tracking-widest text-ink-900">
          K7Q2XM
        </span>
      </span>
      <span className="shrink-0 text-xs leading-3.5 text-ink-600">
        Sent by SMS
        <br />
        and email
      </span>
    </div>
  )
}

const promises = [
  {
    preview: <SeatLockPreview />,
    title: "Never overbooked",
    body: "Every seat is reserved atomically, so two people can never buy the last one.",
  },
  {
    preview: <PaymentPreview />,
    title: "Secure payments",
    body: "Card and mobile banking payments go through SSLCommerz and are verified on our server.",
  },
  {
    preview: <TicketPreview />,
    title: "Paperless tickets",
    body: "Your PNR ticket lives in your account. Print it or show it on your phone.",
  },
]

export function FeaturesSection() {
  return (
    <section className="bg-brand-700 text-white" id="how-it-works">
      <Container className="py-16 lg:py-28">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2 className="max-w-160 text-4xl leading-none font-medium tracking-tight text-balance text-brand-50 lg:text-5xl lg:leading-13">
            Built so the seat you pay for is the seat you get.
          </h2>
          <p className="max-w-76.75 text-base leading-7 text-ink-300 lg:pb-0.5 lg:text-right lg:text-lg">
            Three promises behind every booking.
          </p>
        </div>

        <div className="mt-10 grid gap-8 border-t border-brand-300/40 pt-8 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-0 lg:border-t-0 lg:pt-0">
          {promises.map((promise, index) => (
            <div
              key={promise.title}
              className={
                index === 0
                  ? "lg:pr-10"
                  : "lg:border-l lg:border-brand-300/50 lg:pl-10"
              }
            >
              {promise.preview}
              <h3 className="mt-4 text-xl leading-7 font-medium tracking-tight text-brand-50">
                {promise.title}
              </h3>
              <p className="mt-4 max-w-86.5 text-base leading-6 text-ink-300">
                {promise.body}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}
