"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLoading } from "@/context/LoadingContext";
import { AlertCircle, RefreshCw } from "lucide-react";
import { DtsLoader } from "@/components/ui/DtsLoader";

/**
 * Content-scoped loader. Renders as absolute overlay within the nearest
 * positioned parent (DashboardLayout main area) — never blocks sidebar/nav.
 * Shows only after 250ms delay to avoid flicker. After 8s timeout shows retry UI.
 */
export function GlobalLoader() {
    const { delayedLoading, timedOut, resetTimeout } = useLoading();

    return (
        <AnimatePresence>
            {timedOut && (
                <motion.div
                    key="global-timeout"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="absolute inset-0 z-[100] flex items-center justify-center bg-background/85 backdrop-blur-sm"
                >
                    <div className="flex flex-col items-center gap-4 text-center p-8 max-w-sm">
                        <div className="h-14 w-14 rounded-full bg-destructive/10 flex items-center justify-center">
                            <AlertCircle className="h-7 w-7 text-destructive" />
                        </div>
                        <div className="space-y-1.5">
                            <h3 className="text-lg font-semibold text-foreground">Something went wrong</h3>
                            <p className="text-sm text-muted-foreground">
                                The request took too long to complete. Please try again.
                            </p>
                        </div>
                        <button
                            onClick={() => {
                                resetTimeout();
                                window.location.reload();
                            }}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Retry
                        </button>
                    </div>
                </motion.div>
            )}

            {delayedLoading && !timedOut && (
                <motion.div
                    key="global-loader"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, pointerEvents: "none" }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 z-[100] flex items-center justify-center bg-white/75 backdrop-blur-md p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
                >
                    <DtsLoader size="fluid" />
                </motion.div>
            )}
        </AnimatePresence>
    );
}
