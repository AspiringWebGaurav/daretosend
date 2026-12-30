"use client"
import * as React from "react"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/hooks/useAuth"
import { useRealtimeInbox } from "@/hooks/useRealtimeInbox"
import { ErrorBoundary } from "@/components/layout/ErrorBoundary"
import { Copy, Check, Link2, Inbox, BookOpen, Sparkles, AlertCircle, RefreshCw, ExternalLink } from "lucide-react"
import { DtsPageLoader } from "@/components/ui/DtsLoader"
import { startRouteLoader } from "@/components/layout/NavigationLoader"

export default function DashboardOverviewPage() {
    return (
        <ErrorBoundary>
            <DashboardContent />
        </ErrorBoundary>
    )
}

function DashboardContent() {
    const router = useRouter()
    const { user, loading: authLoading } = useAuth()
    const { messages, loading: inboxLoading, error: inboxError } = useRealtimeInbox(user?.uid ?? null)

    const [profile, setProfile] = React.useState<{ displayName?: string, username?: string, claimedLink?: string } | null>(null)
    const [profileLoading, setProfileLoading] = React.useState(true)
    const [profileError, setProfileError] = React.useState<string | null>(null)
    const [copied, setCopied] = React.useState(false)

    const fetchProfile = React.useCallback(async () => {
        setProfileLoading(true)
        setProfileError(null)
        try {
            const res = await fetch("/api/users/me")
            if (res.ok) {
                const data = await res.json()
                setProfile(data.data)
            } else {
                console.error("[DTS] Profile fetch failed:", res.status)
                setProfileError("Failed to load profile.")
            }
        } catch (err) {
            console.error("[DTS] Profile fetch error:", err)
            setProfileError("Failed to load profile. Please check your connection.")
        } finally {
            setProfileLoading(false)
        }
    }, [])

    React.useEffect(() => {
        if (user) fetchProfile()
        else if (!authLoading) setProfileLoading(false)
    }, [user, authLoading, fetchProfile])

    // Dynamically build profile link from active origin, falling back to claimedLink
    const profileLink = profile?.username
        ? `${typeof window !== "undefined" ? window.location.origin : ""}/${profile.username}`
        : (profile?.claimedLink || null)

    const handleCopy = async () => {
        if (!profileLink) return
        await navigator.clipboard.writeText(profileLink)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    if (authLoading || profileLoading) {
        return <DtsPageLoader />
    }

    if (profileError || inboxError) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="flex flex-col items-center gap-4 text-center max-w-sm">
                    <div className="h-14 w-14 rounded-full bg-destructive/10 flex items-center justify-center">
                        <AlertCircle className="h-7 w-7 text-destructive" />
                    </div>
                    <div className="space-y-1.5">
                        <h3 className="text-lg font-semibold">Something went wrong</h3>
                        <p className="text-sm text-muted-foreground">{profileError || inboxError}</p>
                    </div>
                    <Button onClick={() => { setProfileError(null); fetchProfile(); }} variant="outline" className="gap-2">
                        <RefreshCw className="h-4 w-4" />
                        Retry
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6 sm:space-y-8">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground mt-2">
                    Welcome{profile?.displayName ? `, ${profile.displayName}` : ""}. Here&apos;s your overview.
                </p>
            </div>

            {/* Your Link or Claim Link */}
            {profile?.username ? (
                <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="border-t border-border pt-6 space-y-3">
                    <div className="space-y-1">
                        <h2 className="text-lg font-semibold flex items-center gap-2">
                            <Link2 className="h-5 w-5 text-primary" />
                            Your Link
                        </h2>
                        <p className="text-sm text-muted-foreground">Share this link to receive anonymous feedback</p>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border bg-muted/30 p-3">
                        <a
                            href={profileLink ?? undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 min-w-0 text-xs sm:text-sm font-mono truncate text-foreground hover:underline underline-offset-4"
                            title="Open your link in a new tab"
                        >
                            {profileLink}
                        </a>
                        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                            <Button variant="ghost" size="sm" onClick={handleCopy} className="flex-1 sm:flex-none min-h-[40px] sm:min-h-0">
                                {copied ? (
                                    <><Check className="h-4 w-4 mr-1" /> Copied!</>
                                ) : (
                                    <><Copy className="h-4 w-4 mr-1" /> Copy</>
                                )}
                            </Button>
                            <a href={profileLink ?? undefined} target="_blank" rel="noopener noreferrer" className="flex-1 sm:flex-none">
                                <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto min-h-[40px] sm:min-h-0">
                                    <ExternalLink className="h-4 w-4 mr-1" /> Open
                                </Button>
                            </a>
                        </div>
                    </div>
                </motion.section>
            ) : (
                <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="border-y border-border py-8 text-center space-y-4">
                    <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Sparkles className="h-6 w-6 text-primary" />
                    </div>
                    <div className="space-y-1">
                        <h2 className="text-xl font-semibold">Claim Your Link</h2>
                        <p className="text-sm text-muted-foreground max-w-md mx-auto">
                            Get a unique profile link so people can send you anonymous feedback.
                        </p>
                    </div>
                    <div className="flex justify-center pt-1">
                        <Button size="lg" onClick={() => { startRouteLoader(); router.push("/dashboard/onboarding") }}>
                            Claim Your Link
                        </Button>
                    </div>
                </motion.section>
            )}

            {/* Stats & Quick Guide */}
            <div className="grid gap-8 md:grid-cols-2 border-t border-border pt-6">
                <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-2 md:pr-8 md:border-r md:border-border/60">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-medium text-muted-foreground">Inbox Messages</h2>
                        <Inbox className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="text-3xl font-bold">
                        {inboxLoading ? "..." : messages.length}
                    </div>
                    <p className="text-xs text-muted-foreground">Approved messages in your inbox</p>
                    <Button variant="ghost" size="sm" className="mt-2 -ml-2" onClick={() => { startRouteLoader(); router.push("/dashboard/inbox") }}>
                        View Inbox →
                    </Button>
                </motion.section>

                <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="space-y-3 border-t md:border-t-0 border-border/60 pt-6 md:pt-0">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-medium text-muted-foreground">Quick Guide</h2>
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <ul className="text-sm text-muted-foreground space-y-2.5">
                        <li className="flex items-start gap-2">
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 mt-0.5">1</Badge>
                            Share your link with friends, colleagues, or on social media
                        </li>
                        <li className="flex items-start gap-2">
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 mt-0.5">2</Badge>
                            Receive anonymous feedback in your inbox
                        </li>
                        <li className="flex items-start gap-2">
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 mt-0.5">3</Badge>
                            Reply to messages — senders stay anonymous unless they choose otherwise
                        </li>
                    </ul>
                </motion.section>
            </div>
        </div>
    )
}
