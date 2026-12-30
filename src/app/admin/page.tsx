"use client"
import * as React from "react"
import { motion } from "framer-motion"
import { Users, AlertTriangle, ShieldCheck, Mail } from "lucide-react"
import { DtsPageLoader } from "@/components/ui/DtsLoader"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

interface Stats {
    totalUsers: number
    totalMessages: number
    pendingModeration: number
    bannedUsers: number
}

interface UserItem {
    id: string
    email: string
    displayName: string
    username: string | null
    status: string
    role: string
    createdAt: { _seconds?: number } | string | null
}

export default function AdminOverview() {
    const [stats, setStats] = React.useState<Stats | null>(null)
    const [users, setUsers] = React.useState<UserItem[]>([])
    const [loading, setLoading] = React.useState(true)

    React.useEffect(() => {
        async function fetchData() {
            try {
                const [statsRes, usersRes] = await Promise.all([
                    fetch("/api/admin/stats"),
                    fetch("/api/admin/users/list"),
                ])
                if (statsRes.ok) {
                    const s = await statsRes.json()
                    setStats(s.data)
                }
                if (usersRes.ok) {
                    const u = await usersRes.json()
                    setUsers((u.data || []).slice(0, 5))
                }
            } catch {
                // silent
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [])

    if (loading) {
        return <DtsPageLoader />
    }

    const statCards = [
        { title: "Total Users", value: stats?.totalUsers ?? 0, icon: Users },
        { title: "Total Messages", value: stats?.totalMessages ?? 0, icon: Mail },
        { title: "Moderation Queue", value: stats?.pendingModeration ?? 0, icon: AlertTriangle, alert: (stats?.pendingModeration ?? 0) > 0 },
        { title: "Banned Users", value: stats?.bannedUsers ?? 0, icon: ShieldCheck },
    ]

    return (
        <div className="space-y-6 sm:space-y-8">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Analytics Overview</h1>
                <p className="text-muted-foreground mt-2">Monitor platform metrics, user growth, and moderation queues.</p>
            </div>

            <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-border py-6">
                {statCards.map((stat, i) => (
                    <motion.div
                        key={stat.title}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06 }}
                        className="space-y-1.5"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-muted-foreground">{stat.title}</span>
                            <stat.icon className={`h-4 w-4 ${stat.alert ? 'text-destructive' : 'text-muted-foreground'}`} />
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold">{stat.value.toLocaleString()}</div>
                    </motion.div>
                ))}
            </div>

            <section className="space-y-4">
                <div>
                    <h2 className="text-lg font-semibold">Recent Users</h2>
                    <p className="text-sm text-muted-foreground">Latest signups and their current system status.</p>
                </div>
                <div className="border-y border-border overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/30">
                                <TableHead>User</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Role</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.map(user => (
                                <TableRow key={user.id}>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-medium">{user.displayName}</span>
                                            <span className="text-xs text-muted-foreground">{user.email}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={user.status === 'active' ? 'secondary' : 'destructive'} className="capitalize">
                                            {user.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="capitalize text-muted-foreground">{user.role}</TableCell>
                                </TableRow>
                            ))}
                            {users.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                                        No users found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </section>
        </div>
    )
}
