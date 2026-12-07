import { ArrowRight, Minus, Plus } from "lucide-react"

import { Container } from "@/components/home/container"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { faqs } from "@/data/home"

export function FaqSection() {
  return (
    <section className="bg-white py-16 lg:py-24" id="faq">
      <Container className="grid gap-10 xl:flex xl:items-start xl:justify-between xl:gap-20">
        <div className="xl:w-100">
          <p className="text-xs leading-4 font-medium tracking-widest text-brand-700 uppercase">
            Help centre
          </p>
          <h2 className="mt-3 text-4xl leading-none font-medium tracking-tight text-ink-900 lg:text-5xl lg:leading-13">
            Frequently asked questions
          </h2>
          <p className="mt-6 max-w-100 text-base leading-7 text-ink-600 lg:text-lg">
            Can&apos;t find an answer? Your booking details and PNR are always
            in My bookings.
          </p>
          <a
            className="mt-7 inline-flex items-center gap-2 text-sm leading-5 font-medium text-brand-700"
            href="/my-bookings"
          >
            Go to My bookings
            <ArrowRight
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.8}
            />
          </a>
        </div>

        <Accordion
          className="w-full xl:w-180"
          defaultValue={[faqs[0].question]}
          multiple={false}
        >
          {faqs.map((faq) => (
            <AccordionItem
              className="border-b border-ink-200"
              key={faq.question}
              value={faq.question}
            >
              <AccordionTrigger
                className="group/accordion-trigger items-start gap-6 rounded-none border-0 px-0 pt-6 pb-6 text-lg leading-6 font-medium text-ink-900 hover:no-underline aria-expanded:pb-0"
                hideIcon
              >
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
              <AccordionContent className="pt-3 pb-6 text-base leading-6 text-ink-600">
                <p className="max-w-168">{faq.answer}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Container>
    </section>
  )
}
