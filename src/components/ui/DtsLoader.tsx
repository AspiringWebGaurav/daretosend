"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { DTS_SVG_PATHS } from "./DtsLogo"

export type DtsLoaderSize = "sm" | "md" | "lg" | "xl" | "fluid" | number

const SIZE_MAP: Record<Exclude<DtsLoaderSize, number | "fluid">, number> = {
  sm: 32,
  md: 48,
  lg: 68,
  xl: 88,
}

export interface DtsLoaderProps {
  /** Preset ("sm" | "md" | "lg" | "xl" | "fluid") or explicit pixel size */
  size?: DtsLoaderSize
  /** Optional caption shown beneath the animated mark */
  label?: string
  /** Accessible label for screen readers */
  ariaLabel?: string
  className?: string
  labelClassName?: string
}

/**
 * xurl-style animated loader for DareToSend using the V4 Circular Signal Loop "DTS" mark.
 * All keyframes live in globals.css (zero per-instance <style> tags), isolated with
 * CSS paint/layout containment and GPU-composited transforms for silky 60fps across
 * 320px phones through 1920px+ desktops. Respects prefers-reduced-motion automatically.
 */
export function DtsLoader({
  size = "fluid",
  label,
  ariaLabel = "Loading DareToSend",
  className,
  labelClassName,
}: DtsLoaderProps) {
  const isFluid = size === "fluid"
  const px = isFluid ? undefined : typeof size === "number" ? size : SIZE_MAP[size]
  const reactId = React.useId().replace(/:/g, "")
  const gradId = `dts-loader-grad-${reactId}`
  const glowId = `dts-loader-glow-${reactId}`

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label || ariaLabel}
      className={cn(
        "inline-flex flex-col items-center justify-center gap-3 select-none max-w-full",
        className
      )}
    >
      <div
        className={cn("relative dts-loader-shell shrink-0", isFluid && "dts-loader-fluid")}
        style={px ? { width: px, height: px } : undefined}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          shapeRendering="geometricPrecision"
          aria-hidden="true"
          className="block w-full h-full"
        >
          <defs>
            <linearGradient id={gradId} x1="8" y1="8" x2="92" y2="92" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4F46E5" />
              <stop offset="50%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
            <linearGradient id={glowId} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#818CF8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.06" />
            </linearGradient>
          </defs>

          {/* Clean light alabaster circular base */}
          <circle
            cx="50"
            cy="50"
            r="47"
            fill="#FFFFFF"
            stroke="#E4E4E7"
            strokeWidth="1.75"
          />

          {/* Faint track ring */}
          <circle
            cx="50"
            cy="50"
            r="42"
            stroke="#EEF2FF"
            strokeWidth="3.5"
          />

          {/* Rotating xurl-style draw & retract signal arc */}
          <g className="dts-loader-orbit">
            <circle
              cx="50"
              cy="50"
              r="42"
              stroke={`url(#${gradId})`}
              strokeWidth="4.4"
              strokeLinecap="round"
              className="dts-loader-ring-stroke"
            />
          </g>

          {/* Faint static DTS ghost strokes so the wordmark always reads cleanly */}
          <g stroke={`url(#${glowId})`} strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round">
            <path d={DTS_SVG_PATHS.letterD} />
            <path d={DTS_SVG_PATHS.letterTTop} />
            <path d={DTS_SVG_PATHS.letterTStem} />
            <path d={DTS_SVG_PATHS.letterS} />
          </g>

          {/* Animated DTS continuous stroke draw/retract */}
          <g stroke={`url(#${gradId})`} strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round">
            <path
              d={DTS_SVG_PATHS.letterD}
              pathLength={100}
              className="dts-loader-letter"
            />
            <path
              d={DTS_SVG_PATHS.letterTTop}
              pathLength={100}
              className="dts-loader-letter dts-loader-letter-t"
            />
            <path
              d={DTS_SVG_PATHS.letterTStem}
              pathLength={100}
              className="dts-loader-letter dts-loader-letter-t"
            />
            <path
              d={DTS_SVG_PATHS.letterS}
              pathLength={100}
              className="dts-loader-letter dts-loader-letter-s"
            />
          </g>
        </svg>
      </div>

      {label && (
        <span
          className={cn(
            "text-xs sm:text-[13px] font-mono tracking-wide text-muted-foreground text-center px-4 text-balance",
            labelClassName
          )}
        >
          {label}
        </span>
      )}
    </div>
  )
}

export interface DtsPageLoaderProps {
  /** Optional caption shown beneath the animated mark */
  label?: string
  /** Loader size (defaults to responsive "fluid": 56px–84px) */
  size?: DtsLoaderSize
  /** Container layout classes */
  className?: string
}

/** Full-area responsive light-mode page loader replacing generic spinners. */
export function DtsPageLoader({
  label,
  size = "fluid",
  className,
}: DtsPageLoaderProps) {
  return (
    <div
      className={cn(
        "flex w-full items-center justify-center min-h-[55dvh] sm:min-h-[60dvh] px-4 py-8",
        "pb-[max(2rem,env(safe-area-inset-bottom))]",
        className
      )}
    >
      <DtsLoader size={size} label={label} />
    </div>
  )
}

export interface DtsInlineLoaderProps {
  /** Pixel width/height (default 16) */
  size?: number
  className?: string
  ariaLabel?: string
}

/**
 * Compact inline xurl-style DTS orbital loader for buttons, inputs, and table rows.
 * Zero per-instance style tags, GPU-composited, safe across all DPR displays.
 */
export function DtsInlineLoader({
  size = 16,
  className,
  ariaLabel = "Loading",
}: DtsInlineLoaderProps) {
  const reactId = React.useId().replace(/:/g, "")
  const gradId = `dts-inline-grad-${reactId}`

  return (
    <span
      role="img"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center justify-center shrink-0 leading-none align-middle dts-inline-shell",
        className
      )}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        shapeRendering="geometricPrecision"
        aria-hidden="true"
        className="block w-full h-full"
      >
        <defs>
          <linearGradient id={gradId} x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="55%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <circle
          cx="50"
          cy="50"
          r="39"
          stroke="#E4E4E7"
          strokeOpacity="0.65"
          strokeWidth="11"
        />
        <g className="dts-inline-orbit">
          <circle
            cx="50"
            cy="50"
            r="39"
            stroke={`url(#${gradId})`}
            strokeWidth="12"
            strokeLinecap="round"
            className="dts-inline-arc"
          />
        </g>
        <circle cx="50" cy="50" r="10" fill={`url(#${gradId})`} />
      </svg>
    </span>
  )
}
