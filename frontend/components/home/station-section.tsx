import Image from "next/image"
import { ArrowRight, ChevronRight } from "lucide-react"

import { Container } from "@/components/home/container"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { boardingNotes, departureFilters, departures } from "@/data/home"
import type { Departure } from "@/types/home"

function DepartureRows({ items }: { items: Departure[] }) {
  return (
    <>
      {items.map((departure) => (
        <div
          className="flex items-center gap-2 border-b border-ink-200 px-2 py-3.25 sm:gap-0 sm:px-3"
          key={departure.time}
        >
          <span className="w-13 shrink-0 text-xl leading-7 font-medium text-ink-900 sm:w-17">
            {departure.time}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm leading-5 font-medium text-ink-900">
              {departure.train}
            </span>
            <span className="block truncate text-sm leading-5 text-ink-600">
              {departure.destination}
            </span>
          </span>
          <span className="flex items-center gap-1.5 text-sm leading-5 whitespace-nowrap text-ink-600 sm:w-50">
            <span
              className={
                departure.tone === "available"
                  ? "size-1.5 shrink-0 rounded-full bg-success-600"
                  : "size-1.5 shrink-0 rounded-full bg-ink-900"
              }
            />
            {departure.seats}
          </span>
          <ChevronRight
            aria-hidden="true"
            className="size-4.5 shrink-0 text-ink-900"
            strokeWidth={1.6}
          />
        </div>
      ))}
    </>
  )
}

function DeparturesBoard() {
  return (
    <div className="min-w-0 xl:w-150">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl leading-7 font-medium text-ink-900">
            Departures from Kamalapur
          </h3>
          <p className="mt-1 flex items-center gap-2 text-sm leading-5 text-ink-600">
            <span className="size-2 shrink-0 rounded-full bg-success-600" />
            Wed, 18 Nov · updated 2 min ago
          </p>
        </div>
        <a
          className="mt-1 inline-flex shrink-0 items-center gap-1.5 text-xs leading-4 font-medium text-brand-700"
          href="#popular-routes"
        >
          Full timetable
          <ArrowRight
            aria-hidden="true"
            className="size-3.5"
            strokeWidth={1.8}
          />
        </a>
      </div>

      <Tabs className="mt-4 min-w-0" defaultValue="all">
        <TabsList
          className="h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b border-ink-200 bg-transparent p-0 group-data-horizontal/tabs:h-auto"
          variant="line"
        >
          {departureFilters.map((filter) => (
            <TabsTrigger
              className="group/trigger h-auto flex-none rounded-none bg-transparent px-0 pb-2.75 text-sm leading-5 font-medium text-ink-600 group-data-horizontal/tabs:h-auto after:bg-brand-700 group-data-horizontal/tabs:after:-bottom-px hover:text-ink-900 data-active:bg-transparent data-active:text-ink-900"
              key={filter.key}
              value={filter.key}
            >
              {filter.label}
              <span className="text-xs leading-4 text-ink-400 group-data-active/trigger:text-brand-700">
                {filter.count}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>

        {departureFilters.map((filter) => (
          <TabsContent
            className="flex-none"
            key={filter.key}
            value={filter.key}
          >
            <DepartureRows
              items={
                filter.key === "all"
                  ? departures
                  : departures.filter(
                      (departure) => departure.group === filter.key
                    )
              }
            />
          </TabsContent>
        ))}
      </Tabs>

      <p className="mt-4 text-xs leading-5 text-ink-500">
        Sample schedule for layout. Times and seats come from the live trips
        API.
      </p>
    </div>
  )
}

export function StationSection() {
  return (
    <section className="border-t border-ink-200 bg-white py-16 lg:pt-22.25 lg:pb-22">
      <Container>
        <div className="flex flex-col gap-6 lg:flex-row lg:justify-between lg:gap-12">
          <h2 className="max-w-140 text-4xl leading-none font-medium tracking-tight text-ink-900 lg:text-5xl lg:leading-13">
            Kamalapur, right now.
          </h2>
          <p className="max-w-115 text-base leading-7 text-ink-600 lg:text-lg">
            Most intercity trains from Dhaka leave from Kamalapur Railway
            Station. See what is departing today, then pick your seat.
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-10 xl:mt-14 xl:flex-row xl:justify-between xl:gap-20">
          <figure className="xl:w-130">
            <div className="relative h-80 overflow-hidden bg-ink-100 sm:h-105 lg:h-150">
              <Image
                alt="Kamalapur Railway Station in Dhaka with its white concrete arches"
                className="object-cover"
                fill
                sizes="(min-width: 1024px) 520px, 100vw"
                src="/images/kamalapur-station.jpg"
              />
            </div>
            <figcaption className="mt-4">
              <span className="block text-sm leading-5 font-medium text-ink-900">
                Kamalapur Railway Station, Dhaka
              </span>
              <span className="mt-0.5 block font-bengali text-xs leading-5 text-ink-600">
                কমলাপুর রেলওয়ে স্টেশন
              </span>
              <span className="mt-0.5 block text-sm leading-5 text-ink-600">
                Opened in 1969, designed by Daniel Dunham and Robert Boughey.
              </span>
            </figcaption>
          </figure>

          <DeparturesBoard />
        </div>

        <div className="mt-14 grid gap-8 sm:grid-cols-2 xl:mt-14 xl:flex xl:gap-x-8 xl:gap-y-0">
          <div className="border-t border-ink-900 pt-5 xl:w-50">
            <h3 className="text-lg leading-6 font-medium tracking-tight text-ink-900">
              Before you board
            </h3>
          </div>
          {boardingNotes.map((note) => (
            <div
              className="border-t border-ink-200 pt-5 xl:w-54.5 xl:border-t-0 xl:pt-5.25"
              key={note.title}
            >
              <h3 className="text-sm leading-5 font-medium text-ink-900">
                {note.title}
              </h3>
              <p className="mt-1.5 text-sm leading-5 text-ink-600">
                {note.body}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}
