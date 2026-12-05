import Image from "next/image"
import { ArrowRight } from "lucide-react"

import { Container } from "@/components/home/container"

export function CtaSection() {
  return (
    <section className="overflow-hidden bg-white py-16 lg:py-16">
      <Container>
        <div className="relative lg:h-[484px] lg:pt-[17px]">
          <div className="relative h-[300px] w-full overflow-hidden bg-ink-100 sm:h-[380px] lg:absolute lg:right-0 lg:top-0 lg:h-[600px] lg:w-[820px]">
            <Image
              alt="Subarna Express arriving at a platform with passengers waiting"
              className="object-cover"
              fill
              sizes="(min-width: 1024px) 820px, 100vw"
              src="/images/subarna-express.jpg"
            />
          </div>

          <div className="relative z-10 mx-4 -mt-16 border border-ink-200 bg-white p-6 shadow-[0_24px_60px_-30px_rgba(17,17,17,0.35)] sm:mx-8 sm:p-8 lg:mx-0 lg:mt-0 lg:min-h-[451px] lg:w-[460px] lg:p-[41px] lg:pb-[41px] lg:shadow-none">
            <p className="text-[13px] font-medium leading-4 text-brand-700">
              Book your next trip
            </p>
            <h2 className="mt-5 text-balance text-[34px] font-medium leading-[1.1] tracking-[-0.03em] text-ink-900 sm:text-[40px] lg:text-[48px] lg:leading-[52px]">
              Skip the queue at the counter.
            </h2>
            <p className="mt-5 text-base leading-6 tracking-[-0.01em] text-ink-600">
              See live seats in every class, pay through SSLCommerz and get your
              PNR in minutes.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button
                className="inline-flex h-[52px] w-[170px] items-center justify-between gap-2 rounded-[10px] bg-brand-700 px-4 text-[15px] font-medium text-white transition-colors hover:bg-brand-800"
                type="button"
              >
                Search trains
                <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </button>
              <button
                className="inline-flex items-center gap-1.5 text-[15px] font-medium leading-5 text-brand-700"
                type="button"
              >
                Ask RailBondhu AI
                <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-ink-200 pb-5 pt-5">
              <span className="text-xl font-medium leading-7 tracking-[-0.02em] text-ink-900">
                From ৳695
              </span>
              <span className="text-sm leading-5 text-ink-600">
                Shovan Chair, Dhaka → Cox&apos;s Bazar
              </span>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
