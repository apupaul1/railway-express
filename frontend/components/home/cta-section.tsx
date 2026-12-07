import Image from "next/image"
import { ArrowRight } from "lucide-react"

import { Container } from "@/components/home/container"
import { Button } from "@/components/ui/button"

export function CtaSection() {
  return (
    <section className="overflow-hidden bg-white py-16 lg:py-16">
      <Container>
        <div className="relative lg:h-121 lg:pt-4.25">
          <div className="relative h-75 w-full overflow-hidden bg-ink-100 sm:h-95 lg:absolute lg:top-0 lg:right-0 lg:h-150 lg:w-205">
            <Image
              alt="Subarna Express arriving at a platform with passengers waiting"
              className="object-cover"
              fill
              sizes="(min-width: 1024px) 820px, 100vw"
              src="/images/subarna-express.jpg"
            />
          </div>

          <div className="relative z-10 mx-4 -mt-16 border border-ink-200 bg-white p-6 shadow-2xl sm:mx-8 sm:p-8 lg:mx-0 lg:mt-0 lg:min-h-112.75 lg:w-115 lg:p-10.25 lg:pb-10.25 lg:shadow-none">
            <p className="text-xs leading-4 font-medium text-brand-700">
              Book your next trip
            </p>
            <h2 className="mt-5 text-4xl leading-none font-medium tracking-tight text-balance text-ink-900 lg:text-5xl lg:leading-13">
              Skip the queue at the counter.
            </h2>
            <p className="mt-5 text-base leading-6 text-ink-600">
              See live seats in every class, pay through SSLCommerz and get your
              PNR in minutes.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button
                className="h-13 w-42.5 justify-between gap-2 rounded-xl px-4 text-sm hover:bg-brand-800"
                type="button"
              >
                Search trains
                <ArrowRight
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.8}
                />
              </Button>
              <Button
                className="h-auto gap-1.5 rounded-none px-0 text-sm leading-5 font-medium text-brand-700 hover:bg-transparent hover:text-brand-800"
                type="button"
                variant="ghost"
              >
                Ask RailBondhu AI
                <ArrowRight
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.8}
                />
              </Button>
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-ink-200 pt-5 pb-5">
              <span className="text-xl leading-7 font-medium tracking-tight text-ink-900">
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
