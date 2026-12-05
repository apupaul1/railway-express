import Image from "next/image"
import { ArrowRight } from "lucide-react"

import { Container } from "@/components/home/container"
import { cn } from "@/lib/utils"

type Route = {
  title: string
  bangla: string
  meta: string
  image: string
  alt: string
}

const routes: Route[] = [
  {
    title: "Dhaka → Chattogram",
    bangla: "ঢাকা → চট্টগ্রাম",
    meta: "Subarna, Sonar Bangla · from 5h 10m",
    image: "/images/route-chattogram.jpg",
    alt: "A blue and yellow Bangladesh Railway locomotive pulling carriages",
  },
  {
    title: "Dhaka → Cox's Bazar",
    bangla: "ঢাকা → কক্সবাজার",
    meta: "Overnight to the sea · 8h 50m",
    image: "/images/route-coxs-bazar.jpg",
    alt: "Glass and steel frontage of a modern railway station",
  },
  {
    title: "Dhaka → Sylhet",
    bangla: "ঢাকা → সিলেট",
    meta: "Through tea country · 6h 40m",
    image: "/images/route-sylhet.jpg",
    alt: "A passenger looking out of a train window at green countryside",
  },
  {
    title: "Dhaka → Rajshahi",
    bangla: "ঢাকা → রাজশাহী",
    meta: "Silk City Express · 6h 15m",
    image: "/images/route-rajshahi.jpg",
    alt: "Passengers walking along a tree-lined station platform",
  },
]

function RouteTile({ route, className }: { route: Route; className?: string }) {
  return (
    <article
      className={cn(
        "group relative isolate min-h-[220px] overflow-hidden rounded-xl bg-ink-100",
        className
      )}
    >
      <Image
        alt={route.alt}
        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        src={route.image}
      />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(17,17,17,0)_0%,rgba(17,17,17,0)_40%,rgba(17,17,17,0.68)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 p-5 text-white lg:p-7 lg:pb-5">
        <h3 className="text-[26px] font-medium leading-[1.08] tracking-[-0.03em] lg:text-[28px]">
          {route.title}
        </h3>
        <p className="mt-1 font-bengali text-[13px] leading-[17px] text-ink-300">
          {route.bangla}
        </p>
        <p className="mt-1 text-sm leading-[18px] text-ink-300">{route.meta}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium leading-[18px]">
          See trains
          <ArrowRight aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
        </span>
      </div>
    </article>
  )
}

export function RoutesSection() {
  return (
    <section className="bg-white py-16 lg:py-20" id="popular-routes">
      <Container>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between lg:min-h-[132px] lg:items-start">
          <div>
            <p className="text-xs font-medium uppercase leading-4 tracking-[0.12em] text-brand-700">
              Popular routes
            </p>
            <h2 className="mt-3 text-balance text-[34px] font-medium leading-[1.08] tracking-[-0.03em] text-ink-900 sm:text-[40px] lg:text-[48px] lg:leading-[52px]">
              Where are you heading today?
            </h2>
          </div>
          <a
            className="inline-flex shrink-0 items-center gap-2 pb-1.5 text-[15px] font-medium leading-5 text-brand-700 underline decoration-1 underline-offset-4 lg:self-end lg:pb-0"
            href="#popular-routes"
          >
            All routes
            <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </a>
        </div>

        <div className="mt-10 grid gap-6 lg:mt-12 lg:grid-cols-2">
          <RouteTile className="h-[360px] lg:h-[600px]" route={routes[0]} />

          <div className="grid gap-6">
            <RouteTile className="h-[260px] lg:h-[288px]" route={routes[1]} />
            <div className="grid grid-cols-2 gap-6">
              <RouteTile className="h-[220px] lg:h-[288px]" route={routes[2]} />
              <RouteTile className="h-[220px] lg:h-[288px]" route={routes[3]} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
