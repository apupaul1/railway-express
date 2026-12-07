import type {
  BoardingNote,
  BookingField,
  Departure,
  DepartureFilter,
  Faq,
  PaymentBrand,
  PaymentRow,
  Route,
} from "@/types/home"

export const bookingFields: BookingField[] = [
  {
    label: "Journey date",
    value: "Wed, 18 Nov",
    hint: "Wednesday",
  },
  {
    label: "Passengers",
    value: "1 passenger",
    hint: "Up to 4",
  },
  {
    label: "Class",
    value: "Any class",
    hint: "Shovan Chair to AC Berth",
  },
]

export const departures: Departure[] = [
  {
    time: "06:15",
    train: "Parjotak Express",
    destination: "to Cox's Bazar",
    seats: "212 seats",
    tone: "available",
    group: "coxs-bazar",
  },
  {
    time: "06:40",
    train: "Parabat Express",
    destination: "to Sylhet",
    seats: "88 seats",
    tone: "available",
    group: "sylhet",
  },
  {
    time: "07:00",
    train: "Sonar Bangla Express",
    destination: "to Chattogram",
    seats: "9 left",
    tone: "limited",
    group: "chattogram",
  },
  {
    time: "14:45",
    train: "Silk City Express",
    destination: "to Rajshahi",
    seats: "140 seats",
    tone: "available",
    group: "rajshahi",
  },
  {
    time: "16:30",
    train: "Subarna Express",
    destination: "to Chattogram",
    seats: "Sold out",
    tone: "soldout",
    group: "chattogram",
  },
  {
    time: "22:30",
    train: "Cox's Bazar Express",
    destination: "to Cox's Bazar",
    seats: "42 seats",
    tone: "available",
    group: "coxs-bazar",
  },
]

export const departureFilters: DepartureFilter[] = [
  { key: "all", label: "All", count: 6 },
  { key: "chattogram", label: "Chattogram", count: 2 },
  { key: "coxs-bazar", label: "Cox's Bazar", count: 2 },
  { key: "sylhet", label: "Sylhet", count: 1 },
  { key: "rajshahi", label: "Rajshahi", count: 1 },
]

export const boardingNotes: BoardingNote[] = [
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

export const routes: Route[] = [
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

export const paymentRows: PaymentRow[] = [
  {
    title: "Mobile banking",
    hint: "Pay from your wallet",
    brands: [
      { brand: "bkash", size: "h-8 w-17.5 lg:h-10 lg:w-21.75" },
      { brand: "nagad", size: "h-7 w-19.5 lg:h-8 lg:w-22.75" },
      { brand: "rocket", size: "h-9 w-14.5 lg:h-11 lg:w-17.5" },
    ],
  },
  {
    title: "Cards",
    hint: "Visa, Mastercard, Amex",
    brands: [
      { brand: "visa", size: "h-5 w-15 lg:h-5.5 lg:w-16.75" },
      { brand: "mastercard", size: "h-7 w-12 lg:h-9 lg:w-15" },
      { brand: "amex", size: "h-7 w-11 lg:h-9 lg:w-13" },
    ],
  },
]

export const faqs: Faq[] = [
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

export const paymentBrands: PaymentBrand[] = [
  "bkash",
  "nagad",
  "rocket",
  "visa",
  "mastercard",
  "amex",
  "netbanking",
]
