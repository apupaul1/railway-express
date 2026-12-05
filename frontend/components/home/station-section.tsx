import Image from "next/image"
import { ArrowRight, ChevronRight } from "lucide-react"

import { Container } from "@/components/home/container"

const departures = [
  {
    time: "06:15",
    train: "Parjotak Express",
    destination: "to Cox's Bazar",
    seats: "212 seats",
    tone: "available" as const,
  },
  {
    time: "06:40",
    train: "Parabat Express",
    destination: "to Sylhet",
    seats: "88 seats",
    tone: "available" as const,
  },
  {
    time: "07:00",
    train: "Sonar Bangla Express",
    destination: "to Chattogram",
    seats: "9 left",
    tone: "limited" as const,
  },
  {
    time: "14:45",
    train: "Silk City Express",
    destination: "to Rajshahi",
    seats: "140 seats",
    tone: "available" as const,
  },
  {
    time: "16:30",
    train: "Subarna Express",
    destination: "to Chattogram",
    seats: "Sold out",
    tone: "soldout" as const,
  },
  {
    time: "22:30",
    train: "Cox's Bazar Express",
    destination: "to Cox's Bazar",
    seats: "42 seats",
    tone: "available" as const,
  },
]

const filters = [
  { label: "All", count: 6, active: true },
  { label: "Chattogram", count: 2 },
  { label: "Cox's Bazar", count: 2 },
  { label: "Sylhet", count: 1 },
  { label: "Rajshahi", count: 1 },
]

const boardingNotes = [
  {
    title: "Arrive 30 minutes early",
    body: "Leave time for traffic and the entrance check.",
  },
  {
    title: "Bring ID for every passenger",
    body: "Names on the ticket are matched to an NID, passport or birth certificate.",
  },
  {
    title: "Find your coach",
    body: "Your ticket shows the coach letter (KA, KHA, GA) and seat. Coach plates are on each carriage.",
  },
  {
    title: "Boarding at the Airport?",
    body: "Many trains also stop at Dhaka Airport (Biman Bandar). Your ticket names your boarding station.",
  },
]

function DeparturesBoard() {
  return (
    <div className="min-w-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-medium leading-7 text-ink-900">
            Departures from Kamalapur
          </h3>
          <p className="mt-1 flex items-center gap-2 text-sm leading-5 text-ink-600">
            <span className="size-2 shrink-0 rounded-full bg-success-600" />
            Wed, 18 Nov · updated 2 min ago
          </p>
        </div>
        <a
          className="mt-1 inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium leading-4 text-brand-700"
          href="#popular-routes"
        >
          Full timetable
          <ArrowRight aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
        </a>
      </div>

      <div className="mt-4 flex gap-6 overflow-x-auto border-b border-ink-200">
        {filters.map((filter) => (
          <span
            className={
              filter.active
                ? "-mb-px flex shrink-0 items-baseline gap-1.5 border-b-2 border-brand-700 pb-[11px] text-[15px] font-medium leading-5 text-ink-900"
                : "flex shrink-0 items-baseline gap-1.5 pb-3 text-[15px] leading-5 text-ink-600"
            }
            key={filter.label}
          >
            {filter.label}
            <span
              className={
                filter.active
                  ? "text-[13px] leading-4 text-brand-700"
                  : "text-[13px] leading-4 text-ink-400"
              }
            >
              {filter.count}
            </span>
          </span>
        ))}
      </div>

      <div>
        {departures.map((departure) => (
          <div
            className="grid grid-cols-[52px_minmax(0,1fr)_auto_18px] items-center gap-2 border-b border-ink-200 px-2 py-[13px] sm:grid-cols-[68px_minmax(0,1fr)_200px_18px] sm:gap-0 sm:px-3"
            key={departure.time}
          >
            <span className="text-xl font-medium leading-7 text-ink-900">
              {departure.time}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-medium leading-5 text-ink-900">
                {departure.train}
              </span>
              <span className="block truncate text-sm leading-5 text-ink-600">
                {departure.destination}
              </span>
            </span>
            <span className="flex items-center gap-1.5 whitespace-nowrap text-sm leading-5 text-ink-600">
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
              className="size-[18px] text-ink-900"
              strokeWidth={1.6}
            />
          </div>
        ))}
      </div>

      <p className="mt-4 text-[13px] leading-5 text-ink-500">
        Sample schedule for layout. Times and seats come from the live trips
        API.
      </p>
    </div>
  )
}

export function StationSection() {
  return (
    <section className="border-t border-ink-200 bg-white py-16 lg:pb-[88px] lg:pt-[89px]">
      <Container>
        <div className="flex flex-col gap-6 lg:flex-row lg:justify-between lg:gap-12">
          <h2 className="max-w-[560px] text-[34px] font-medium leading-[1.08] tracking-[-0.03em] text-ink-900 sm:text-[40px] lg:text-[48px] lg:leading-[52px]">
            Kamalapur, right now.
          </h2>
          <p className="max-w-[460px] text-base leading-7 tracking-[-0.01em] text-ink-600 lg:text-lg">
            Most intercity trains from Dhaka leave from Kamalapur Railway
            Station. See what is departing today, then pick your seat.
          </p>
        </div>

        <div className="mt-10 grid gap-10 xl:mt-14 xl:grid-cols-[520px_600px] xl:justify-between xl:gap-20">
          <figure>
            <div className="relative h-[320px] overflow-hidden bg-ink-100 sm:h-[420px] lg:h-[600px]">
              <Image
                alt="Kamalapur Railway Station in Dhaka with its white concrete arches"
                className="object-cover"
                fill
                sizes="(min-width: 1024px) 520px, 100vw"
                src="/images/kamalapur-station.jpg"
              />
            </div>
            <figcaption className="mt-4">
              <span className="block text-[15px] font-medium leading-5 text-ink-900">
                Kamalapur Railway Station, Dhaka
              </span>
              <span className="mt-0.5 block font-bengali text-[13px] leading-5 text-ink-600">
                কমলাপুর রেলওয়ে স্টেশন
              </span>
              <span className="mt-0.5 block text-sm leading-5 text-ink-600">
                Opened in 1969, designed by Daniel Dunham and Robert Boughey.
              </span>
            </figcaption>
          </figure>

          <DeparturesBoard />
        </div>

        <div className="mt-14 grid gap-8 sm:grid-cols-2 xl:mt-[56px] xl:grid-cols-[200px_repeat(4,218px)] xl:gap-x-8 xl:gap-y-0">
          <div className="border-t border-ink-900 pt-5">
            <h3 className="text-[17px] font-medium leading-6 tracking-[-0.02em] text-ink-900">
              Before you board
            </h3>
          </div>
          {boardingNotes.map((note) => (
            <div
              className="border-t border-ink-200 pt-5 xl:border-t-0 xl:pt-[21px]"
              key={note.title}
            >
              <h3 className="text-[15px] font-medium leading-5 text-ink-900">
                {note.title}
              </h3>
              <p className="mt-1.5 text-sm leading-5 text-ink-600">{note.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}
