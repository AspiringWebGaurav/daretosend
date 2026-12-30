"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface DtsLogoProps {
  /** Pixel width/height of the square SVG mark */
  size?: number
  /** Show the DareToSend text wordmark beside the mark */
  showWordmark?: boolean
  /** Additional classes on the outer wrapper */
  className?: string
  /** Additional classes on the SVG element */
  svgClassName?: string
  /** Additional classes on the wordmark text */
  wordmarkClassName?: string
  /**
   * "icon" = pure floating circular signal-loop mark (transparent bg)
   * "tile" = mark nestled inside a crisp light alabaster circle with hairline border
   */
  variant?: "icon" | "tile"
  /** Accessible label when used without visible wordmark */
  ariaLabel?: string
}

/**
 * Shared V4 Circular Signal Loop "DTS" monogram geometry.
 * Kept in a single source so static logos, animated loaders, and favicons stay identical.
 */
export const DTS_SVG_PATHS = {
  outerArc: "M 50 8 A 42 42 0 1 1 20.3 20.3",
  innerArc: "M 50 15.5 A 34.5 34.5 0 0 0 15.5 50",
  letterD: "M 22.5 38 L 22.5 62 L 29.5 62 A 12 12 0 0 0 29.5 38 Z",
  letterTTop: "M 42.5 38 L 57.5 38",
  letterTStem: "M 50 38 L 50 62",
  letterS:
    "M 76 42.5 C 76 39 72.6 37.5 68.5 37.5 C 64.2 37.5 61.5 39.7 61.5 43.2 C 61.5 50 76.5 49 76.5 57.2 C 76.5 60.8 73.2 62.5 68.2 62.5 C 63.8 62.5 61 60.5 60.5 57.5",
} as const

export function DtsLogo({
  size = 30,
  showWordmark = false,
  className,
  svgClassName,
  wordmarkClassName,
  variant = "tile",
  ariaLabel = "DareToSend DTS logo",
}: DtsLogoProps) {
  const reactId = React.useId().replace(/:/g, "")
  const gradId = `dts-grad-${reactId}`

  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={showWordmark ? undefined : "img"}
      aria-label={showWordmark ? undefined : ariaLabel}
      aria-hidden={showWordmark ? true : undefined}
      className={cn("shrink-0 select-none", svgClassName)}
    >
      <defs>
        <linearGradient id={gradId} x1="8" y1="8" x2="92" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="52%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>

      {variant === "tile" && (
        <circle
          cx="50"
          cy="50"
          r="48"
          fill="#FFFFFF"
          stroke="#E4E4E7"
          strokeWidth="2"
        />
      )}

      {/* Subtle hairline background guide ring for light-mode polish */}
      <circle
        cx="50"
        cy="50"
        r="42"
        stroke="#EEF2FF"
        strokeWidth="3.5"
      />

      {/* Primary circular signal loop */}
      <path
        d={DTS_SVG_PATHS.outerArc}
        stroke={`url(#${gradId})`}
        strokeWidth="4.6"
        strokeLinecap="round"
      />

      {/* DTS crisp monoline letterforms */}
      <path
        d={DTS_SVG_PATHS.letterD}
        stroke={`url(#${gradId})`}
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={DTS_SVG_PATHS.letterTTop}
        stroke={`url(#${gradId})`}
        strokeWidth="5.4"
        strokeLinecap="round"
      />
      <path
        d={DTS_SVG_PATHS.letterTStem}
        stroke={`url(#${gradId})`}
        strokeWidth="5.4"
        strokeLinecap="round"
      />
      <path
        d={DTS_SVG_PATHS.letterS}
        stroke={`url(#${gradId})`}
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )

  if (!showWordmark) {
    return className ? (
      <span className={cn("inline-flex items-center justify-center shrink-0", className)}>
        {mark}
      </span>
    ) : (
      mark
    )
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5 shrink-0", className)}>
      {mark}
      <span className={cn("font-bold tracking-tight", wordmarkClassName)}>
        DareToSend
      </span>
    </span>
  )
}
