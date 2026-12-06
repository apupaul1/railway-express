"use client"

import dynamic from "next/dynamic"

const JourneyScene = dynamic(
  () =>
    import("@/components/auth/journey-scene").then((mod) => mod.JourneyScene),
  { ssr: false }
)

export function JourneyAnimation() {
  return <JourneyScene />
}
