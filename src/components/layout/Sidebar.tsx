"use client"
import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { LayoutDashboard, Inbox, Send, Settings, Users, ShieldAlert, LogOut, Shield, X } from "lucide-react"
import { DtsInlineLoader } from "@/components/ui/DtsLoader"
import { startRouteLoader } from "@/components/layout/NavigationLoader"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"
import { useUnreadCount } from "@/hooks/useUnreadCount"
import { auth } from "@/lib/firebase/client"
import { signOut } from "firebase/auth"
import { DtsLogo } from "@/components/ui/DtsLogo"

interface SidebarItem {
    name: string
    href: string
    icon: React.ElementType
}

const userNav: SidebarItem[] = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Inbox", href: "/dashboard/inbox", icon: Inbox },
    { name: "Sent", href: "/dashboard/sent", icon: Send },
]

const adminNav: SidebarItem[] = [
    { name: "Overview", href: "/admin", icon: LayoutDashboard },
    { name: "Users", href: "/admin/users", icon: Users },
    { name: "Moderation", href: "/admin/moderation", icon: ShieldAlert },
    { name: "Settings", href: "/admin/config", icon: Settings },
]

interface SidebarProps {
    isAdmin?: boolean
    mobileOpen?: boolean
    onMobileClose?: () => void
}

function SidebarContent({ isAdmin = false, onNavigate }: { isAdmin?: boolean; onNavigate?: () => void }) {
    const pathname = usePathname()
    const router = useRouter()
    const { user, role, loading } = useAuth()
    const { unreadCount } = useUnreadCount(user?.uid ?? null)
    const [isLoggingOut, setIsLoggingOut] = React.useState(false)
    const navigation = isAdmin ? adminNav : userNav

    const handleLogout = async () => {
        setIsLoggingOut(true)
        try {
            await fetch("/api/auth/session", { method: "DELETE" })
            await signOut(auth)
            if (typeof window !== "undefined") {
                localStorage.removeItem("dts_session")
                localStorage.removeItem("dts_session_start")
            }
            onNavigate?.()
            startRouteLoader()
            router.push("/")
        } catch {
            setIsLoggingOut(false)
        }
    }

    const displayName = user?.displayName || "User"
    const email = user?.email || ""
    const initials = displayName.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()

    return (
        <>
            <div className="flex h-16 items-center justify-between px-5 sm:px-6 mb-2 shrink-0">
                <Link
                    href="/"
                    onClick={onNavigate}
                    className="flex items-center gap-2.5 font-bold tracking-tight text-lg hover:opacity-80 transition-opacity"
                >
                    <DtsLogo size={30} variant="tile" />
                    DareToSend
                </Link>
                {onNavigate && (
                    <button
                        type="button"
                        onClick={onNavigate}
                        aria-label="Close navigation menu"
                        className="lg:hidden h-10 w-10 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                )}
            </div>
            <div className="flex-1 overflow-y-auto py-4">
                <nav className="grid gap-1 px-3">
                    {navigation.map((item) => {
                        const isActive = pathname === item.href || (pathname.startsWith(item.href + "/") && item.href !== "/dashboard" && item.href !== "/admin")
                        return (
                            <Link
                                key={item.name + item.href}
                                href={item.href}
                                onClick={onNavigate}
                                className={cn(
                                    "group flex items-center gap-3 rounded-lg px-3 py-2.5 lg:py-2 text-[14px] font-medium transition-all relative min-h-[44px] lg:min-h-0",
                                    isActive
                                        ? "bg-primary/10 text-primary"
                                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                )}
                            >
                                {isActive && (
                                    <motion.div
                                        layoutId={onNavigate ? "sidebar-mobile-active-pill" : "sidebar-active-pill"}
                                        className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-primary rounded-r-md"
                                        initial={false}
                                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                    />
                                )}
                                <item.icon className="h-4 w-4 shrink-0" />
                                {item.name}
                                {item.name === "Inbox" && !isAdmin && unreadCount > 0 && (
                                    <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-destructive-foreground">
                                        {unreadCount > 99 ? '99+' : unreadCount}
                                    </span>
                                )}
                            </Link>
                        )
                    })}
                </nav>

                {/* Admin link for admin users in user dashboard */}
                {!isAdmin && (role === "admin" || role === "super_admin") && (
                    <div className="px-3 mt-4 pt-4 border-t border-sidebar-border">
                        <Link
                            href="/admin"
                            onClick={onNavigate}
                            className="flex items-center gap-3 rounded-md px-3 py-2.5 lg:py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50 transition-colors min-h-[44px] lg:min-h-0"
                        >
                            <Shield className="h-4 w-4 shrink-0" />
                            Admin Panel
                        </Link>
                    </div>
                )}
            </div>
            <div className="p-4 border-t border-sidebar-border space-y-2 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {loading ? (
                    <div className="flex items-center justify-center p-2">
                        <DtsInlineLoader size={16} />
                    </div>
                ) : (
                    <div className="flex items-center justify-between rounded-xl p-2 hover:bg-muted/50 transition-colors group/profile cursor-default">
                        <div className="flex items-center gap-3 min-w-0">
                            {user?.photoURL ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img src={user.photoURL} alt="" className="h-9 w-9 rounded-full ring-1 ring-border shadow-sm shrink-0" />
                            ) : (
                                <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold shrink-0">
                                    {initials}
                                </div>
                            )}
                            <div className="flex flex-col min-w-0 pr-2">
                                <span className="text-sm font-semibold leading-none text-foreground truncate">{displayName}</span>
                                <span className="text-[11px] text-muted-foreground mt-1 truncate">{email}</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={isLoggingOut}
                            title="Logout"
                            aria-label="Logout"
                            className="p-2.5 lg:p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-100 lg:opacity-0 lg:group-hover/profile:opacity-100 focus-visible:opacity-100 shrink-0"
                        >
                            {isLoggingOut ? (
                                <DtsInlineLoader size={16} />
                            ) : (
                                <LogOut className="h-4 w-4" />
                            )}
                        </button>
                    </div>
                )}
            </div>
        </>
    )
}

export function Sidebar({ isAdmin = false, mobileOpen = false, onMobileClose }: SidebarProps) {
    React.useEffect(() => {
        if (!mobileOpen) return
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onMobileClose?.()
        }
        window.addEventListener("keydown", handleKey)
        return () => window.removeEventListener("keydown", handleKey)
    }, [mobileOpen, onMobileClose])

    return (
        <>
            {/* Desktop sidebar */}
            <aside className="hidden lg:flex h-dvh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all">
                <SidebarContent isAdmin={isAdmin} />
            </aside>

            {/* Mobile / Tablet slide-out drawer */}
            <AnimatePresence>
                {mobileOpen && (
                    <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            onClick={onMobileClose}
                            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
                        />
                        <motion.aside
                            initial={{ x: "-100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "-100%" }}
                            transition={{ type: "spring", stiffness: 320, damping: 32 }}
                            className="relative z-10 flex h-dvh w-[min(82vw,18rem)] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-2xl"
                        >
                            <SidebarContent isAdmin={isAdmin} onNavigate={onMobileClose} />
                        </motion.aside>
                    </div>
                )}
            </AnimatePresence>
        </>
    )
}
