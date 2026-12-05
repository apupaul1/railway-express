import { ArrowRight, Minus, Plus } from "lucide-react"

import { Container } from "@/components/home/container"

const faqs = [
  {
    question: "Is my seat guaranteed once I pay?",
    answer:
      "Yes. Seats are held for you the moment you continue to payment, and we never sell more seats than a class has. If payment fails or you cancel, the seats are released for others.",
  },
  { question: "What is a PNR?" },
  { question: "Which payment methods are supported?" },
  { question: "How many seats can I book at once?" },
  { question: "Can I pick my coach and seat number?" },
  { question: "How can I get real-time help?" },
]

export function FaqSection() {
  return (
    <section className="bg-white py-16 lg:py-24" id="faq">
      <Container className="grid gap-10 xl:grid-cols-[400px_720px] xl:items-start xl:justify-between xl:gap-20">
        <div>
          <p className="text-xs font-medium uppercase leading-4 tracking-[0.12em] text-brand-700">
            Help centre
          </p>
          <h2 className="mt-3 text-[34px] font-medium leading-[1.08] tracking-[-0.03em] text-ink-900 sm:text-[40px] lg:text-[48px] lg:leading-[52px]">
            Frequently asked questions
          </h2>
          <p className="mt-6 max-w-[400px] text-base leading-7 tracking-[-0.01em] text-ink-600 lg:text-lg">
            Can&apos;t find an answer? Your booking details and PNR are always
            in My bookings.
          </p>
          <a
            className="mt-7 inline-flex items-center gap-2 text-[15px] font-medium leading-5 text-brand-700"
            href="/my-bookings"
          >
            Go to My bookings
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </a>
        </div>

        <div>
          {faqs.map((faq, index) => {
            const isOpen = index === 0

            return (
              <div className="border-b border-ink-200 py-6" key={faq.question}>
                <div className="flex items-start justify-between gap-6">
                  <h3 className="text-[17px] font-medium leading-6 text-ink-900">
                    {faq.question}
                  </h3>
                  {isOpen ? (
                    <Minus
                      aria-hidden="true"
                      className="mt-0 size-6 shrink-0 text-ink-900"
                      strokeWidth={1.5}
                    />
                  ) : (
                    <Plus
                      aria-hidden="true"
                      className="mt-0 size-6 shrink-0 text-ink-900"
                      strokeWidth={1.5}
                    />
                  )}
                </div>
                {isOpen && faq.answer ? (
                  <p className="mt-3 max-w-[672px] text-base leading-6 text-ink-600">
                    {faq.answer}
                  </p>
                ) : null}
              </div>
            )
          })}
        </div>
      </Container>
    </section>
  )
}
