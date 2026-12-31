"use client"
import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { CheckCircle2, AlertTriangle, Send, Clock, User, ShieldAlert, Sparkles, LogOut, Copy, Pencil } from "lucide-react"
import { DtsLogo } from "@/components/ui/DtsLogo"
import { DtsInlineLoader, DtsPageLoader } from "@/components/ui/DtsLoader"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { useAuth } from "@/hooks/useAuth"
import { signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth"
import { feedbackAuth } from "@/lib/firebase/feedbackClient"

// Firestore-backed history interface
interface SentMessage {
    id: string;
    content: string;
    createdAt: string | null;
    identityMode: string;
    status: string;
}
export default function PublicProfilePage() {
    const params = useParams()
    const username = params.username as string
    const { loading: authLoading } = useAuth()

    const textareaRef = React.useRef<HTMLTextAreaElement>(null)
    const composerRef = React.useRef<HTMLDivElement>(null)
    const [copiedId, setCopiedId] = React.useState<string | null>(null)

    const [message, setMessage] = React.useState("")
    const [isSubmitting, setIsSubmitting] = React.useState(false)
    const [honeypot, setHoneypot] = React.useState("")
    const [isIncognito, setIsIncognito] = React.useState(true)
    const [sent, setSent] = React.useState(false) // temporary success state for animation
    const [sentOverlayOpen, setSentOverlayOpen] = React.useState(false)
    const [cooldownSeconds, setCooldownSeconds] = React.useState(0)
    const [cooldownDuration, setCooldownDuration] = React.useState(15)
    const [sendStreak, setSendStreak] = React.useState(0)
    const [sentMode, setSentMode] = React.useState<'anonymous' | 'username'>('anonymous')

    // Escalating cooldown schedule: 1st send -> 15s, 2nd -> 30s, 3rd -> 60s, 4th -> 120s, 5th+ -> 300s
    const COOLDOWN_STEPS = [15, 30, 60, 120, 300]
    const STREAK_RESET_MS = 10 * 60 * 1000 // Reset streak after 10 minutes idle

    const formatCooldown = (secs: number) => {
        if (secs < 60) return `${secs}s`
        const m = Math.floor(secs / 60)
        const s = secs % 60
        return s > 0 ? `${m}m ${s}s` : `${m}m`
    }
    const [quota, setQuota] = React.useState<{ remaining: number; limit: number } | null>(null)
    const [rateLimited, setRateLimited] = React.useState(false)
    const [sessionExpired, setSessionExpired] = React.useState(false)
    const [error, setError] = React.useState<string | null>(null)
    const [moderationWarning, setModerationWarning] = React.useState<string | null>(null)
    const [profileExists, setProfileExists] = React.useState<boolean | null>(null)
    const [profileError, setProfileError] = React.useState<string | null>(null)
    const [profileDisplayName, setProfileDisplayName] = React.useState<string | null>(null)
    const [checking, setChecking] = React.useState(true)
    const [checkAttempt, setCheckAttempt] = React.useState(0)

    // Isolated Feedback Auth State
    const [feedbackAuthActive, setFeedbackAuthActive] = React.useState(false)
    const [feedbackUser, setFeedbackUser] = React.useState<import('firebase/auth').User | null>(null)
    const [showAuthModal, setShowAuthModal] = React.useState(false)
    const [myUsername, setMyUsername] = React.useState<string | null>(null)
    const [isAuthLoading, setIsAuthLoading] = React.useState(false)
    // Eagerly check sessionStorage to prevent Login→Logout flicker
    const [restoringSession, setRestoringSession] = React.useState(() => {
        if (typeof window !== 'undefined') {
            return !!sessionStorage.getItem(`daretosend_feedback_auth_${username}`)
        }
        return false
    })

    // Track feedbackAuth user state independently from main auth
    React.useEffect(() => {
        const unsubscribe = feedbackAuth.onAuthStateChanged(u => setFeedbackUser(u))
        return () => unsubscribe()
    }, [])

    // History state
    const [history, setHistory] = React.useState<SentMessage[]>([])
    const [, setHistoryLoading] = React.useState(false)
    const [isMounted, setIsMounted] = React.useState(false)

    const maxLength = 1000

    // Load draft on mount
    React.useEffect(() => {
        setIsMounted(true)
        try {
            const storedDraft = localStorage.getItem(`daretosend_draft_${username}`)
            if (storedDraft) {
                setMessage(storedDraft)
            }
        } catch (e) {
            console.error("Failed to load draft from local storage", e)
        }
    }, [username])

    // Restore active escalating cooldown & send streak from localStorage on mount/refresh
    React.useEffect(() => {
        try {
            const raw = localStorage.getItem(`dts_cooldown_${username}`)
            if (!raw) return
            // Backward compatible: support legacy numeric timestamp or new JSON object
            if (raw.startsWith("{")) {
                const parsed = JSON.parse(raw) as { until?: number; duration?: number; count?: number; lastSendAt?: number }
                const isStreakExpired = parsed.lastSendAt && (Date.now() - parsed.lastSendAt > STREAK_RESET_MS)
                if (isStreakExpired) {
                    localStorage.removeItem(`dts_cooldown_${username}`)
                    setSendStreak(0)
                    return
                }
                if (typeof parsed.count === "number") setSendStreak(parsed.count)
                if (typeof parsed.duration === "number" && parsed.duration > 0) setCooldownDuration(parsed.duration)
                if (typeof parsed.until === "number") {
                    const remaining = Math.ceil((parsed.until - Date.now()) / 1000)
                    if (remaining > 0) setCooldownSeconds(remaining)
                }
            } else {
                const until = Number(raw)
                const remaining = Math.ceil((until - Date.now()) / 1000)
                if (remaining > 0) {
                    setCooldownDuration(15)
                    setCooldownSeconds(remaining)
                } else {
                    localStorage.removeItem(`dts_cooldown_${username}`)
                }
            }
        } catch { }
    }, [username, STREAK_RESET_MS])

    // Tick down the escalating cooldown timer cleanly
    React.useEffect(() => {
        if (cooldownSeconds <= 0) return
        const timer = setTimeout(() => {
            setCooldownSeconds((prev) => {
                const next = prev - 1
                if (next <= 0) {
                    setSent(false)
                    setSentOverlayOpen(false)
                    return 0
                }
                return next
            })
        }, 1000)
        return () => clearTimeout(timer)
    }, [cooldownSeconds])

    // Persist draft to localStorage on every change
    React.useEffect(() => {
        if (!isMounted) return
        try {
            if (message) {
                localStorage.setItem(`daretosend_draft_${username}`, message)
            } else {
                localStorage.removeItem(`daretosend_draft_${username}`)
            }
        } catch { }
    }, [message, username, isMounted])

    // Fetch history from Firestore when feedback session becomes active
    const fetchHistory = React.useCallback(async () => {
        if (!feedbackAuthActive) return
        setHistoryLoading(true)
        try {
            const res = await fetch(`/api/messages/sent-to/${encodeURIComponent(username)}`, {
                headers: { 'x-auth-context': 'feedback' }
            })
            if (res.ok) {
                const data = await res.json()
                setHistory(data.data?.messages ?? [])
            } else if (res.status === 401) {
                setHistory([])
                setFeedbackAuthActive(false)
                setSessionExpired(true)
                sessionStorage.removeItem(`daretosend_feedback_auth_${username}`)
            } else {
                console.error("Failed to fetch sent history:", res.status)
                setHistory([])
            }
        } catch {
            setHistory([])
        } finally {
            setHistoryLoading(false)
        }
    }, [feedbackAuthActive, username])

    React.useEffect(() => {
        fetchHistory()
    }, [fetchHistory])

    // Check if username exists (with cancellation guard for rapid route changes)
    React.useEffect(() => {
        let cancelled = false
        async function checkProfile() {
            setChecking(true)
            setProfileError(null)
            try {
                const res = await fetch(`/api/users/check/${encodeURIComponent(username)}`)
                if (cancelled) return
                if (res.ok) {
                    const data = await res.json()
                    if (cancelled) return
                    setProfileExists(true)
                    if (data.data?.displayName) {
                        setProfileDisplayName(data.data.displayName)
                    }
                } else if (res.status === 404) {
                    setProfileExists(false)
                } else if (res.status === 429) {
                    setProfileError("Too many requests right now. Please wait a moment and try again.")
                } else if (res.status === 403) {
                    setProfileError("Access check interrupted. Please refresh or try again.")
                } else {
                    setProfileError("We couldn't load this profile right now. Please try again.")
                }
            } catch {
                if (!cancelled) {
                    setProfileError("Connection error while checking this profile. Please try again.")
                }
            } finally {
                if (!cancelled) setChecking(false)
            }
        }
        checkProfile()
        return () => {
            cancelled = true
        }
    }, [username, checkAttempt])

    // Auto-restore feedback session from Firebase Auth + sessionStorage on refresh
    React.useEffect(() => {
        if (authLoading) return // Wait for Firebase to resolve
        if (feedbackAuthActive) {
            setRestoringSession(false)
            return
        }
        const persisted = sessionStorage.getItem(`daretosend_feedback_auth_${username}`)
        if (persisted && feedbackUser) {
            const restore = async () => {
                try {
                    const idToken = await feedbackUser.getIdToken()
                    const sessionRes = await fetch('/api/auth/session', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ idToken, authContext: "feedback" }),
                    })
                    if (!sessionRes.ok) {
                        const errBody = await sessionRes.json().catch(() => null)
                        console.error("Failed to restore feedback session cookie:", sessionRes.status, errBody)
                        sessionStorage.removeItem(`daretosend_feedback_auth_${username}`)
                        setFeedbackAuthActive(false)
                        return
                    }
                    const meRes = await fetch('/api/users/me', {
                        headers: { 'x-auth-context': 'feedback' }
                    })
                    if (meRes.ok) {
                        const meData = await meRes.json()
                        if (meData.data?.username) {
                            setMyUsername(meData.data.username)
                        }
                    }
                    setFeedbackAuthActive(true)
                } catch (e) {
                    console.error("Failed to restore feedback session", e)
                    sessionStorage.removeItem(`daretosend_feedback_auth_${username}`)
                } finally {
                    setRestoringSession(false)
                }
            }
            restore()
        } else {
            // No session to restore
            setRestoringSession(false)
        }
    }, [authLoading, username, feedbackUser, feedbackAuthActive])

    const handleIsolatedAuth = async (forceNewAccount = false) => {
        setIsAuthLoading(true)
        setError(null)
        try {
            if (forceNewAccount) {
                await signOut(feedbackAuth)
            }

            // Always open popup — use feedbackAuth's own user
            const provider = new GoogleAuthProvider()
            const result = await signInWithPopup(feedbackAuth, provider)
            const idToken = await result.user.getIdToken()
            const sessionRes = await fetch('/api/auth/session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ idToken, authContext: "feedback" }),
            })
            if (!sessionRes.ok) {
                const errBody = await sessionRes.json().catch(() => null)
                console.error("Feedback session creation failed:", sessionRes.status, errBody)
                throw new Error(errBody?.error || "Could not start your session. Please try signing in again.")
            }

            // After auth session is established, look up our profile username
            const meRes = await fetch('/api/users/me', {
                headers: { 'x-auth-context': 'feedback' }
            })
            if (meRes.ok) {
                const meData = await meRes.json()
                if (meData.data?.username) {
                    setMyUsername(meData.data.username)
                }
            }

            setFeedbackAuthActive(true)
            setSessionExpired(false)
            setShowAuthModal(false)
            sessionStorage.setItem(`daretosend_feedback_auth_${username}`, 'true')

            // Re-focus the textarea nicely if they weren't restricted
            setTimeout(() => {
                if (textareaRef.current) textareaRef.current.focus()
            }, 100)

        } catch (err: unknown) {
            console.error("Isolated Auth Error", err)
            setError(err instanceof Error ? err.message : "Authentication failed.")
        } finally {
            setIsAuthLoading(false)
        }
    }


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!message.trim() || message.length > maxLength || cooldownSeconds > 0 || rateLimited) return

        // Strict policy: Incognito sends NEVER force login.
        // Only Named sends require an authenticated session.
        if (!isIncognito && !feedbackAuthActive) {
            setShowAuthModal(true)
            return
        }

        setIsSubmitting(true)
        setError(null)
        setSessionExpired(false)

        try {
            const mode = isIncognito ? "anonymous" : "username"
            const res = await fetch('/api/messages/send', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-auth-context': 'feedback'
                },
                body: JSON.stringify({
                    receiverUsername: username,
                    content: message.trim(),
                    identityMode: mode,
                    displayName: null,
                    website: honeypot,
                })
            })
            const data = await res.json()
            if (!res.ok) {
                if (res.status === 429) {
                    setRateLimited(true)
                    setError(null)
                    return
                }
                if (res.status === 401) {
                    setSessionExpired(true)
                    setFeedbackAuthActive(false)
                    sessionStorage.removeItem(`daretosend_feedback_auth_${username}`)
                    setError(null)
                    return
                }
                if (res.status === 400 && data.error?.includes("receiverId")) {
                    setProfileExists(false)
                    return
                }
                setError(data.error || "Failed to send message")
                return
            }

            // Success — update quota & refetch history from Firestore
            if (data.data?.quota) {
                setQuota({
                    remaining: data.data.quota.remaining,
                    limit: data.data.quota.limit,
                })
                setRateLimited(data.data.quota.remaining <= 0)
            }
            fetchHistory()
            // Escalate cooldown dynamically on repeated sends (resets after 10 min idle)
            let prevCount = 0
            try {
                const raw = localStorage.getItem(`dts_cooldown_${username}`)
                if (raw?.startsWith("{")) {
                    const parsed = JSON.parse(raw) as { count?: number; lastSendAt?: number }
                    const isExpired = parsed.lastSendAt && (Date.now() - parsed.lastSendAt > STREAK_RESET_MS)
                    if (!isExpired && typeof parsed.count === "number") {
                        prevCount = parsed.count
                    }
                }
            } catch { }
            const nextCount = prevCount + 1
            const nextDuration = COOLDOWN_STEPS[Math.min(nextCount - 1, COOLDOWN_STEPS.length - 1)]

            setSendStreak(nextCount)
            setCooldownDuration(nextDuration)
            setSentMode(mode)
            setSent(true)
            setSentOverlayOpen(true)
            setCooldownSeconds(nextDuration)
            setMessage("")
            try {
                localStorage.setItem(
                    `dts_cooldown_${username}`,
                    JSON.stringify({
                        until: Date.now() + nextDuration * 1000,
                        duration: nextDuration,
                        count: nextCount,
                        lastSendAt: Date.now(),
                    })
                )
            } catch { }

            // Show moderation warning if any
            if (data.data?.warning) {
                setModerationWarning(data.data.warning)
                setTimeout(() => setModerationWarning(null), 8000)
            }

        } catch {
            setError("Something went wrong. Please check your connection and try again.")
        } finally {
            setIsSubmitting(false)
        }
    }

    if (checking) {
        return <DtsPageLoader className="min-h-dvh bg-background" size="lg" />
    }

    if (profileError) {
        return (
            <div className="min-h-dvh flex flex-col bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-clip">
                <header className="h-16 sm:h-20 w-full px-4 sm:px-6 lg:px-10 xl:px-12 flex items-center justify-between border-b border-border/60 shrink-0">
                    <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-lg sm:text-xl text-foreground hover:opacity-80 transition-opacity">
                        <DtsLogo size={32} variant="tile" />
                        DareToSend
                    </Link>
                    <Link href="/login">
                        <Button variant="secondary" size="sm" className="rounded-full px-5 font-semibold">
                            Sign in
                        </Button>
                    </Link>
                </header>

                <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-16 sm:py-24 relative">
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        className="relative z-10 w-full max-w-xl text-center space-y-6"
                    >
                        <div className="space-y-3">
                            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground">
                                Couldn&apos;t Load Profile
                            </h1>
                            <p className="text-base sm:text-lg text-muted-foreground max-w-md mx-auto leading-relaxed break-words">
                                {profileError}
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                            <Button
                                size="lg"
                                className="w-full sm:w-auto rounded-full px-8 h-12 text-base font-semibold"
                                onClick={() => setCheckAttempt((n) => n + 1)}
                            >
                                Try Again
                            </Button>
                            <Link href="/" className="w-full sm:w-auto">
                                <Button variant="outline" size="lg" className="w-full sm:w-auto rounded-full px-8 h-12 text-base font-medium">
                                    Back to Home
                                </Button>
                            </Link>
                        </div>
                    </motion.div>
                </main>

                <footer className="border-t border-border/60 py-6 px-4 sm:px-6 lg:px-10 xl:px-12 mt-auto">
                    <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-medium text-muted-foreground">
                        <span>© {new Date().getFullYear()} DareToSend.</span>
                        <div className="flex items-center gap-5">
                            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
                            <Link href="/legal/terms" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">Terms</Link>
                            <Link href="/legal/privacy" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">Privacy</Link>
                        </div>
                    </div>
                </footer>
            </div>
        )
    }

    if (profileExists === false) {
        return (
            <div className="min-h-dvh flex flex-col bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-clip">
                {/* Top Navbar */}
                <header className="h-16 sm:h-20 w-full px-4 sm:px-6 lg:px-10 xl:px-12 flex items-center justify-between border-b border-border/60 shrink-0">
                    <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-lg sm:text-xl text-foreground hover:opacity-80 transition-opacity">
                        <DtsLogo size={32} variant="tile" />
                        DareToSend
                    </Link>
                    <Link href="/login">
                        <Button variant="secondary" size="sm" className="rounded-full px-5 font-semibold">
                            Sign in
                        </Button>
                    </Link>
                </header>

                {/* Open full-page content */}
                <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-16 sm:py-24 relative">
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        className="relative z-10 w-full max-w-xl text-center space-y-6"
                    >
                        <div className="space-y-3">
                            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground">
                                User Not Found
                            </h1>
                            <p className="text-base sm:text-lg text-muted-foreground max-w-md mx-auto leading-relaxed break-words">
                                The profile <span className="font-semibold text-foreground">@{username}</span> does not exist or has been removed.
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                            <Link href="/" className="w-full sm:w-auto">
                                <Button size="lg" className="w-full sm:w-auto rounded-full px-8 h-12 text-base font-semibold">
                                    Create Your Own Link
                                </Button>
                            </Link>
                            <Link href="/login" className="w-full sm:w-auto">
                                <Button variant="outline" size="lg" className="w-full sm:w-auto rounded-full px-8 h-12 text-base font-medium">
                                    Go to Login
                                </Button>
                            </Link>
                        </div>
                    </motion.div>
                </main>

                {/* Minimal Footer */}
                <footer className="border-t border-border/60 py-6 px-4 sm:px-6 lg:px-10 xl:px-12 mt-auto">
                    <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-medium text-muted-foreground">
                        <span>© {new Date().getFullYear()} DareToSend.</span>
                        <div className="flex flex-wrap justify-center gap-4">
                            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
                            <Link href="/legal/terms" className="hover:text-foreground transition-colors">Terms</Link>
                            <Link href="/legal/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
                        </div>
                    </div>
                </footer>
            </div>
        )
    }

    return (
        <div className="min-h-dvh lg:h-dvh bg-background text-foreground selection:bg-primary selection:text-primary-foreground relative overflow-x-clip lg:overflow-hidden flex flex-col">
            {/* Ambient background elements (clipped so they never add scroll height) */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
                <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[120px] opacity-50 mix-blend-screen" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-600/5 rounded-full blur-[120px] opacity-40 mix-blend-screen" />
            </div>

            {/* Isolated Feedback Auth Modal */}
            <AnimatePresence>
                {showAuthModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            className="w-full max-w-md bg-card border border-border/50 shadow-2xl rounded-3xl p-5 sm:p-8 relative overflow-hidden ring-1 ring-border/20 max-h-[90dvh] overflow-y-auto overscroll-contain"
                        >
                            <div className="flex items-start justify-between gap-3 mb-2">
                                <h2 className="text-xl sm:text-2xl font-bold min-w-0">Login to Send</h2>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAuthModal(false)
                                        setError(null)
                                    }}
                                    disabled={isAuthLoading}
                                    className="shrink-0 min-h-[40px] px-2 -mt-1 -mr-2 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                                >
                                    Cancel
                                </button>
                            </div>
                            <p className="text-sm sm:text-base text-muted-foreground mb-6 sm:mb-8 leading-relaxed">
                                To prevent abuse, you must be logged in to send messages.
                                <br />Your identity will remain <strong className="text-foreground">{isIncognito ? "anonymous" : "visible"}</strong> to the recipient based on your selection.
                            </p>

                            {error && (
                                <div className="mb-6 p-3.5 sm:p-4 rounded-xl bg-destructive/10 text-destructive text-sm flex items-start gap-3 border border-destructive/20 break-words">
                                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                                    <p className="min-w-0">{error}</p>
                                </div>
                            )}

                            {feedbackUser ? (
                                <div className="space-y-3 sm:space-y-4">
                                    <Button
                                        onClick={() => handleIsolatedAuth(false)}
                                        disabled={isAuthLoading}
                                        className="w-full min-h-12 h-auto py-3 px-4 rounded-xl font-medium text-sm sm:text-base shadow-md group relative overflow-hidden whitespace-normal break-words text-center"
                                    >
                                        {isAuthLoading ? <DtsInlineLoader size={20} /> : (
                                            <>
                                                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
                                                <span className="relative z-10 break-all sm:break-normal">
                                                    Continue as {feedbackUser.email || feedbackUser.displayName}
                                                </span>
                                            </>
                                        )}
                                    </Button>
                                    <button
                                        type="button"
                                        onClick={() => handleIsolatedAuth(true)}
                                        disabled={isAuthLoading}
                                        className="w-full min-h-[44px] text-center text-sm text-muted-foreground hover:text-foreground transition-colors font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-md py-2"
                                    >
                                        Use a different account
                                    </button>
                                </div>
                            ) : (
                                <Button
                                    onClick={() => handleIsolatedAuth(true)}
                                    disabled={isAuthLoading}
                                    className="w-full min-h-12 rounded-xl font-medium text-sm sm:text-base shadow-md hover:shadow-lg transition-all"
                                >
                                    {isAuthLoading ? <DtsInlineLoader size={20} /> : "Sign in with Google"}
                                </Button>
                            )}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Full-Screen Centered Post-Send 15s Cooldown Overlay */}
            <AnimatePresence>
                {sentOverlayOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-background/90 backdrop-blur-md px-6 text-center"
                        role="dialog"
                        aria-modal="true"
                        aria-live="polite"
                        aria-label="Message sent confirmation"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.92, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -8 }}
                            transition={{ type: "spring", stiffness: 300, damping: 26 }}
                            className="w-full max-w-md flex flex-col items-center space-y-6"
                        >
                            {/* Animated Check Circle */}
                            <motion.div
                                initial={{ scale: 0.6, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ type: "spring", stiffness: 340, damping: 20, delay: 0.05 }}
                                className="h-20 w-20 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    className="h-10 w-10 text-green-600 dark:text-green-400"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <motion.path
                                        d="M5 13l4 4L19 7"
                                        initial={{ pathLength: 0 }}
                                        animate={{ pathLength: 1 }}
                                        transition={{ duration: 0.45, delay: 0.15, ease: "easeOut" }}
                                    />
                                </svg>
                            </motion.div>

                            <div className="space-y-2">
                                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                                    Message Sent
                                </h2>
                                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                                    Delivered {sentMode === 'anonymous' ? 'anonymously' : 'publicly'} to{" "}
                                    <span className="font-semibold text-foreground">
                                        {profileDisplayName || `@${username}`}
                                    </span>
                                </p>
                                {quota && (
                                    <p className="text-xs font-mono text-muted-foreground pt-1">
                                        {quota.remaining} / {quota.limit} sends remaining today
                                    </p>
                                )}
                            </div>

                            {/* Dynamic Escalating Cooldown Progress Bar */}
                            <div className="w-full space-y-2.5 pt-2">
                                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                                    <motion.div
                                        className="h-full bg-foreground rounded-full origin-left"
                                        initial={{ scaleX: 1 }}
                                        animate={{ scaleX: cooldownDuration > 0 ? cooldownSeconds / cooldownDuration : 0 }}
                                        transition={{ duration: 0.85, ease: "linear" }}
                                    />
                                </div>
                                <p className="text-xs sm:text-sm font-mono text-muted-foreground tabular-nums">
                                    {cooldownSeconds > 0
                                        ? `Next send unlocked in ${formatCooldown(cooldownSeconds)}`
                                        : "Ready to send another message"}
                                </p>
                                {sendStreak > 1 && cooldownSeconds > 0 && (
                                    <p className="text-[11px] font-mono text-muted-foreground/70">
                                        Cooldown increased to {formatCooldown(cooldownDuration)} to prevent spam
                                    </p>
                                )}
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                size="lg"
                                onClick={() => setSentOverlayOpen(false)}
                                className="rounded-full px-8 h-11 font-semibold mt-2"
                            >
                                {cooldownSeconds > 0 ? "Close" : "Send another"}
                            </Button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Top Navbar */}
            <header className="min-h-14 sm:min-h-16 w-full px-4 sm:px-6 lg:px-10 xl:px-12 pt-[env(safe-area-inset-top)] flex items-center justify-between gap-2 shrink-0 relative z-10 border-b border-border/50">
                <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-base sm:text-lg text-foreground hover:opacity-80 transition-opacity min-w-0 shrink">
                    <DtsLogo size={30} variant="tile" />
                    <span className="truncate">DareToSend</span>
                </Link>
                <div className="flex items-center gap-2 sm:gap-4 md:gap-6 shrink-0">
                    <div className="text-xs xl:text-sm font-mono text-muted-foreground hidden lg:block rounded-full bg-muted/40 px-3 py-1 border border-border/50 whitespace-nowrap">
                        SECURE • ANONYMOUS • ENCRYPTED
                    </div>

                    {isAuthLoading || restoringSession ? (
                        <div className="h-9 w-20 sm:w-24 bg-muted animate-pulse rounded-full" />
                    ) : (
                        feedbackAuthActive ? (
                            <Button variant="ghost" size="sm" className="rounded-full min-h-[40px] px-3 sm:px-5 font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all" onClick={async () => {
                                setFeedbackAuthActive(false)
                                setMyUsername(null)
                                setMessage("")
                                setError(null)
                                setSent(false)
                                setHistory([])
                                sessionStorage.removeItem(`daretosend_feedback_auth_${username}`)
                                await signOut(feedbackAuth)
                                await fetch('/api/auth/session?authContext=feedback', { method: 'DELETE' })
                            }}>
                                <LogOut className="w-4 h-4 sm:mr-2 shrink-0" />
                                <span className="hidden xs:inline sm:inline ml-1.5 sm:ml-0">Logout</span>
                            </Button>
                        ) : (
                            <Button variant="secondary" size="sm" className="rounded-full min-h-[40px] px-4 sm:px-5 font-semibold shadow-sm" onClick={() => setShowAuthModal(true)}>
                                Login
                            </Button>
                        )
                    )}
                </div>
            </header>

            {/* Middle Content 60/40 Split */}
            <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-5 sm:py-6 relative z-10 lg:min-h-0">
                <div className="grid grid-cols-1 lg:grid-cols-[60fr_40fr] gap-8 lg:gap-12 items-stretch lg:h-full">

                    {/* Left Column (60%): Composer */}
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        className="flex flex-col lg:h-full min-w-0 lg:min-h-0"
                    >
                        <div className="space-y-2 shrink-0 mb-4 sm:mb-5">
                            <h1 className="text-[1.75rem] sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.1] break-words [text-wrap:balance]">
                                Send feedback to <br />
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-500">
                                    {profileDisplayName ? profileDisplayName : `@${username}`}
                                </span>
                            </h1>
                            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-lg">
                                Share your honest thoughts. This space is moderated to ensure constructive, abuse-free communication.
                            </p>
                        </div>

                        <div ref={composerRef} className="min-h-[260px] lg:min-h-0 lg:flex-1 flex flex-col relative border-t border-border/60 pt-4">
                            {restoringSession ? (
                                <div className="flex flex-col h-full w-full p-4 sm:p-6 animate-pulse">
                                    <div className="flex-1 min-h-[140px] bg-muted/50 rounded-2xl mb-4" />
                                    <div className="h-4 w-48 sm:w-64 max-w-full bg-muted/50 rounded-full mb-6" />
                                    <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-t border-border/30">
                                        <div className="h-10 w-44 sm:w-48 bg-muted/50 rounded-xl" />
                                        <div className="h-11 w-32 sm:w-36 bg-muted/50 rounded-xl" />
                                    </div>
                                </div>
                            ) : feedbackAuthActive && myUsername === username ? (
                                <div className="flex-1 min-h-[280px] sm:min-h-[320px] flex flex-col items-center justify-center px-3 py-8 sm:p-8 text-center">
                                    <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center mb-5 sm:mb-6">
                                        <AlertTriangle className="h-7 w-7 sm:h-8 sm:w-8 text-destructive" />
                                    </div>
                                    <h3 className="text-xl sm:text-2xl font-bold mb-2 text-foreground">Self-Send Restricted</h3>
                                    <p className="text-sm sm:text-base text-muted-foreground max-w-sm mb-6 sm:mb-8 leading-relaxed">
                                        You cannot send feedback to your own profile. This space is intended for collecting messages from others.
                                    </p>
                                    <Link href="/dashboard" className="w-full sm:w-auto">
                                        <Button className="w-full sm:w-auto rounded-full px-8 shadow-sm min-h-[44px] h-11 font-semibold">
                                            Go to your dashboard
                                        </Button>
                                    </Link>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="relative z-10 flex flex-col h-full w-full">
                                    {/* Hidden honeypot field to silently trap spam bots */}
                                    <input
                                        type="text"
                                        name="website"
                                        value={honeypot}
                                        onChange={(e) => setHoneypot(e.target.value)}
                                        tabIndex={-1}
                                        autoComplete="off"
                                        aria-hidden="true"
                                        className="absolute -left-[9999px] h-0 w-0 opacity-0 pointer-events-none"
                                    />

                                    <div className="pb-2 flex-1 min-h-0 relative flex flex-col">
                                        <textarea
                                            id="feedback-message"
                                            name="message"
                                            ref={textareaRef}
                                            placeholder="Type your message here..."
                                            className="min-h-[160px] sm:min-h-[180px] lg:min-h-0 flex-1 h-full w-full resize-none text-base bg-muted/20 border border-border/70 rounded-xl outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 p-4 placeholder:text-muted-foreground/50 text-foreground transition-colors"
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            maxLength={maxLength}
                                            disabled={rateLimited || isSubmitting || cooldownSeconds > 0}
                                            autoFocus
                                        />

                                        {/* Identity Mode Helper Text */}
                                        <div className="mt-3 px-1 sm:px-3 flex items-center justify-between text-xs sm:text-sm">
                                            <AnimatePresence mode="wait">
                                                {isIncognito ? (
                                                    <motion.p
                                                        key="incog"
                                                        initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
                                                        className="text-muted-foreground flex items-start sm:items-center gap-2 min-w-0"
                                                    >
                                                        <ShieldAlert className="w-4 h-4 text-purple-500 shrink-0 mt-0.5 sm:mt-0" />
                                                        <span className="min-w-0 break-words">Your identity will not be revealed to the recipient.</span>
                                                    </motion.p>
                                                ) : (
                                                    <motion.p
                                                        key="named"
                                                        initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
                                                        className="text-muted-foreground flex items-start sm:items-center gap-2 min-w-0"
                                                    >
                                                        <User className="w-4 h-4 text-primary shrink-0 mt-0.5 sm:mt-0" />
                                                        <span className="min-w-0 break-words">Your username will be visible to the recipient.</span>
                                                    </motion.p>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    </div>

                                    {/* Inline Status Banners (Never overflow mobile) */}
                                    <AnimatePresence initial={false}>
                                        {sent && cooldownSeconds > 0 && !sentOverlayOpen && (
                                            <motion.div
                                                key="sent-banner"
                                                initial={{ opacity: 0, y: 6, height: 0 }}
                                                animate={{ opacity: 1, y: 0, height: "auto" }}
                                                exit={{ opacity: 0, y: -4, height: 0 }}
                                                transition={{ duration: 0.25, ease: "easeOut" }}
                                                className="overflow-hidden"
                                            >
                                                <div className="mt-2 px-3.5 py-2.5 rounded-xl bg-green-500/10 border border-green-500/20 text-green-700 dark:text-green-400 text-sm font-medium flex flex-wrap items-center justify-between gap-2">
                                                    <span className="flex items-center gap-2">
                                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                                        Sent {sentMode === 'anonymous' ? 'anonymously' : 'publicly'} — cooldown {formatCooldown(cooldownSeconds)}
                                                    </span>
                                                    {quota && (
                                                        <span className="text-xs font-mono opacity-80">
                                                            {quota.remaining} / {quota.limit} left today
                                                        </span>
                                                    )}
                                                </div>
                                            </motion.div>
                                        )}
                                        {rateLimited && (
                                            <motion.div
                                                key="rate-limit-banner"
                                                initial={{ opacity: 0, y: 6, height: 0 }}
                                                animate={{ opacity: 1, y: 0, height: "auto" }}
                                                exit={{ opacity: 0, y: -4, height: 0 }}
                                                className="overflow-hidden"
                                            >
                                                <div className="mt-2 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400 text-sm font-medium flex items-center gap-2">
                                                    <Clock className="w-4 h-4 shrink-0" />
                                                    Daily send limit reached. Resets at 00:00 UTC.
                                                </div>
                                            </motion.div>
                                        )}
                                        {sessionExpired && (
                                            <motion.div
                                                key="session-expired-banner"
                                                initial={{ opacity: 0, y: 6, height: 0 }}
                                                animate={{ opacity: 1, y: 0, height: "auto" }}
                                                exit={{ opacity: 0, y: -4, height: 0 }}
                                                className="overflow-hidden"
                                            >
                                                <div className="mt-2 px-3.5 py-2.5 rounded-xl bg-destructive/10 border border-destructive/25 text-destructive text-sm font-medium flex flex-wrap items-center justify-between gap-2">
                                                    <span className="flex items-center gap-2">
                                                        <AlertTriangle className="w-4 h-4 shrink-0" />
                                                        Session expired — your draft is saved.
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowAuthModal(true)}
                                                        className="text-xs font-semibold underline underline-offset-2 hover:opacity-80"
                                                    >
                                                        Sign in again
                                                    </button>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Bottom Toolbar */}
                                    <div className="pt-3 sm:pt-4 pb-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-border/50 shrink-0 mt-3">

                                        <div className="flex bg-muted/40 rounded-xl p-1 border border-border/60 w-full sm:w-auto">
                                            <button
                                                type="button"
                                                onClick={() => setIsIncognito(true)}
                                                className={`relative flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${isIncognito ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                                            >
                                                {isIncognito && (
                                                    <motion.div
                                                        layoutId="identity-toggle-pill"
                                                        className="absolute inset-0 bg-background rounded-lg shadow-sm border border-border/60"
                                                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                                                    />
                                                )}
                                                <ShieldAlert className="w-4 h-4 relative z-10" />
                                                <span className="relative z-10">Incognito</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setIsIncognito(false)}
                                                className={`relative flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${!isIncognito ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                                            >
                                                {!isIncognito && (
                                                    <motion.div
                                                        layoutId="identity-toggle-pill"
                                                        className="absolute inset-0 bg-background rounded-lg shadow-sm border border-border/60"
                                                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                                                    />
                                                )}
                                                <User className="w-4 h-4 relative z-10" />
                                                <span className="relative z-10">Named</span>
                                            </button>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
                                            <div className="flex flex-col items-start sm:items-end">
                                                <div className={`text-xs font-mono font-medium tracking-wider flex items-center gap-1 ${message.length > maxLength * 0.95 ? "text-destructive" : message.length > maxLength * 0.85 ? "text-amber-600" : "text-muted-foreground/70"}`}>
                                                    <span className={message.length > 0 ? "text-foreground" : ""}>{message.length}</span>
                                                    <span>/</span>
                                                    <span>{maxLength}</span>
                                                </div>
                                                {quota && !rateLimited && (
                                                    <span className="text-[11px] font-mono text-muted-foreground/70">
                                                        {quota.remaining} left today
                                                    </span>
                                                )}
                                            </div>

                                            <Button
                                                type="submit"
                                                size="lg"
                                                className={`rounded-xl px-6 sm:px-7 h-11 font-bold transition-all text-sm sm:text-base min-w-[132px] overflow-hidden ${sent && cooldownSeconds > 0 ? "bg-green-600 hover:bg-green-600 text-white" : ""}`}
                                                disabled={!message.trim() || message.length > maxLength || isSubmitting || rateLimited || cooldownSeconds > 0}
                                            >
                                                <AnimatePresence mode="wait" initial={false}>
                                                    {isSubmitting ? (
                                                        <motion.span
                                                            key="sending"
                                                            initial={{ opacity: 0, y: 8 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: -8 }}
                                                            transition={{ duration: 0.16 }}
                                                            className="flex items-center gap-2"
                                                        >
                                                            <DtsInlineLoader size={16} />
                                                            Sending...
                                                        </motion.span>
                                                    ) : cooldownSeconds > 0 ? (
                                                        <motion.span
                                                            key="cooldown"
                                                            initial={{ opacity: 0, scale: 0.9 }}
                                                            animate={{ opacity: 1, scale: 1 }}
                                                            exit={{ opacity: 0, scale: 0.9 }}
                                                            transition={{ type: "spring", stiffness: 360, damping: 26 }}
                                                            className="flex items-center gap-2 tabular-nums"
                                                        >
                                                            <Clock className="w-4 h-4" />
                                                            Wait {formatCooldown(cooldownSeconds)}
                                                        </motion.span>
                                                    ) : (
                                                        <motion.span
                                                            key="idle"
                                                            initial={{ opacity: 0, y: 8 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: -8 }}
                                                            transition={{ duration: 0.16 }}
                                                            className="flex items-center gap-2"
                                                        >
                                                            <Send className="w-4 h-4" />
                                                            Dispatch
                                                        </motion.span>
                                                    )}
                                                </AnimatePresence>
                                            </Button>
                                        </div>
                                    </div>
                                </form>
                            )}
                        </div>

                        <AnimatePresence>
                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    className="p-4 mt-6 bg-destructive/10 border border-destructive/30 rounded-2xl text-destructive text-sm font-medium flex items-center gap-3 shrink-0"
                                >
                                    <AlertTriangle className="w-5 h-5" />
                                    {error}
                                </motion.div>
                            )}
                        </AnimatePresence>

                    </motion.div>

                    <AnimatePresence>
                        {moderationWarning && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="p-4 mt-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-600 dark:text-amber-500 text-sm font-medium flex items-start gap-3 shrink-0"
                            >
                                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                                <p className="leading-relaxed">{moderationWarning}</p>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Right Column (40%): History */}
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: 0.06, ease: "easeOut" }}
                        className="flex flex-col lg:h-full pt-6 lg:pt-0 lg:pl-8 border-t lg:border-t-0 lg:border-l border-border/50 lg:min-h-0 min-w-0 pb-6 lg:pb-0"
                    >
                        <div className="flex items-center gap-2.5 mb-3 shrink-0">
                            <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                            <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground">Recent Messages</h2>
                        </div>

                        <div className="flex-1 relative overflow-hidden pt-2 border-t border-border/60">
                            {!isMounted ? (
                                <div className="animate-pulse space-y-4 p-4">
                                    <div className="h-24 bg-muted/50 rounded-2xl" />
                                    <div className="h-32 bg-muted/50 rounded-2xl" />
                                </div>
                            ) : !feedbackAuthActive ? (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="h-full flex flex-col items-center justify-center text-center py-10 px-4 gap-3"
                                >
                                    <div className="w-11 h-11 rounded-full bg-muted/60 flex items-center justify-center">
                                        <LogOut className="w-5 h-5 text-muted-foreground/70 ml-0.5" />
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-foreground font-semibold text-sm">Login Required</p>
                                        <p className="text-sm text-muted-foreground max-w-[220px]">Sign in to view your sent messages history.</p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="rounded-full min-h-[40px] px-5 mt-1 font-semibold"
                                        onClick={() => setShowAuthModal(true)}
                                    >
                                        Sign in to view history
                                    </Button>
                                </motion.div>
                            ) : history.length === 0 ? (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="h-full flex flex-col items-center justify-center text-center px-4 py-10 sm:p-8"
                                >
                                    <div className="w-12 h-12 rounded-full bg-background border shadow-sm flex items-center justify-center mb-4">
                                        <Sparkles className="w-5 h-5 text-muted-foreground/60" />
                                    </div>
                                    <p className="text-sm sm:text-base text-muted-foreground font-medium">No messages sent yet</p>
                                    <p className="text-xs sm:text-sm text-muted-foreground/60 mt-1 max-w-[220px]">Messages you send from this account will appear here.</p>
                                </motion.div>
                            ) : (
                                <div className="space-y-3 h-full overflow-y-auto overscroll-contain p-1 sm:p-2 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
                                    <AnimatePresence initial={false}>
                                        {history.map((msg) => (
                                            <motion.div
                                                key={msg.id}
                                                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                                                className="bg-card border shadow-sm rounded-2xl p-4 sm:p-5 hover:bg-accent/50 transition-colors group relative overflow-hidden shrink-0"
                                            >
                                                {/* subtle gradient strip on the left based on identity */}
                                                <div className={`absolute left-0 top-0 bottom-0 w-1 ${msg.identityMode === 'anonymous' ? 'bg-purple-500/80' : 'bg-primary/80'}`} />

                                                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs font-mono">
                                                    <span className={`flex items-center gap-1.5 px-2 py-1 rounded-md font-medium ${msg.identityMode === 'anonymous' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' : 'bg-primary/10 text-primary'}`}>
                                                        {msg.identityMode === 'anonymous' ? <ShieldAlert className="w-3 h-3" /> : <User className="w-3 h-3" />}
                                                        {msg.identityMode === 'anonymous' ? 'Incognito' : 'Named'}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        {msg.createdAt ? formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true }) : 'just now'}
                                                    </span>
                                                </div>
                                                <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap break-words">
                                                    {msg.content}
                                                </p>
                                                <div className="mt-4 pt-3 border-t flex flex-wrap items-center justify-between gap-2">
                                                    <span className="text-[11px] text-muted-foreground font-medium flex flex-wrap items-center gap-1 min-w-0">
                                                        Sent {msg.identityMode === 'anonymous' ? 'anonymously' : 'publicly'} to <span className="text-foreground font-bold truncate max-w-[160px]">{profileDisplayName || `@${username}`}</span>
                                                    </span>
                                                    <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200 ease-out shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(msg.content)
                                                                setCopiedId(msg.id)
                                                                setTimeout(() => setCopiedId(null), 1500)
                                                            }}
                                                            className="min-h-[38px] min-w-[38px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                                                            title="Copy message"
                                                            aria-label="Copy message"
                                                        >
                                                            {copiedId === msg.id ? <CheckCircle2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-green-500" /> : <Copy className="w-4 h-4 sm:w-3.5 sm:h-3.5" />}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setMessage(msg.content)
                                                                requestAnimationFrame(() => {
                                                                    if (textareaRef.current) {
                                                                        textareaRef.current.focus({ preventScroll: true })
                                                                        textareaRef.current.selectionStart = textareaRef.current.value.length
                                                                        textareaRef.current.selectionEnd = textareaRef.current.value.length
                                                                    }
                                                                })
                                                            }}
                                                            className="min-h-[38px] min-w-[38px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                                                            title="Edit & Resend"
                                                            aria-label="Edit and resend message"
                                                        >
                                                            <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                </div>
                            )}
                        </div>
                    </motion.div>

                </div>
            </main>

            {/* Bottom Footer */}
            <footer className="min-h-12 sm:min-h-14 w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-3 sm:py-0 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-x-4 gap-y-2 shrink-0 border-t border-border/40 text-xs sm:text-sm text-muted-foreground">
                <p>© {new Date().getFullYear()} DareToSend</p>
                <div className="flex flex-wrap gap-5 sm:gap-6">
                    <Link href="/legal/terms" target="_blank" className="hover:text-foreground transition-colors">Terms</Link>
                    <Link href="/legal/privacy" target="_blank" className="hover:text-foreground transition-colors">Privacy</Link>
                </div>
            </footer>
        </div>
    )
}
