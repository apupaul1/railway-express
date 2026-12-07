import Image from "next/image"
import { ArrowRight } from "lucide-react"

import { Container } from "@/components/home/container"
import { routes } from "@/data/home"
import { cn } from "@/lib/utils"
import type { Route } from "@/types/home"

function RouteTile({ route, className }: { route: Route; className?: string }) {
  return (
    <article
      className={cn(
        "group relative isolate min-h-55 overflow-hidden rounded-xl bg-ink-100",
        className
      )}
    >
      <Image
        alt={route.alt}
        className="object-cover transition-transform duration-500 group-hover:scale-105"
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        src={route.image}
      />
      <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent via-40% to-ink-900/68" />
      <div className="absolute inset-x-0 bottom-0 p-5 text-white lg:p-7 lg:pb-5">
        <h3 className="text-2xl leading-none font-medium tracking-tight lg:text-3xl">
          {route.title}
        </h3>
        <p className="mt-1 font-bengali text-xs leading-4.25 text-ink-300">
          {route.bangla}
        </p>
        <p className="mt-1 text-sm leading-4.5 text-ink-300">{route.meta}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm leading-4.5 font-medium">
          See trains
          <ArrowRight
            aria-hidden="true"
            className="size-4.5"
            strokeWidth={1.8}
          />
        </span>
      </div>
    </article>
  )
}

export function RoutesSection() {
  return (
    <section className="bg-white py-16 lg:py-20" id="popular-routes">
      <Container>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between lg:min-h-33 lg:items-start">
          <div>
            <p className="text-xs leading-4 font-medium tracking-widest text-brand-700 uppercase">
              Popular routes
            </p>
            <h2 className="mt-3 text-4xl leading-none font-medium tracking-tight text-balance text-ink-900 lg:text-5xl lg:leading-13">
              Where are you heading today?
            </h2>
          </div>
          <a
            className="inline-flex shrink-0 items-center gap-2 pb-1.5 text-sm leading-5 font-medium text-brand-700 underline decoration-1 underline-offset-4 lg:self-end lg:pb-0"
            href="#popular-routes"
          >
            All routes
            <ArrowRight
              aria-hidden="true"
              className="size-4"
              strokeWidth={1.8}
            />
          </a>
        </div>

        <div className="mt-10 grid gap-6 lg:mt-12 lg:grid-cols-2">
          <RouteTile className="h-90 lg:h-150" route={routes[0]} />

          <div className="grid gap-6">
            <RouteTile className="h-65 lg:h-72" route={routes[1]} />
            <div className="grid grid-cols-2 gap-6">
              <RouteTile className="h-55 lg:h-72" route={routes[2]} />
              <RouteTile className="h-55 lg:h-72" route={routes[3]} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
