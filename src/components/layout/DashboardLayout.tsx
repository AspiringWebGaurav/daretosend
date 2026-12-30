"use client"
import * as React from "react"
import Link from "next/link"
import { Sidebar } from "./Sidebar"
import { GlobalLoader } from "./GlobalLoader"
import { Bell, Search, Menu } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { useUnreadCount } from "@/hooks/useUnreadCount"
import { DtsLogo } from "@/components/ui/DtsLogo"

export function DashboardLayout({ children, isAdmin = false }: { children: React.ReactNode, isAdmin?: boolean }) {
    const { user } = useAuth()
    const { unreadCount } = useUnreadCount(user?.uid ?? null)
    const [mobileNavOpen, setMobileNavOpen] = React.useState(false)

    return (
        <div className="flex min-h-dvh lg:h-dvh w-full bg-background overflow-x-clip lg:overflow-hidden selection:bg-primary selection:text-primary-foreground">
            <Sidebar
                isAdmin={isAdmin}
                mobileOpen={mobileNavOpen}
                onMobileClose={() => setMobileNavOpen(false)}
            />
            <div className="flex flex-1 flex-col min-w-0 lg:overflow-hidden">
                <header className="sticky top-0 z-30 flex h-14 sm:h-16 w-full shrink-0 items-center justify-between border-b px-4 sm:px-6 lg:px-8 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                    <div className="flex items-center gap-3 text-sm text-muted-foreground min-w-0 flex-1 max-w-sm">
                        <button
                            type="button"
                            onClick={() => setMobileNavOpen(true)}
                            aria-label="Open navigation menu"
                            aria-expanded={mobileNavOpen}
                            className="lg:hidden h-10 w-10 -ml-2 rounded-lg flex items-center justify-center text-foreground hover:bg-accent transition-colors shrink-0"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        <Link href="/" className="lg:hidden flex items-center gap-2 font-bold tracking-tight text-foreground truncate">
                            <DtsLogo size={26} variant="tile" />
                            <span className="truncate">DareToSend</span>
                        </Link>
                        <Search className="hidden lg:block h-4 w-4 shrink-0" />
                        <span className="hidden lg:inline-flex truncate">Search or type a command...</span>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                        <Link
                            href="/dashboard/inbox"
                            aria-label="Open inbox"
                            className="relative h-10 w-10 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors rounded-full hover:bg-accent"
                        >
                            <Bell className="h-4 w-4" />
                            {unreadCount > 0 && (
                                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary animate-[pulse-dot_2s_ease-in-out_infinite]" />
                            )}
                        </Link>
                    </div>
                </header>
                <main className="relative flex-1 min-h-0 lg:overflow-y-auto p-4 sm:p-6 lg:p-8 min-w-0">
                    <GlobalLoader />
                    <div className="w-full min-h-full lg:h-full min-w-0">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    )
}
