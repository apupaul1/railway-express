import type { FooterColumn, NavigationLink } from "@/types/navigation"

export const navigationLinks: NavigationLink[] = [
  { href: "/#search", label: "Search trains" },
  { href: "/#popular-routes", label: "Popular routes" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "Help" },
]

export const footerColumns: FooterColumn[] = [
  {
    title: "Travel",
    links: [
      { label: "Search trains", href: "/#search" },
      { label: "My bookings", href: "/my-bookings" },
      { label: "Create an account", href: "/sign-up" },
    ],
  },
  {
    title: "Popular routes",
    links: [
      { label: "Dhaka → Chattogram", href: "/#popular-routes" },
      { label: "Dhaka → Cox's Bazar", href: "/#popular-routes" },
      { label: "Dhaka → Sylhet", href: "/#popular-routes" },
      { label: "Dhaka → Rajshahi", href: "/#popular-routes" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "FAQ", href: "/#faq" },
      { label: "Refund policy", href: "/refund-policy" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of service", href: "/terms" },
    ],
  },
]
