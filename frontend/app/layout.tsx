import type { ReactNode } from "react"
import { Fira_Sans, Noto_Sans_Bengali } from "next/font/google"
import type { Metadata } from "next"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"

const firaSans = Fira_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500"],
})

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500"],
  variable: "--font-noto-bengali",
})

export const metadata: Metadata = {
  title: "RailBondhu",
  description: "Booking ticket easily with railbondhu",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        "font-sans",
        firaSans.className,
        notoBengali.className
      )}
    >
      <body>
        <ThemeProvider forcedTheme="light">
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
