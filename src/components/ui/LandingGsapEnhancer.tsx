"use client"

import * as React from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

/**
 * Crisp 2px indigo → violet hairline scroll progress bar docked along the
 * bottom edge of the fixed header. Scrubbed via GSAP ScrollTrigger (GPU scaleX only).
 */
export function LandingGsapProgressBar() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden bg-transparent"
    >
      <div
        data-gsap-progress
        className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#8B5CF6]"
        style={{ willChange: "transform" }}
      />
    </div>
  )
}

/**
 * Vertical GSAP + ScrollTrigger choreography across `/`:
 * - Scrubbed header scroll progress hairline bar
 * - Smooth vertical parallax drift on soft background blobs
 * - Clean vertical hero scroll-depth easing
 * - Vertical slide-up staggered section reveals
 * - Gentle vertical float on the Trust & Safety shield icon
 * Respects prefers-reduced-motion automatically.
 */
export function LandingGsapEnhancer() {
  React.useEffect(() => {
    const mm = gsap.matchMedia()

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        // 1. Hairline scroll progress bar along fixed header bottom edge
        const progressEl = document.querySelector<HTMLElement>("[data-gsap-progress]")
        if (progressEl) {
          gsap.fromTo(
            progressEl,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: {
                trigger: document.documentElement,
                start: "top top",
                end: "bottom bottom",
                scrub: 0.25,
              },
            }
          )
        }

        // 2. Smooth vertical parallax on soft background blobs
        const orbs = gsap.utils.toArray<HTMLElement>("[data-gsap-orb]")
        orbs.forEach((orb, idx) => {
          const direction = idx % 2 === 0 ? -1 : 1
          gsap.to(orb, {
            yPercent: direction * (16 + idx * 6),
            ease: "none",
            scrollTrigger: {
              trigger: document.body,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.7,
            },
          })
        })

        // 3. Smooth vertical hero scroll-depth lift when leaving the fold
        const heroInner = document.querySelector<HTMLElement>("[data-gsap-hero]")
        const heroSection = document.querySelector<HTMLElement>("[data-gsap-hero-section]")
        if (heroInner && heroSection) {
          gsap.to(heroInner, {
            y: -48,
            opacity: 0.35,
            ease: "none",
            scrollTrigger: {
              trigger: heroSection,
              start: "top top",
              end: "bottom top",
              scrub: 0.45,
            },
          })
        }

        // 4. Vertical slide-up section reveals
        const reveals = gsap.utils.toArray<HTMLElement>("[data-gsap-reveal]")
        reveals.forEach((el) => {
          gsap.fromTo(
            el,
            { y: 36, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.75,
              ease: "power3.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: el,
                start: "top 86%",
                once: true,
              },
            }
          )
        })

        // 5. Vertical staggered reveal on child groups (platform pills)
        const groups = gsap.utils.toArray<HTMLElement>("[data-gsap-stagger]")
        groups.forEach((group) => {
          const items = Array.from(group.children) as HTMLElement[]
          if (!items.length) return
          gsap.fromTo(
            items,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.08,
              ease: "power2.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: group,
                start: "top 88%",
                once: true,
              },
            }
          )
        })

        // 6. Gentle vertical float on Trust & Safety shield
        const floats = gsap.utils.toArray<HTMLElement>("[data-gsap-float]")
        floats.forEach((el) => {
          gsap.to(el, {
            y: -8,
            duration: 2.6,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          })
        })
      })

      return () => ctx.revert()
    })

    return () => mm.revert()
  }, [])

  return null
}
