import { Lock } from "lucide-react"

import { Container } from "@/components/home/container"
import { PaymentMark } from "@/components/home/payment-mark"
import { paymentRows } from "@/data/home"
import type { PaymentRow } from "@/types/home"

function PaymentRow({ row }: { row: PaymentRow }) {
  return (
    <div className="grid grid-cols-3 border-t border-ink-200 xl:grid-cols-4">
      <div className="col-span-3 flex flex-col justify-center gap-0.5 border-b border-ink-200 py-4 xl:col-span-1 xl:border-b-0 xl:py-0">
        <span className="text-sm leading-5 font-medium text-ink-900">
          {row.title}
        </span>
        <span className="text-sm leading-5 text-ink-600">{row.hint}</span>
      </div>
      {row.brands.map((item, index) => (
        <div
          className={
            (index === 0 ? "" : "border-l ") +
            "flex h-23 items-center justify-center border-b border-ink-200 xl:h-28"
          }
          key={item.brand}
        >
          <PaymentMark brand={item.brand} className={item.size} />
        </div>
      ))}
    </div>
  )
}

export function PaymentsSection() {
  return (
    <section className="bg-white py-16 lg:py-20">
      <Container className="grid gap-10 xl:grid-cols-5 xl:items-start xl:gap-12">
        <div className="xl:col-span-2">
          <h2 className="max-w-105 text-4xl leading-none font-medium tracking-tight text-ink-900 lg:text-5xl lg:leading-13">
            Pay the way you already pay.
          </h2>
          <p className="mt-5 max-w-100 text-base leading-7 text-ink-600 lg:text-lg">
            Every payment runs through SSLCommerz and is verified on our server
            before your seat is confirmed. No card details or PINs ever reach
            RailBondhu.
          </p>
          <p className="mt-5 flex w-fit items-center gap-2 text-xs leading-4 font-medium text-brand-700">
            <Lock aria-hidden="true" className="size-4" strokeWidth={1.8} />
            Secured by SSLCommerz
          </p>
        </div>

        <div className="xl:col-span-3">
          {paymentRows.map((row) => (
            <PaymentRow key={row.title} row={row} />
          ))}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-5">
            <span className="text-sm leading-5 font-medium text-ink-900">
              Net banking
            </span>
            <span className="text-sm leading-5 text-ink-600">
              from most Bangladeshi banks, on the same secure page.
            </span>
          </div>
        </div>
      </Container>
    </section>
  )
}
