"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useLoading } from "@/context/LoadingContext";
import { DtsLoader } from "@/components/ui/DtsLoader";

const BOOT_SPLASH_MS = 600;
const ROUTE_TIMEOUT_MS = 8000;
const ROUTE_START_EVENT = "dts:route-start";

/**
 * Call right before router.push(...) so the full-screen DTS loader appears
 * instantaneously (zero dead pause while the next route bundle/RSC loads).
 */
export function startRouteLoader() {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(ROUTE_START_EVENT));
    }
}

/**
 * Global instant loader controller for DareToSend:
 * 1. Hard refresh / fresh load: brief light-mode DTS splash (~600ms).
 * 2. Any internal <Link> / <a> click: instant frosted DTS loader until route settles.
 * 3. Any programmatic router.push() wired with startRouteLoader(): instant frosted DTS loader.
 * 4. Tracked LoadingContext async calls on public routes.
 */
export function NavigationLoader() {
    const pathname = usePathname();
    const { delayedLoading, timedOut, setLoading } = useLoading();
    const isFirstRender = useRef(true);
    const routeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const urlPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const startUrlRef = useRef<string>("");

    const [showBootSplash, setShowBootSplash] = useState(true);
    const [isRouteLoading, setIsRouteLoading] = useState(false);

    const hasScopedLoader =
        pathname?.startsWith("/dashboard") || pathname?.startsWith("/admin");

    const clearRouteTimers = () => {
        if (routeTimerRef.current) {
            clearTimeout(routeTimerRef.current);
            routeTimerRef.current = null;
        }
        if (urlPollRef.current) {
            clearInterval(urlPollRef.current);
            urlPollRef.current = null;
        }
    };

    // Brief initial splash on hard refresh / fresh document load only (once per page load)
    useEffect(() => {
        const timer = setTimeout(() => setShowBootSplash(false), BOOT_SPLASH_MS);
        return () => clearTimeout(timer);
    }, []);

    // Global instant trigger for both internal <a> clicks and programmatic startRouteLoader()
    useEffect(() => {
        const triggerRouteLoader = () => {
            startUrlRef.current = window.location.pathname + window.location.search;
            setIsRouteLoading(true);
            clearRouteTimers();

            // Safety cap so loader can never get stuck
            routeTimerRef.current = setTimeout(() => {
                setIsRouteLoading(false);
                clearRouteTimers();
            }, ROUTE_TIMEOUT_MS);

            // Detect query-only route transitions (without needing useSearchParams + Suspense)
            urlPollRef.current = setInterval(() => {
                const current = window.location.pathname + window.location.search;
                if (current !== startUrlRef.current) {
                    setIsRouteLoading(false);
                    clearRouteTimers();
                }
            }, 60);
        };

        const handleDocumentClick = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button !== 0) return;
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

            const target = e.target as HTMLElement | null;
            const anchor = target?.closest("a");
            if (!anchor) return;

            const href = anchor.getAttribute("href");
            if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
            if (anchor.hasAttribute("download")) return;

            const linkTarget = anchor.getAttribute("target");
            if (linkTarget && linkTarget !== "_self") return;

            try {
                const nextUrl = new URL(anchor.href, window.location.href);
                if (nextUrl.origin !== window.location.origin) return;
                const currentKey = window.location.pathname + window.location.search;
                const nextKey = nextUrl.pathname + nextUrl.search;
                if (currentKey === nextKey) return;
                triggerRouteLoader();
            } catch {
                // Ignore malformed hrefs
            }
        };

        const handlePopState = () => {
            setIsRouteLoading(false);
            clearRouteTimers();
        };

        window.addEventListener(ROUTE_START_EVENT, triggerRouteLoader);
        window.addEventListener("popstate", handlePopState);
        document.addEventListener("click", handleDocumentClick);

        return () => {
            window.removeEventListener(ROUTE_START_EVENT, triggerRouteLoader);
            window.removeEventListener("popstate", handlePopState);
            document.removeEventListener("click", handleDocumentClick);
            clearRouteTimers();
        };
    }, []);

    // Clear loader immediately when Next.js pathname settles
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        setLoading(false);
        const timer = setTimeout(() => {
            setIsRouteLoading(false);
            clearRouteTimers();
        }, 40);
        return () => clearTimeout(timer);
    }, [pathname, setLoading]);

    const visible =
        showBootSplash ||
        isRouteLoading ||
        (delayedLoading && !timedOut && !hasScopedLoader);

    return (
        <AnimatePresence>
            {visible && (
                <motion.div
                    key={showBootSplash ? "boot-dts-loader" : "nav-dts-loader"}
                    initial={{ opacity: showBootSplash ? 1 : 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, pointerEvents: "none" }}
                    transition={{ duration: showBootSplash ? 0.24 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className={
                        showBootSplash
                            ? "fixed inset-0 z-[150] flex h-dvh w-full items-center justify-center bg-white p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] overscroll-none touch-none"
                            : "fixed inset-0 z-[140] flex h-dvh w-full items-center justify-center bg-white/80 backdrop-blur-md p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] overscroll-none"
                    }
                    aria-hidden={!visible}
                >
                    <DtsLoader size="fluid" />
                </motion.div>
            )}
        </AnimatePresence>
    );
}
