import type { Metadata } from "next"

import { SiteHeader } from "@/components/shared/site-header"
import { HomeHero } from "@/components/home/home-hero"
import { FeaturesSection } from "@/components/home/features-section"
import { RoutesSection } from "@/components/home/routes-section"
import { StationSection } from "@/components/home/station-section"
import { PaymentsSection } from "@/components/home/payments-section"
import { FaqSection } from "@/components/home/faq-section"
import { CtaSection } from "@/components/home/cta-section"
import { SiteFooter } from "@/components/home/site-footer"

export const metadata: Metadata = {
  title: "Book Bangladesh train seats — RailBondhu",
  description:
    "Compare intercity trains, see live seats in every class and pay securely.",
}

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main>
        <HomeHero />
        <FeaturesSection />
        <RoutesSection />
        <StationSection />
        <PaymentsSection />
        <FaqSection />
        <CtaSection />
      </main>
      <SiteFooter />
    </>
  )
}
