"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Inbox,
    Radio,
    Headphones,
    Settings,
    Zap,
} from "lucide-react";

const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/inbox", label: "Video Inbox", icon: Inbox },
    { href: "/channels", label: "Channels", icon: Radio },
    { href: "/audio", label: "Audio Files", icon: Headphones },
    { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="sidebar">
            <div className="sidebar-logo">
                <div className="sidebar-logo-icon">
                    <Zap size={20} color="#fff" />
                </div>
                <h1>MyBenkyo</h1>
            </div>

            <nav className="sidebar-nav">
                {navItems.map((item) => {
                    const isActive = pathname === item.href ||
                        (item.href !== "/" && pathname.startsWith(item.href));
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`nav-link ${isActive ? "active" : ""}`}
                        >
                            <Icon size={18} />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            <div style={{
                padding: "16px",
                borderTop: "1px solid var(--border-color)",
                marginTop: "auto",
                fontSize: "12px",
                color: "var(--text-muted)",
            }}>
                通勤听学助手 MVP
            </div>
        </aside>
    );
}
