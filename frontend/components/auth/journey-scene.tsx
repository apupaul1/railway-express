"use client"

import * as React from "react"
import { Lottie, type LottieHandle } from "lottie-react"
import { Pause, Play } from "lucide-react"

import animationData from "@/lib/lottie/train-journey.json"

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)")
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function getReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function getReducedMotionOnServer() {
  return false
}

export function JourneyScene() {
  const reduceMotion = React.useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotion,
    getReducedMotionOnServer
  )
  const [paused, setPaused] = React.useState(false)
  const lottieRef = React.useRef<LottieHandle>(null)

  const shouldPlay = !reduceMotion && !paused

  React.useEffect(() => {
    if (shouldPlay) {
      lottieRef.current?.play()
      return
    }

    lottieRef.current?.pause()

    if (reduceMotion) {
      lottieRef.current?.seek(0)
    }
  }, [reduceMotion, shouldPlay])

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Lottie
          autoplay={false}
          className="h-full w-full"
          lottieRef={lottieRef}
          loop
          rendererSettings={{ preserveAspectRatio: "xMidYMid slice" }}
          src={animationData}
          subscriptions={{
            ready: () => {
              if (!shouldPlay) {
                lottieRef.current?.pause()
                lottieRef.current?.seek(0)
                return
              }

              lottieRef.current?.play()
            },
          }}
        />
      </div>

      {reduceMotion ? null : (
        <button
          aria-label={
            paused ? "Play background animation" : "Pause background animation"
          }
          aria-pressed={paused}
          className="absolute top-8 right-6 z-20 inline-flex size-8 items-center justify-center rounded-full border border-white/25 bg-white/5 text-white/70 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 xl:right-10"
          onClick={() => setPaused((current) => !current)}
          type="button"
        >
          {paused ? (
            <Play aria-hidden="true" className="size-3.5" fill="currentColor" />
          ) : (
            <Pause
              aria-hidden="true"
              className="size-3.5"
              fill="currentColor"
            />
          )}
        </button>
      )}
    </>
  )
}
