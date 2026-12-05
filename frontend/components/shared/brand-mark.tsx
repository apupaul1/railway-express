import { cn } from "@/lib/utils"

type BrandMarkProps = {
  className?: string
  tone?: "dark" | "light"
}

export function BrandMark({ className, tone = "dark" }: BrandMarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn("shrink-0", className)}
      fill="none"
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect fill="#0B5A39" height="32" rx="9" width="32" />
      <g
        stroke={tone === "light" ? "#FFFFFF" : "#000000"}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.13"
        transform="translate(10 8.5)"
      >
        <path d="M0 6.75V6C0 3.17 0 1.76.88.88 1.76 0 3.17 0 6 0s4.24 0 5.12.88C12 1.76 12 3.17 12 6v.75c0 2.83 0 4.24-.88 5.12-.88.88-2.29.88-5.12.88s-4.24 0-5.12-.88C0 11 0 9.58 0 6.75Z" />
        <path d="M0 7.5s2.8.75 6 .75 6-.75 6-.75m-9.75 5.25L.75 15m9-2.25L11.25 15M.38 10.5h1.5m8.25 0h1.5M.75 2.25h10.5" />
      </g>
    </svg>
  )
}
