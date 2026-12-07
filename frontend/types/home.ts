export type BookingField = {
  label: string
  value: string
  hint: string
}

export type DepartureTone = "available" | "limited" | "soldout"

export type Departure = {
  time: string
  train: string
  destination: string
  seats: string
  tone: DepartureTone
  group: string
}

export type DepartureFilter = {
  key: string
  label: string
  count: number
}

export type BoardingNote = {
  title: string
  body: string
}

export type Route = {
  title: string
  bangla: string
  meta: string
  image: string
  alt: string
}

export type PaymentBrand =
  "bkash" | "nagad" | "rocket" | "visa" | "mastercard" | "amex" | "netbanking"

export type PaymentRow = {
  title: string
  hint: string
  brands: { brand: PaymentBrand; size: string }[]
}

export type Faq = {
  question: string
  answer: string
}
