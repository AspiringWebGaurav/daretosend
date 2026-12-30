"use client"
import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { DtsLogo } from "@/components/ui/DtsLogo"
import { startRouteLoader } from "@/components/layout/NavigationLoader"

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter()

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-clip">
      <header className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-10 xl:px-12 border-b border-border/40 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-base sm:text-lg">
          <DtsLogo size={26} variant="tile" />
          DareToSend
        </Link>
        <nav className="flex items-center gap-3 sm:gap-4 text-sm font-medium">
          <Link href="/login" className="text-muted-foreground hover:text-foreground transition-colors hidden sm:inline">
            Login
          </Link>
          <Button size="sm" onClick={() => { startRouteLoader(); router.push("/login?reason=claim") }}>
            Get Your Link
          </Button>
        </nav>
      </header>

      <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 sm:py-12 md:py-16">
        <div className="max-w-none break-words text-[15px] sm:text-base leading-relaxed text-foreground/90 [&_h1]:text-2xl sm:[&_h1]:text-4xl [&_h1]:font-bold [&_h1]:tracking-tight [&_h1]:text-foreground [&_h1]:mb-2 [&_h2]:text-lg sm:[&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-4 [&_p]:text-muted-foreground [&_ul]:list-disc [&_ul]:pl-5 sm:[&_ul]:pl-6 [&_ul]:mb-4 [&_ul]:space-y-1.5 [&_ul]:text-muted-foreground [&_ol]:list-decimal [&_ol]:pl-5 sm:[&_ol]:pl-6 [&_ol]:mb-4 [&_ol]:space-y-1.5 [&_ol]:text-muted-foreground [&_li]:leading-relaxed [&_strong]:font-semibold [&_strong]:text-foreground [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:opacity-80">
          {children}
        </div>
      </main>

      <footer className="border-t border-border/40 py-6 px-4 sm:px-6 lg:px-10 xl:px-12 mt-auto">
        <div className="w-full flex flex-col lg:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-muted-foreground">
          <span>© {new Date().getFullYear()} DareToSend &bull; <a href="mailto:hello@gauravpatil.site" className="hover:text-foreground transition-colors">hello@gauravpatil.site</a></span>
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            <Link href="/legal/terms" className="hover:text-foreground transition-colors">Terms</Link>
            <Link href="/legal/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
            <Link href="/legal/acceptable-use" className="hover:text-foreground transition-colors">Acceptable Use</Link>
            <Link href="/legal/moderation-policy" className="hover:text-foreground transition-colors">Moderation</Link>
            <Link href="/legal/security" className="hover:text-foreground transition-colors">Security</Link>
            <Link href="/legal/data-retention" className="hover:text-foreground transition-colors">Data Retention</Link>
            <Link href="/legal/disclaimer" className="hover:text-foreground transition-colors">Disclaimer</Link>
            <Link href="/legal/license" className="hover:text-foreground transition-colors">License</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
