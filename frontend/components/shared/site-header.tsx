import Link from "next/link"
import { Menu } from "lucide-react"

const navigationLinks = [
  { href: "/#search", label: "Search trains" },
  { href: "/#popular-routes", label: "Popular routes" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "Help" },
]

function BrandMark({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect fill="#0B5A39" height="32" rx="9" width="32" />
      <g
        stroke="#000"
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

function NavigationLinks({ mobile = false }: { mobile?: boolean }) {
  return (
    <nav
      aria-label={mobile ? "Mobile navigation" : "Main navigation"}
      className={
        mobile
          ? "grid gap-1"
          : "hidden items-center gap-8 lg:flex"
      }
    >
      {navigationLinks.map(({ href, label }) => (
        <Link
          key={label}
          className={
            mobile
              ? "rounded-lg px-3 py-3 text-[15px] font-medium text-[#6b7280] transition-colors hover:bg-[#f7f8fa] hover:text-[#111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#73b593]"
              : "whitespace-nowrap py-2 text-[15px] font-medium text-[#6b7280] transition-colors hover:text-[#111] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#73b593]"
          }
          href={href}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}

function AccountLinks({ mobile = false }: { mobile?: boolean }) {
  return (
    <div
      className={
        mobile
          ? "mt-2 grid grid-cols-2 gap-3 border-t border-[#e5e7eb] pt-4"
          : "hidden items-center gap-5 lg:flex"
      }
    >
      <Link
        className={
          mobile
            ? "flex min-h-11 items-center justify-center rounded-lg px-3 text-[15px] font-medium text-[#111] transition-colors hover:bg-[#f7f8fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#73b593]"
            : "whitespace-nowrap py-2 text-[15px] font-medium text-[#111] transition-colors hover:text-[#0b5a39] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#73b593]"
        }
        href="/sign-in"
      >
        Log in
      </Link>
      <Link
        className="flex min-h-[42px] min-w-[87px] items-center justify-center rounded-lg border border-[#d1d5db] bg-white px-4 text-[15px] font-medium text-[#111] transition-colors hover:bg-[#f7f8fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#73b593]"
        href="/sign-up"
      >
        Sign up
      </Link>
    </div>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#e5e7eb] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[69px] w-full max-w-[1200px] items-center justify-between px-4 lg:h-[79px] xl:px-0">
        <Link
          aria-label="RailBondhu home"
          className="inline-flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#73b593]"
          href="/"
        >
          <BrandMark className="size-7 shrink-0 lg:size-8" />
          <span className="whitespace-nowrap font-sans text-[17px] font-medium tracking-normal text-[#111]">
            RailBondhu
          </span>
        </Link>

        <NavigationLinks />
        <AccountLinks />

        <details className="relative lg:hidden">
          <summary className="flex size-11 cursor-pointer list-none items-center justify-center rounded-lg border border-[#e5e7eb] text-[#111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#73b593] [&::-webkit-details-marker]:hidden">
            <Menu aria-hidden="true" className="size-[22px]" strokeWidth={2} />
            <span className="sr-only">Toggle navigation menu</span>
          </summary>
          <div className="absolute right-0 top-[calc(100%+8px)] w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-[#e5e7eb] bg-white p-2 shadow-[0_8px_24px_rgba(17,17,17,0.12)]">
            <NavigationLinks mobile />
            <AccountLinks mobile />
          </div>
        </details>
      </div>
    </header>
  )
}
