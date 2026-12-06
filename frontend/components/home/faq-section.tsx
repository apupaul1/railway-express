import { ArrowRight, Minus, Plus } from "lucide-react"

import { Container } from "@/components/home/container"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

const faqs = [
  {
    question: "Is my seat guaranteed once I pay?",
    answer:
      "Yes. Seats are held for you the moment you continue to payment, and we never sell more seats than a class has. If payment fails or you cancel, the seats are released for others.",
  },
  {
    question: "What is a PNR?",
    answer:
      "Your PNR is the six-character reference created when a booking is confirmed. It links your ticket, passengers and payment.",
  },
  {
    question: "Which payment methods are supported?",
    answer:
      "bKash, Nagad, Rocket, Visa, Mastercard, AMEX and most Bangladeshi bank accounts through SSLCommerz.",
  },
  {
    question: "How many seats can I book at once?",
    answer:
      "Up to 4 passengers per booking. Book again for the same train if you need more seats.",
  },
  {
    question: "Can I pick my coach and seat number?",
    answer:
      "Seats are assigned automatically when you book, so the seat is held atomically. Your coach and seat number appear on the ticket.",
  },
  {
    question: "How can I get real-time help?",
    answer:
      "RailBondhu AI is available 24/7. For booking-specific help, open My bookings or contact the help centre.",
  },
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

        <Accordion
          className="w-full"
          defaultValue={[faqs[0].question]}
          multiple={false}
        >
          {faqs.map((faq) => (
            <AccordionItem
              className="border-b border-ink-200"
              key={faq.question}
              value={faq.question}
            >
              <AccordionTrigger className="group/accordion-trigger items-start gap-6 rounded-none border-0 px-0 pb-6 pt-6 text-[17px] font-medium leading-6 text-ink-900 hover:no-underline aria-expanded:pb-0 [&_[data-slot=accordion-trigger-icon]]:hidden">
                {faq.question}
                <span className="shrink-0 text-ink-900">
                  <Plus
                    aria-hidden="true"
                    className="size-6 group-aria-expanded/accordion-trigger:hidden"
                    strokeWidth={1.5}
                  />
                  <Minus
                    aria-hidden="true"
                    className="hidden size-6 group-aria-expanded/accordion-trigger:block"
                    strokeWidth={1.5}
                  />
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-6 pt-3 text-base leading-6 text-ink-600">
                <p className="max-w-[672px]">{faq.answer}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Container>
    </section>
  )
}
