import { Lock } from "lucide-react"

import { Container } from "@/components/home/container"
import {
  PaymentMark,
  type PaymentBrand,
} from "@/components/home/payment-mark"

type PaymentRow = {
  title: string
  hint: string
  brands: { brand: PaymentBrand; size: string }[]
}

const paymentRows: PaymentRow[] = [
  {
    title: "Mobile banking",
    hint: "Pay from your wallet",
    brands: [
      { brand: "bkash", size: "h-8 w-[70px] lg:h-10 lg:w-[87px]" },
      { brand: "nagad", size: "h-7 w-[78px] lg:h-8 lg:w-[91px]" },
      { brand: "rocket", size: "h-9 w-[58px] lg:h-11 lg:w-[70px]" },
    ],
  },
  {
    title: "Cards",
    hint: "Visa, Mastercard, Amex",
    brands: [
      { brand: "visa", size: "h-5 w-[60px] lg:h-[22px] lg:w-[67px]" },
      { brand: "mastercard", size: "h-7 w-[48px] lg:h-9 lg:w-[60px]" },
      { brand: "amex", size: "h-7 w-[44px] lg:h-9 lg:w-[52px]" },
    ],
  },
]

function PaymentRow({ row }: { row: PaymentRow }) {
  return (
    <div className="grid grid-cols-3 border-t border-ink-200 xl:grid-cols-[150px_178px_178px_178px]">
      <div className="col-span-3 flex flex-col justify-center gap-0.5 border-b border-ink-200 py-4 xl:col-span-1 xl:border-b-0 xl:py-0">
        <span className="text-[15px] font-medium leading-5 text-ink-900">
          {row.title}
        </span>
        <span className="text-sm leading-5 text-ink-600">{row.hint}</span>
      </div>
      {row.brands.map((item, index) => (
        <div
          className={
            (index === 0 ? "" : "border-l ") +
            "flex h-[92px] items-center justify-center border-b border-ink-200 xl:h-[112px]"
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
      <Container className="grid gap-10 xl:grid-cols-[420px_684px] xl:items-start xl:justify-between xl:gap-12">
        <div>
          <h2 className="max-w-[420px] text-[34px] font-medium leading-[1.08] tracking-[-0.03em] text-ink-900 sm:text-[40px] lg:text-[48px] lg:leading-[52px]">
            Pay the way you already pay.
          </h2>
          <p className="mt-5 max-w-[400px] text-base leading-7 tracking-[-0.01em] text-ink-600 lg:text-lg">
            Every payment runs through SSLCommerz and is verified on our server
            before your seat is confirmed. No card details or PINs ever reach
            RailBondhu.
          </p>
          <p className="mt-5 flex w-fit items-center gap-2 text-[13px] font-medium leading-4 text-brand-700">
            <Lock aria-hidden="true" className="size-4" strokeWidth={1.8} />
            Secured by SSLCommerz
          </p>
        </div>

        <div>
          {paymentRows.map((row) => (
            <PaymentRow key={row.title} row={row} />
          ))}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-5">
            <span className="text-[15px] font-medium leading-5 text-ink-900">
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
