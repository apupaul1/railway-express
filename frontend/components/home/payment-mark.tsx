import Image from "next/image"

import { cn } from "@/lib/utils"

export type PaymentBrand =
  | "bkash"
  | "nagad"
  | "rocket"
  | "visa"
  | "mastercard"
  | "amex"
  | "netbanking"

const imageMarks: Record<
  "bkash" | "nagad" | "rocket",
  { src: string; alt: string; width: number; height: number }
> = {
  bkash: { src: "/images/pay-bkash.png", alt: "bKash", width: 1875, height: 858 },
  nagad: { src: "/images/pay-nagad.png", alt: "Nagad", width: 1876, height: 658 },
  rocket: { src: "/images/pay-rocket.png", alt: "Rocket", width: 1875, height: 1184 },
}

const markLabels: Record<PaymentBrand, string> = {
  bkash: "bKash",
  nagad: "Nagad",
  rocket: "Rocket",
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  netbanking: "Net banking",
}

export function PaymentMark({
  brand,
  className,
}: {
  brand: PaymentBrand
  className?: string
}) {
  const label = markLabels[brand]

  if (brand === "bkash" || brand === "nagad" || brand === "rocket") {
    const mark = imageMarks[brand]
    return (
      <span className={cn("inline-flex items-center justify-center", className)}>
        <Image
          alt={label}
          className="h-full w-full object-contain"
          height={mark.height}
          src={mark.src}
          width={mark.width}
        />
      </span>
    )
  }

  if (brand === "visa") {
    return (
      <svg
        aria-label={label}
        className={className}
        role="img"
        viewBox="0 0 67 22"
        xmlns="http://www.w3.org/2000/svg"
      >
        <text
          fill="#172B85"
          fontFamily="Geist, ui-sans-serif, system-ui, sans-serif"
          fontSize="21"
          fontStyle="italic"
          fontWeight="800"
          letterSpacing="-1.6"
          textAnchor="middle"
          x="33.5"
          y="18"
        >
          VISA
        </text>
      </svg>
    )
  }

  if (brand === "mastercard") {
    return (
      <svg
        aria-label={label}
        className={className}
        role="img"
        viewBox="0 0 60 36"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="23" cy="18" fill="#EB001B" r="14" />
        <circle cx="37" cy="18" fill="#F79E1B" fillOpacity="0.92" r="14" />
        <path
          d="M30 7.4a13.9 13.9 0 0 0 0 21.2 13.9 13.9 0 0 0 0-21.2Z"
          fill="#FF5F00"
        />
      </svg>
    )
  }

  if (brand === "amex") {
    return (
      <svg
        aria-label={label}
        className={className}
        role="img"
        viewBox="0 0 52 36"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect fill="#1F72CC" height="36" rx="4" width="52" />
        <text
          fill="#FFFFFF"
          fontFamily="Geist, ui-sans-serif, system-ui, sans-serif"
          fontSize="12.5"
          fontWeight="800"
          letterSpacing="0.3"
          textAnchor="middle"
          x="26"
          y="23.4"
        >
          AMEX
        </text>
      </svg>
    )
  }

  return (
    <svg
      aria-label={label}
      className={className}
      fill="none"
      role="img"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M3 10h18M5 10V6.8c0-.5.3-.9.8-1.1l5.4-2.3c.5-.2 1.1-.2 1.6 0l5.4 2.3c.5.2.8.6.8 1.1V10M5 10v8m4-8v8m6-8v8m4-8v8M3 21h18" />
    </svg>
  )
}

const framedMarkSizes: Record<PaymentBrand, string> = {
  bkash: "h-[11px] w-[24px]",
  nagad: "h-[9px] w-[24px]",
  rocket: "h-[13px] w-[21px]",
  visa: "h-[9px] w-[26px]",
  mastercard: "h-[13px] w-[22px]",
  amex: "h-[13px] w-[19px]",
  netbanking: "h-[13px] w-[13px] text-ink-500",
}

export function PaymentLogo({
  brand,
  className,
}: {
  brand: PaymentBrand
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 w-[34px] shrink-0 items-center justify-center rounded-[4px] border border-ink-100 bg-white",
        className
      )}
    >
      <PaymentMark brand={brand} className={framedMarkSizes[brand]} />
    </span>
  )
}
