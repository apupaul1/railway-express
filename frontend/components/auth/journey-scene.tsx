"use client"

import * as React from "react"
import { Lottie, type LottieHandle } from "lottie-react"

import animationData from "@/lib/lottie/night-train.json"

export function JourneyScene() {
  const lottieRef = React.useRef<LottieHandle>(null)

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-9/5 brightness-75"
      >
        <Lottie
          autoplay={false}
          className="h-full w-full"
          lottieRef={lottieRef}
          loop
          rendererSettings={{ preserveAspectRatio: "xMidYMid slice" }}
          src={animationData}
          subscriptions={{
            ready: () => lottieRef.current?.play(),
          }}
        />
      </div>

      {/* Recolours the borrowed scene to the brand green without touching the file. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-brand-600 mix-blend-color"
      />
    </>
  )
}
